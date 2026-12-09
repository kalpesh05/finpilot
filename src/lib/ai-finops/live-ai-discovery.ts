import {
  BedrockClient,
  ListProvisionedModelThroughputsCommand,
  ListGuardrailsCommand,
} from '@aws-sdk/client-bedrock';
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import {
  SageMakerClient,
  ListEndpointsCommand,
  DescribeEndpointCommand,
  DescribeEndpointConfigCommand,
} from '@aws-sdk/client-sagemaker';
import {
  CloudWatchClient,
  ListMetricsCommand,
  GetMetricStatisticsCommand,
} from '@aws-sdk/client-cloudwatch';
import {
  CostExplorerClient,
  GetCostAndUsageCommand,
} from '@aws-sdk/client-cost-explorer';
import { AssumedCredentials } from '../aws/sts-client';
import { getAwsEndpointConfig } from '../aws/endpoint-config';
import { AiFinOpsFleet } from './ai-finops-engine';
import {
  BedrockModelUsage,
  BedrockProvisionedThroughputItem,
  BurnRateStatus,
  ManagedAiServiceUsage,
  ModelEvalCandidate,
  ModelEvalComparison,
  SageMakerEndpointItem,
} from './types';
import {
  BEDROCK_MODEL_PRICING,
  estimateBedrockTokenCostUsd,
  estimateSageMakerHourlyCostUsd,
  estimateSageMakerMonthlyCostUsd,
  getBedrockModelPricing,
} from './pricing-catalog';

function buildClientConfig(creds: AssumedCredentials, region: string) {
  const endpointCfg = getAwsEndpointConfig();
  return {
    region,
    credentials: {
      accessKeyId: creds.accessKeyId,
      secretAccessKey: creds.secretAccessKey,
      ...(creds.sessionToken ? { sessionToken: creds.sessionToken } : {}),
    },
    ...(endpointCfg?.endpoint ? { endpoint: endpointCfg.endpoint } : {}),
  };
}

function formatAwsWarning(scope: string, err: any): string {
  const msg = err?.name === 'AccessDeniedException' || err?.message?.includes('not authorized')
    ? `Missing IAM permission for ${scope}: ${err?.message || 'AccessDeniedException'}`
    : `${scope} telemetry unavailable: ${err?.message || String(err)}`;
  return msg;
}

async function getCloudWatchMetricWindow(
  cw: CloudWatchClient,
  namespace: string,
  metricName: string,
  dimensions: Array<{ Name: string; Value: string }>,
  startTime: Date,
  endTime: Date,
  stat: 'Sum' | 'Average' = 'Sum'
): Promise<{ total: number; daysCount: number }> {
  const res = await cw.send(
    new GetMetricStatisticsCommand({
      Namespace: namespace,
      MetricName: metricName,
      Dimensions: dimensions,
      StartTime: startTime,
      EndTime: endTime,
      Period: 86400,
      Statistics: [stat],
    })
  );
  const points = res.Datapoints || [];
  if (points.length === 0) return { total: 0, daysCount: 0 };
  if (stat === 'Sum') {
    const total = points.reduce((acc, dp) => acc + (dp.Sum ?? 0), 0);
    return { total, daysCount: points.length };
  }
  const avg = points.reduce((acc, dp) => acc + (dp.Average ?? 0), 0) / points.length;
  return { total: avg, daysCount: points.length };
}

export async function fetchLiveAiFinOpsFleet(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<AiFinOpsFleet> {
  const warnings: string[] = [];
  const bedrockRegions = Array.from(new Set([region, 'us-east-1', 'us-west-2']));

  const bedrockModels: BedrockModelUsage[] = [];
  const provisionedThroughputs: BedrockProvisionedThroughputItem[] = [];

  // 1. Multi-region Amazon Bedrock discovery (primary region + us-east-1 + us-west-2)
  for (const bRegion of bedrockRegions) {
    const bCfg = buildClientConfig(creds, bRegion);
    const cw = new CloudWatchClient(bCfg);
    const bedrock = new BedrockClient(bCfg);

    let hasGuardrails = false;
    try {
      const guardrailsRes = await bedrock.send(new ListGuardrailsCommand({ maxResults: 10 }));
      hasGuardrails = (guardrailsRes.guardrails?.length ?? 0) > 0;
    } catch (err: any) {
      if (bRegion === region) {
        warnings.push(formatAwsWarning(`bedrock:ListGuardrails (${bRegion})`, err));
      }
    }

    try {
      const metricsRes = await cw.send(
        new ListMetricsCommand({
          Namespace: 'AWS/Bedrock',
          MetricName: 'Invocations',
        })
      );
      const modelIds = Array.from(
        new Set(
          (metricsRes.Metrics || [])
            .flatMap((m) => m.Dimensions || [])
            .filter((d) => d.Name === 'ModelId' && d.Value)
            .map((d) => d.Value as string)
        )
      );

      const now = new Date();
      const dayStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const weekStart = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);

      for (const modelId of modelIds.slice(0, 15)) {
        const dims = [{ Name: 'ModelId', Value: modelId }];
        const [
          inv24,
          inTok24,
          outTok24,
          lat24,
          throt24,
          err24,
          inTok7d,
          outTok7d,
        ] = await Promise.all([
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'Invocations', dims, dayStart, now, 'Sum'),
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'InputTokenCount', dims, dayStart, now, 'Sum'),
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'OutputTokenCount', dims, dayStart, now, 'Sum'),
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'InvocationLatency', dims, dayStart, now, 'Average'),
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'InvocationThrottles', dims, dayStart, now, 'Sum'),
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'InvocationClientErrors', dims, dayStart, now, 'Sum'),
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'InputTokenCount', dims, weekStart, dayStart, 'Sum'),
          getCloudWatchMetricWindow(cw, 'AWS/Bedrock', 'OutputTokenCount', dims, weekStart, dayStart, 'Sum'),
        ]);

        const pricing = getBedrockModelPricing(modelId);
        const dailyUsd = estimateBedrockTokenCostUsd(modelId, inTok24.total, outTok24.total);
        const hourlyBurn = Math.round((dailyUsd / 24) * 100) / 100;

        // Compute real 7-day baseline hourly burn rate over the 7-day window
        // (CloudWatch omits 0-count datapoints, so divide by 7 days, not datapoints.length)
        const baselineDays = 7;
        const hasPriorBaseline = inTok7d.total > 0 || outTok7d.total > 0;
        const baselineDailyUsd = hasPriorBaseline
          ? estimateBedrockTokenCostUsd(
              modelId,
              inTok7d.total / baselineDays,
              outTok7d.total / baselineDays
            )
          : dailyUsd;
        const baselineHourlyBurn = Math.round((baselineDailyUsd / 24) * 100) / 100;

        const surgeFactor = baselineHourlyBurn > 0 ? hourlyBurn / baselineHourlyBurn : 1;
        let burnRateStatus: BurnRateStatus = 'normal';
        if ((surgeFactor >= 2.5 && hourlyBurn >= 5) || hourlyBurn >= 50) {
          burnRateStatus = 'runaway';
        } else if (surgeFactor >= 1.5 || hourlyBurn >= 20) {
          burnRateStatus = 'elevated';
        }

        const errorRatePct =
          inv24.total > 0 ? Math.round((err24.total / inv24.total) * 10000) / 100 : 0;

        bedrockModels.push({
          modelId,
          modelName: pricing.modelName,
          provider: pricing.provider,
          region: bRegion,
          environment: 'production',
          invocations24h: Math.round(inv24.total),
          inputTokens24h: Math.round(inTok24.total),
          outputTokens24h: Math.round(outTok24.total),
          avgLatencyMs: Math.round(lat24.total || pricing.avgLatencyMs),
          errorRatePct,
          throttleCount24h: Math.round(throt24.total),
          hourlyBurnRateUsd: hourlyBurn,
          baselineHourlyBurnUsd: baselineHourlyBurn,
          estimatedDailySpendUsd: Math.round(dailyUsd * 100) / 100,
          projectedMonthlySpendUsd: Math.round(dailyUsd * 30 * 100) / 100,
          burnRateStatus,
          promptCachingEnabled: false,
          batchEligiblePct: 0,
          guardrailAttached: hasGuardrails,
          telemetryKnown: {
            promptCaching: false,
            batchEligibility: false,
          },
        });
      }
    } catch (err: any) {
      if (bRegion === region) {
        warnings.push(formatAwsWarning(`cloudwatch:ListMetrics AWS/Bedrock (${bRegion})`, err));
      }
    }

    // 2. Bedrock Provisioned Throughputs
    try {
      const ptRes = await bedrock.send(new ListProvisionedModelThroughputsCommand({ maxResults: 20 }));
      for (const pt of ptRes.provisionedModelSummaries || []) {
        const units = pt.modelUnits ?? 1;
        provisionedThroughputs.push({
          provisionedModelArn: pt.provisionedModelArn || '',
          provisionedModelName: pt.provisionedModelName || 'unnamed-pt',
          modelId: pt.modelArn || 'unknown',
          region: bRegion,
          modelUnits: units,
          commitmentDuration: pt.commitmentDuration || 'NoCommitment',
          status: pt.status || 'Unknown',
          utilizationPct: 50,
          isEstimatedUtilization: true,
          monthlyCostUsd: units * 5760,
        });
      }
    } catch (err: any) {
      if (bRegion === region) {
        warnings.push(formatAwsWarning(`bedrock:ListProvisionedModelThroughputs (${bRegion})`, err));
      }
    }
  }

  // 3. SageMaker Endpoints in primary region
  const primaryCfg = buildClientConfig(creds, region);
  const primaryCw = new CloudWatchClient(primaryCfg);
  const sagemaker = new SageMakerClient(primaryCfg);
  const sageMakerEndpoints: SageMakerEndpointItem[] = [];

  try {
    const epList = await sagemaker.send(new ListEndpointsCommand({ MaxResults: 25 }));
    const now = new Date();
    const dayStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    for (const ep of epList.Endpoints || []) {
      if (!ep.EndpointName) continue;
      let instanceType = 'ml.g5.xlarge';
      let instanceCount = 1;
      let variantName = 'AllTraffic';

      try {
        const desc = await sagemaker.send(
          new DescribeEndpointCommand({ EndpointName: ep.EndpointName })
        );
        if (desc.EndpointConfigName) {
          const epCfg = await sagemaker.send(
            new DescribeEndpointConfigCommand({ EndpointConfigName: desc.EndpointConfigName })
          );
          const pv = epCfg.ProductionVariants?.[0];
          if (pv?.InstanceType) instanceType = pv.InstanceType;
          if (pv?.InitialInstanceCount) instanceCount = pv.InitialInstanceCount;
          if (pv?.VariantName) variantName = pv.VariantName;
        }
      } catch (err: any) {
        warnings.push(formatAwsWarning(`sagemaker:DescribeEndpoint (${ep.EndpointName})`, err));
      }

      const smDims = [
        { Name: 'EndpointName', Value: ep.EndpointName },
        { Name: 'VariantName', Value: variantName },
      ];
      const [inv24, lat24, gpu24, cpu24] = await Promise.all([
        getCloudWatchMetricWindow(primaryCw, 'AWS/SageMaker', 'Invocations', smDims, dayStart, now, 'Sum').catch(() => ({ total: 0, daysCount: 0 })),
        getCloudWatchMetricWindow(primaryCw, 'AWS/SageMaker', 'ModelLatency', smDims, dayStart, now, 'Average').catch(() => ({ total: 0, daysCount: 0 })),
        getCloudWatchMetricWindow(primaryCw, '/aws/sagemaker/Endpoints', 'GPUUtilization', smDims, dayStart, now, 'Average').catch(() => ({ total: 0, daysCount: 0 })),
        getCloudWatchMetricWindow(primaryCw, '/aws/sagemaker/Endpoints', 'CPUUtilization', smDims, dayStart, now, 'Average').catch(() => ({ total: 0, daysCount: 0 })),
      ]);

      sageMakerEndpoints.push({
        endpointName: ep.EndpointName,
        endpointArn: ep.EndpointArn || '',
        region,
        environment: ep.EndpointName.toLowerCase().includes('prod') ? 'production' : 'staging',
        instanceType,
        instanceCount,
        status: ep.EndpointStatus || 'InService',
        invocations24h: Math.round(inv24.total),
        avgLatencyMs: Math.round((lat24.total || 0) / 1000),
        gpuUtilizationPct: Math.round(gpu24.total * 10) / 10,
        cpuUtilizationPct: Math.round(cpu24.total * 10) / 10,
        idleHours24h: inv24.total === 0 ? 24 : inv24.total < 200 ? 20 : 0,
        monthlyCostUsd: estimateSageMakerMonthlyCostUsd(instanceType, instanceCount),
        hourlyCostUsd: estimateSageMakerHourlyCostUsd(instanceType, instanceCount),
      });
    }
  } catch (err: any) {
    warnings.push(formatAwsWarning(`sagemaker:ListEndpoints (${region})`, err));
  }

  // 4. Managed AWS AI Services via Cost Explorer (last 30 days)
  const ce = new CostExplorerClient({ ...primaryCfg, region: 'us-east-1' });
  const managedAiServices: ManagedAiServiceUsage[] = [];
  try {
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    const ceRes = await ce.send(
      new GetCostAndUsageCommand({
        TimePeriod: {
          Start: start.toISOString().slice(0, 10),
          End: end.toISOString().slice(0, 10),
        },
        Granularity: 'MONTHLY',
        Metrics: ['UnblendedCost'],
        GroupBy: [{ Type: 'DIMENSION', Key: 'SERVICE' }],
        Filter: {
          Dimensions: {
            Key: 'SERVICE',
            Values: [
              'Amazon Textract',
              'Amazon Rekognition',
              'Amazon Comprehend',
              'Amazon Transcribe',
              'Amazon Polly',
              'Amazon Kendra',
              'Amazon Q',
            ],
          },
        },
      })
    );

    const totals = new Map<string, number>();
    for (const period of ceRes.ResultsByTime || []) {
      for (const grp of period.Groups || []) {
        const svc = grp.Keys?.[0] || '';
        const amt = parseFloat(grp.Metrics?.UnblendedCost?.Amount || '0');
        if (svc && amt > 0) {
          totals.set(svc, (totals.get(svc) || 0) + amt);
        }
      }
    }

    for (const [serviceName, monthlySpendUsd] of Array.from(totals.entries())) {
      managedAiServices.push({
        serviceKey: serviceName.toLowerCase().replace(/^amazon\s+/, ''),
        serviceName,
        region: 'global',
        dailySpendUsd: Math.round((monthlySpendUsd / 30) * 100) / 100,
        monthlySpendUsd: Math.round(monthlySpendUsd * 100) / 100,
        trendPct: 0,
        usageSummary: 'Cost Explorer 30-day UnblendedCost',
      });
    }
  } catch (err: any) {
    warnings.push(formatAwsWarning('ce:GetCostAndUsage (Managed AI Services)', err));
  }

  return {
    bedrockModels,
    provisionedThroughputs,
    sageMakerEndpoints,
    managedAiServices,
    warnings,
  };
}

export async function runLiveBedrockEvaluation(params: {
  creds: AssumedCredentials;
  region: string;
  prompt: string;
  currentModelId: string;
  candidateModelIds: string[];
  requestsPerDay: number;
  avgInputTokens: number;
  avgOutputTokens: number;
}): Promise<ModelEvalComparison> {
  const {
    creds,
    region,
    prompt,
    currentModelId,
    candidateModelIds,
    requestsPerDay,
    avgInputTokens,
    avgOutputTokens,
  } = params;

  const endpointCfg = getAwsEndpointConfig();
  const useHttp1 = Boolean(endpointCfg?.endpoint?.startsWith('http://'));
  const runtime = new BedrockRuntimeClient({
    ...buildClientConfig(creds, region),
    ...(useHttp1 ? { requestHandler: new NodeHttpHandler() } : {}),
  });
  const currentMonthly =
    estimateBedrockTokenCostUsd(currentModelId, avgInputTokens, avgOutputTokens) *
    requestsPerDay *
    30;

  const uniqueIds = Array.from(new Set([currentModelId, ...candidateModelIds])).slice(0, 4);
  const candidates: ModelEvalCandidate[] = await Promise.all(
    uniqueIds.map(async (modelId) => {
      const pricing = BEDROCK_MODEL_PRICING[modelId] || getBedrockModelPricing(modelId);
      const perReq = estimateBedrockTokenCostUsd(modelId, avgInputTokens, avgOutputTokens);
      const estMonthly = Math.round(perReq * requestsPerDay * 30 * 100) / 100;
      const savings = Math.round((currentMonthly - estMonthly) * 100) / 100;
      const savingsPct =
        currentMonthly > 0 ? Math.round(((currentMonthly - estMonthly) / currentMonthly) * 100) : 0;

      let liveOutput: string | undefined;
      let liveLatencyMs: number | undefined;
      let liveInputTokens: number | undefined;
      let liveOutputTokens: number | undefined;

      try {
        const t0 = Date.now();
        const res = await runtime.send(
          new ConverseCommand({
            modelId,
            messages: [{ role: 'user', content: [{ text: prompt }] }],
            inferenceConfig: { maxTokens: 256, temperature: 0.2 },
          })
        );
        liveLatencyMs = Date.now() - t0;
        liveOutput = res.output?.message?.content?.[0]?.text || '';
        liveInputTokens = res.usage?.inputTokens;
        liveOutputTokens = res.usage?.outputTokens;
      } catch (err: any) {
        liveOutput = `[Live eval unavailable: ${err?.message || 'Access denied (requires bedrock:InvokeModel)'}]`;
      }

      return {
        modelId,
        modelName: pricing.modelName,
        provider: pricing.provider,
        tier: pricing.tier,
        inputPricePer1M: pricing.inputPer1MUsd,
        outputPricePer1M: pricing.outputPer1MUsd,
        estimatedMonthlyCostUsd: estMonthly,
        monthlySavingsVsCurrentUsd: savings,
        savingsPct,
        estimatedLatencyMs: liveLatencyMs ?? pricing.avgLatencyMs,
        recommendedUseCases: pricing.recommendedUseCases,
        liveOutput,
        liveLatencyMs,
        liveInputTokens,
        liveOutputTokens,
      };
    })
  );

  candidates.sort((a, b) => a.estimatedMonthlyCostUsd - b.estimatedMonthlyCostUsd);

  return {
    currentModelId,
    requestsPerDay,
    avgInputTokens,
    avgOutputTokens,
    promptPreview: prompt.slice(0, 240),
    mode: 'live-bedrock',
    candidates,
  };
}
