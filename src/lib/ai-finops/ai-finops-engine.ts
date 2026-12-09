import {
  AiFinOpsRecommendation,
  AiFinOpsSummary,
  AiSpendGuardrailAlert,
  BedrockModelUsage,
  BedrockProvisionedThroughputItem,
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

export interface AiFinOpsFleet {
  bedrockModels: BedrockModelUsage[];
  provisionedThroughputs: BedrockProvisionedThroughputItem[];
  sageMakerEndpoints: SageMakerEndpointItem[];
  managedAiServices: ManagedAiServiceUsage[];
  warnings?: string[];
}

export function getSampleAiFinOpsFleet(): AiFinOpsFleet {
  const bedrockModels: BedrockModelUsage[] = [
    {
      modelId: 'anthropic.claude-3-opus-20240229-v1:0',
      modelName: 'Claude 3 Opus',
      provider: 'Anthropic',
      region: 'us-east-1',
      environment: 'production',
      invocations24h: 48200,
      inputTokens24h: 42_500_000,
      outputTokens24h: 6_200_000,
      avgLatencyMs: 2380,
      errorRatePct: 0.4,
      throttleCount24h: 19,
      hourlyBurnRateUsd: 68.4,
      baselineHourlyBurnUsd: 21.5,
      estimatedDailySpendUsd: 1102.5,
      projectedMonthlySpendUsd: 33075.0,
      burnRateStatus: 'runaway',
      promptCachingEnabled: false,
      batchEligiblePct: 45,
      guardrailAttached: false,
    },
    {
      modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      modelName: 'Claude 3.5 Sonnet v2',
      provider: 'Anthropic',
      region: 'us-east-1',
      environment: 'production',
      invocations24h: 185000,
      inputTokens24h: 140_000_000,
      outputTokens24h: 22_000_000,
      avgLatencyMs: 1120,
      errorRatePct: 0.12,
      throttleCount24h: 4,
      hourlyBurnRateUsd: 31.25,
      baselineHourlyBurnUsd: 29.8,
      estimatedDailySpendUsd: 750.0,
      projectedMonthlySpendUsd: 22500.0,
      burnRateStatus: 'normal',
      promptCachingEnabled: false,
      batchEligiblePct: 30,
      guardrailAttached: true,
    },
    {
      modelId: 'anthropic.claude-3-5-haiku-20241022-v1:0',
      modelName: 'Claude 3.5 Haiku',
      provider: 'Anthropic',
      region: 'us-west-2',
      environment: 'staging',
      invocations24h: 310000,
      inputTokens24h: 95_000_000,
      outputTokens24h: 18_000_000,
      avgLatencyMs: 440,
      errorRatePct: 0.08,
      throttleCount24h: 0,
      hourlyBurnRateUsd: 6.17,
      baselineHourlyBurnUsd: 5.9,
      estimatedDailySpendUsd: 148.0,
      projectedMonthlySpendUsd: 4440.0,
      burnRateStatus: 'normal',
      promptCachingEnabled: true,
      batchEligiblePct: 10,
      guardrailAttached: true,
    },
    {
      modelId: 'meta.llama3-1-70b-instruct-v1:0',
      modelName: 'Llama 3.1 70B Instruct',
      provider: 'Meta',
      region: 'us-east-1',
      environment: 'sandbox',
      invocations24h: 64000,
      inputTokens24h: 58_000_000,
      outputTokens24h: 12_500_000,
      avgLatencyMs: 690,
      errorRatePct: 1.8,
      throttleCount24h: 42,
      hourlyBurnRateUsd: 4.95,
      baselineHourlyBurnUsd: 2.1,
      estimatedDailySpendUsd: 50.76,
      projectedMonthlySpendUsd: 1522.8,
      burnRateStatus: 'elevated',
      promptCachingEnabled: false,
      batchEligiblePct: 75,
      guardrailAttached: false,
    },
  ];

  const provisionedThroughputs: BedrockProvisionedThroughputItem[] = [
    {
      provisionedModelArn: 'arn:aws:bedrock:us-east-1:123456789012:provisioned-model/rag-sonnet-pt',
      provisionedModelName: 'rag-sonnet-pt',
      modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      region: 'us-east-1',
      modelUnits: 2,
      commitmentDuration: '1 Month',
      status: 'InService',
      utilizationPct: 24,
      monthlyCostUsd: 11520.0,
    },
  ];

  const sageMakerEndpoints: SageMakerEndpointItem[] = [
    {
      endpointName: 'sm-embeddings-bge-large-prod',
      endpointArn: 'arn:aws:sagemaker:us-east-1:123456789012:endpoint/sm-embeddings-bge-large-prod',
      region: 'us-east-1',
      environment: 'production',
      instanceType: 'ml.g5.2xlarge',
      instanceCount: 2,
      status: 'InService',
      invocations24h: 428000,
      avgLatencyMs: 38,
      gpuUtilizationPct: 62,
      cpuUtilizationPct: 48,
      idleHours24h: 0,
      monthlyCostUsd: estimateSageMakerMonthlyCostUsd('ml.g5.2xlarge', 2),
      hourlyCostUsd: estimateSageMakerHourlyCostUsd('ml.g5.2xlarge', 2),
    },
    {
      endpointName: 'sm-finetuned-llama-dev',
      endpointArn: 'arn:aws:sagemaker:us-east-1:123456789012:endpoint/sm-finetuned-llama-dev',
      region: 'us-east-1',
      environment: 'sandbox',
      instanceType: 'ml.g5.12xlarge',
      instanceCount: 1,
      status: 'InService',
      invocations24h: 0,
      avgLatencyMs: 0,
      gpuUtilizationPct: 0.4,
      cpuUtilizationPct: 2.1,
      idleHours24h: 24,
      monthlyCostUsd: estimateSageMakerMonthlyCostUsd('ml.g5.12xlarge', 1),
      hourlyCostUsd: estimateSageMakerHourlyCostUsd('ml.g5.12xlarge', 1),
    },
    {
      endpointName: 'sm-fraud-xgboost-staging',
      endpointArn: 'arn:aws:sagemaker:us-west-2:123456789012:endpoint/sm-fraud-xgboost-staging',
      region: 'us-west-2',
      environment: 'staging',
      instanceType: 'ml.g5.xlarge',
      instanceCount: 1,
      status: 'InService',
      invocations24h: 185,
      avgLatencyMs: 42,
      gpuUtilizationPct: 4.5,
      cpuUtilizationPct: 6.0,
      idleHours24h: 21,
      monthlyCostUsd: estimateSageMakerMonthlyCostUsd('ml.g5.xlarge', 1),
      hourlyCostUsd: estimateSageMakerHourlyCostUsd('ml.g5.xlarge', 1),
    },
  ];

  const managedAiServices: ManagedAiServiceUsage[] = [
    {
      serviceKey: 'textract',
      serviceName: 'Amazon Textract',
      region: 'us-east-1',
      dailySpendUsd: 42.5,
      monthlySpendUsd: 1275.0,
      trendPct: 18,
      usageSummary: '28,300 pages/day (AnalyzeDocument Forms+Tables)',
    },
    {
      serviceKey: 'rekognition',
      serviceName: 'Amazon Rekognition',
      region: 'us-east-1',
      dailySpendUsd: 19.2,
      monthlySpendUsd: 576.0,
      trendPct: -4,
      usageSummary: '19,200 images/day (DetectLabels & Moderation)',
    },
    {
      serviceKey: 'comprehend',
      serviceName: 'Amazon Comprehend',
      region: 'us-west-2',
      dailySpendUsd: 11.8,
      monthlySpendUsd: 354.0,
      trendPct: 6,
      usageSummary: '118,000 units/day (PII & Sentiment)',
    },
  ];

  return {
    bedrockModels,
    provisionedThroughputs,
    sageMakerEndpoints,
    managedAiServices,
  };
}

export function evaluateBedrockOptimizations(model: BedrockModelUsage): AiFinOpsRecommendation[] {
  const recs: AiFinOpsRecommendation[] = [];
  const pricing = getBedrockModelPricing(model.modelId);

  // 1. Runaway spend / missing guardrail check
  if (model.burnRateStatus === 'runaway' || !model.guardrailAttached) {
    const surgeFactor =
      model.baselineHourlyBurnUsd > 0
        ? Math.round((model.hourlyBurnRateUsd / model.baselineHourlyBurnUsd) * 10) / 10
        : 1;
    recs.push({
      id: `bedrock-guardrail-${model.modelId}`,
      service: 'bedrock',
      resourceId: model.modelId,
      resourceName: model.modelName,
      title:
        model.burnRateStatus === 'runaway'
          ? `Runaway Token Burn Detected (${surgeFactor}x Baseline)`
          : `Attach Bedrock Guardrail & CloudWatch Token Budget Alarm`,
      category: 'runaway-guardrail',
      severity: model.burnRateStatus === 'runaway' ? 'critical' : 'medium',
      currentMonthlyCostUsd: model.projectedMonthlySpendUsd,
      projectedMonthlySavingsUsd:
        model.burnRateStatus === 'runaway'
          ? Math.round(model.projectedMonthlySpendUsd * 0.35 * 100) / 100
          : Math.round(model.projectedMonthlySpendUsd * 0.08 * 100) / 100,
      description:
        model.burnRateStatus === 'runaway'
          ? `${model.modelName} is burning $${model.hourlyBurnRateUsd.toFixed(2)}/hr (${surgeFactor}x its $${model.baselineHourlyBurnUsd.toFixed(2)}/hr baseline). Add a CloudWatch InputTokenCount/OutputTokenCount alarm and Bedrock Guardrail cap before monthly spend hits $${model.projectedMonthlySpendUsd.toLocaleString()}.`
          : `${model.modelName} has no Bedrock Guardrail attached. Adding Guardrails and token-velocity alarms prevents prompt-injection loops and unexpected token spikes.`,
      risk: 'Zero Downtime',
      cliCommand: `aws cloudwatch put-metric-alarm --alarm-name "bedrock-token-cap-${model.modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}" --namespace "AWS/Bedrock" --metric-name "InputTokenCount" --dimensions Name=ModelId,Value=${model.modelId} --statistic Sum --period 300 --threshold 2000000 --comparison-operator GreaterThanThreshold --evaluation-periods 1`,
      terraformCode: `resource "aws_cloudwatch_metric_alarm" "bedrock_token_guard" {\n  alarm_name          = "bedrock-token-cap"\n  comparison_operator = "GreaterThanThreshold"\n  evaluation_periods  = 1\n  metric_name         = "InputTokenCount"\n  namespace           = "AWS/Bedrock"\n  period              = 300\n  statistic           = "Sum"\n  threshold           = 2000000\n  dimensions = {\n    ModelId = "${model.modelId}"\n  }\n}`,
    });
  }

  // 2. Frontier / balanced model rightsizing for short-output workloads
  const avgOutputTokensPerReq = model.invocations24h > 0 ? model.outputTokens24h / model.invocations24h : 0;
  if (pricing.tier !== 'fast-economy' && model.projectedMonthlySpendUsd > 500) {
    const targetModelId =
      pricing.tier === 'frontier'
        ? 'anthropic.claude-3-5-sonnet-20241022-v2:0'
        : 'anthropic.claude-3-5-haiku-20241022-v1:0';
    const targetPricing = getBedrockModelPricing(targetModelId);
    const currentDaily = estimateBedrockTokenCostUsd(
      model.modelId,
      model.inputTokens24h,
      model.outputTokens24h
    );
    const candidateDaily = estimateBedrockTokenCostUsd(
      targetModelId,
      model.inputTokens24h,
      model.outputTokens24h
    );
    const monthlySavings = Math.max(0, Math.round((currentDaily - candidateDaily) * 30 * 100) / 100);

    if (monthlySavings > 100) {
      recs.push({
        id: `bedrock-rightsize-${model.modelId}`,
        service: 'bedrock',
        resourceId: model.modelId,
        resourceName: model.modelName,
        title: `Evaluate Routing ${model.modelName} Traffic to ${targetPricing.modelName}`,
        category: 'model-rightsizing',
        severity: monthlySavings > 5000 ? 'critical' : 'high',
        currentMonthlyCostUsd: model.projectedMonthlySpendUsd,
        projectedMonthlySavingsUsd: monthlySavings,
        description: `Averaging ${Math.round(avgOutputTokensPerReq)} output tokens/request across ${model.invocations24h.toLocaleString()} daily calls. Shifting eligible traffic to ${targetPricing.modelName} cuts token cost by ~${Math.round((monthlySavings / Math.max(1, currentDaily * 30)) * 100)}% with lower latency (${targetPricing.avgLatencyMs}ms vs ${model.avgLatencyMs}ms).`,
        risk: 'Requires Eval',
      });
    }
  }

  // 3. Prompt caching for high input token volume
  if (!model.promptCachingEnabled && model.inputTokens24h >= 20_000_000) {
    const inputDailyUsd = (model.inputTokens24h / 1_000_000) * pricing.inputPer1MUsd;
    const estimatedSavings = Math.round(inputDailyUsd * 0.35 * 30 * 100) / 100;
    recs.push({
      id: `bedrock-cache-${model.modelId}`,
      service: 'bedrock',
      resourceId: model.modelId,
      resourceName: model.modelName,
      title: `Enable Bedrock Prompt Caching for Repeated Context`,
      category: 'prompt-caching',
      severity: estimatedSavings > 1000 ? 'high' : 'medium',
      currentMonthlyCostUsd: model.projectedMonthlySpendUsd,
      projectedMonthlySavingsUsd: estimatedSavings,
      description: `${(model.inputTokens24h / 1_000_000).toFixed(1)}M input tokens/day without Prompt Caching. Caching shared system prompts & RAG prefixes reduces cached input token fees by up to 90% (estimated 35% net input savings).`,
      risk: 'Low Risk',
    });
  }

  // 4. Batch inference for async workloads
  if (model.batchEligiblePct >= 25 && model.projectedMonthlySpendUsd > 400) {
    const batchSavings = Math.round(
      model.projectedMonthlySpendUsd * (model.batchEligiblePct / 100) * 0.5 * 100
    ) / 100;
    recs.push({
      id: `bedrock-batch-${model.modelId}`,
      service: 'bedrock',
      resourceId: model.modelId,
      resourceName: model.modelName,
      title: `Move ${model.batchEligiblePct}% Async Workloads to Bedrock Batch Inference`,
      category: 'batch-inference',
      severity: batchSavings > 1000 ? 'high' : 'medium',
      currentMonthlyCostUsd: model.projectedMonthlySpendUsd,
      projectedMonthlySavingsUsd: batchSavings,
      description: `Bedrock Batch Inference offers a 50% discount over on-demand pricing for non-interactive jobs (document summarization, nightly enrichment, evals).`,
      risk: 'Low Risk',
      cliCommand: `aws bedrock create-model-invocation-job --job-name "batch-job" --role-arn <BEDROCK_BATCH_ROLE_ARN> --model-id ${model.modelId} --input-data-config '{"s3InputDataConfig":{"s3Uri":"s3://<INPUT_BUCKET>/prompts.jsonl"}}' --output-data-config '{"s3OutputDataConfig":{"s3Uri":"s3://<OUTPUT_BUCKET>/"}}'`,
    });
  }

  return recs;
}

export function evaluateProvisionedThroughputOptimizations(
  pt: BedrockProvisionedThroughputItem
): AiFinOpsRecommendation[] {
  if (pt.isEstimatedUtilization || pt.utilizationPct >= 45) return [];

  const projectedSavings = Math.round(pt.monthlyCostUsd * 0.55 * 100) / 100;
  return [
    {
      id: `bedrock-pt-${pt.provisionedModelName}`,
      service: 'bedrock',
      resourceId: pt.provisionedModelArn,
      resourceName: pt.provisionedModelName,
      title: `Underutilized Provisioned Throughput (${pt.utilizationPct}% Utilization)`,
      category: 'provisioned-throughput',
      severity: 'high',
      currentMonthlyCostUsd: pt.monthlyCostUsd,
      projectedMonthlySavingsUsd: projectedSavings,
      description: `${pt.provisionedModelName} (${pt.modelUnits} Model Units, $${pt.monthlyCostUsd.toLocaleString()}/mo) is only ${pt.utilizationPct}% utilized. Scale down to 1 Model Unit or revert to On-Demand once the ${pt.commitmentDuration} commitment ends.`,
      risk: 'Low Risk',
      cliCommand: `aws bedrock update-provisioned-model-throughput --provisioned-model-id ${pt.provisionedModelArn} --desired-model-units 1`,
    },
  ];
}

export function evaluateSageMakerOptimizations(ep: SageMakerEndpointItem): AiFinOpsRecommendation[] {
  const recs: AiFinOpsRecommendation[] = [];

  if (ep.invocations24h === 0 || ep.idleHours24h >= 20) {
    recs.push({
      id: `sagemaker-idle-${ep.endpointName}`,
      service: 'sagemaker',
      resourceId: ep.endpointArn,
      resourceName: ep.endpointName,
      title:
        ep.invocations24h === 0
          ? `Delete or Pause Idle GPU Endpoint (${ep.instanceType})`
          : `Convert Low-Traffic Endpoint to SageMaker Serverless Inference`,
      category: 'idle-gpu',
      severity: ep.monthlyCostUsd > 1000 ? 'critical' : 'high',
      currentMonthlyCostUsd: ep.monthlyCostUsd,
      projectedMonthlySavingsUsd:
        ep.invocations24h === 0 ? ep.monthlyCostUsd : Math.round(ep.monthlyCostUsd * 0.8 * 100) / 100,
      description:
        ep.invocations24h === 0
          ? `${ep.endpointName} (${ep.instanceCount}x ${ep.instanceType}) recorded 0 invocations in the last 24h while burning $${ep.hourlyCostUsd.toFixed(2)}/hr ($${ep.monthlyCostUsd.toLocaleString()}/mo).`
          : `${ep.endpointName} had only ${ep.invocations24h} invocations in 24h (${ep.idleHours24h}h idle, ${ep.gpuUtilizationPct}% GPU util). Switching to Serverless Inference or Scale-to-Zero eliminates idle GPU spend.`,
      risk: ep.environment === 'production' ? 'Requires Eval' : 'Low Risk',
      cliCommand:
        ep.invocations24h === 0
          ? `aws sagemaker delete-endpoint --endpoint-name ${ep.endpointName} --region ${ep.region}`
          : `aws application-autoscaling register-scalable-target --service-namespace sagemaker --resource-id endpoint/${ep.endpointName}/variant/AllTraffic --scalable-dimension sagemaker:variant:DesiredInstanceCount --min-capacity 0 --max-capacity ${ep.instanceCount}`,
    });
  }

  return recs;
}

export function evaluateSpendGuardrails(
  models: BedrockModelUsage[],
  endpoints: SageMakerEndpointItem[],
  dailyBudgetCapUsd: number = 1500
): AiSpendGuardrailAlert[] {
  const alerts: AiSpendGuardrailAlert[] = [];

  for (const m of models) {
    const surgeFactor =
      m.baselineHourlyBurnUsd > 0
        ? Math.round((m.hourlyBurnRateUsd / m.baselineHourlyBurnUsd) * 10) / 10
        : 1;
    const projectedDailySpendUsd = Math.round(m.hourlyBurnRateUsd * 24 * 100) / 100;
    const perModelCap = Math.max(100, Math.round(dailyBudgetCapUsd * 0.5));
    const hoursUntilBreach =
      m.hourlyBurnRateUsd > 0 && projectedDailySpendUsd > perModelCap
        ? Math.round((perModelCap / m.hourlyBurnRateUsd) * 10) / 10
        : null;

    let status: AiSpendGuardrailAlert['status'] = 'healthy';
    if (m.burnRateStatus === 'runaway' || surgeFactor >= 2.5 || (hoursUntilBreach !== null && hoursUntilBreach <= 16)) {
      status = 'breach_imminent';
    } else if (m.burnRateStatus === 'elevated' || surgeFactor >= 1.5) {
      status = 'warning';
    }

    alerts.push({
      id: `guard-bedrock-${m.modelId}`,
      resourceId: m.modelId,
      resourceName: m.modelName,
      service: 'bedrock',
      currentHourlyBurnUsd: m.hourlyBurnRateUsd,
      baselineHourlyBurnUsd: m.baselineHourlyBurnUsd,
      surgeFactor,
      dailyBudgetCapUsd: perModelCap,
      projectedDailySpendUsd,
      hoursUntilBudgetBreach: hoursUntilBreach,
      status,
      recommendedAction:
        status === 'breach_imminent'
          ? `Throttle or route ${m.modelName} to fallback model and enforce token budget alarm.`
          : status === 'warning'
            ? `Monitor token velocity and enable Prompt Caching on ${m.modelName}.`
            : `Operating within normal hourly burn envelope.`,
    });
  }

  for (const ep of endpoints) {
    if (ep.invocations24h === 0 && ep.hourlyCostUsd >= 1) {
      alerts.push({
        id: `guard-sm-${ep.endpointName}`,
        resourceId: ep.endpointArn,
        resourceName: ep.endpointName,
        service: 'sagemaker',
        currentHourlyBurnUsd: ep.hourlyCostUsd,
        baselineHourlyBurnUsd: 0,
        surgeFactor: 10,
        dailyBudgetCapUsd: 10,
        projectedDailySpendUsd: Math.round(ep.hourlyCostUsd * 24 * 100) / 100,
        hoursUntilBudgetBreach: 1.5,
        status: 'breach_imminent',
        recommendedAction: `Idle GPU endpoint burning $${ep.hourlyCostUsd.toFixed(2)}/hr with 0 requests — delete or scale to 0.`,
      });
    }
  }

  return alerts;
}

export function evaluateModelAlternatives(params: {
  prompt: string;
  currentModelId: string;
  requestsPerDay: number;
  avgInputTokens: number;
  avgOutputTokens: number;
}): ModelEvalComparison {
  const { prompt, currentModelId, requestsPerDay, avgInputTokens, avgOutputTokens } = params;
  const currentMonthly =
    estimateBedrockTokenCostUsd(currentModelId, avgInputTokens, avgOutputTokens) *
    requestsPerDay *
    30;

  const candidates: ModelEvalCandidate[] = Object.values(BEDROCK_MODEL_PRICING)
    .map((model) => {
      const perReq = estimateBedrockTokenCostUsd(model.modelId, avgInputTokens, avgOutputTokens);
      const estMonthly = Math.round(perReq * requestsPerDay * 30 * 100) / 100;
      const savings = Math.round((currentMonthly - estMonthly) * 100) / 100;
      const savingsPct =
        currentMonthly > 0 ? Math.round(((currentMonthly - estMonthly) / currentMonthly) * 100) : 0;

      return {
        modelId: model.modelId,
        modelName: model.modelName,
        provider: model.provider,
        tier: model.tier,
        inputPricePer1M: model.inputPer1MUsd,
        outputPricePer1M: model.outputPer1MUsd,
        estimatedMonthlyCostUsd: estMonthly,
        monthlySavingsVsCurrentUsd: savings,
        savingsPct,
        estimatedLatencyMs: model.avgLatencyMs,
        recommendedUseCases: model.recommendedUseCases,
      };
    })
    .sort((a, b) => a.estimatedMonthlyCostUsd - b.estimatedMonthlyCostUsd);

  return {
    currentModelId,
    requestsPerDay,
    avgInputTokens,
    avgOutputTokens,
    promptPreview: prompt.slice(0, 240),
    mode: 'simulated',
    candidates,
  };
}

export function calculateAiFinOpsSummary(
  fleet: AiFinOpsFleet,
  recommendations: AiFinOpsRecommendation[],
  guardrails: AiSpendGuardrailAlert[]
): AiFinOpsSummary {
  const bedrockMonthly = fleet.bedrockModels.reduce((s, m) => s + m.projectedMonthlySpendUsd, 0);
  const ptMonthly = fleet.provisionedThroughputs.reduce((s, p) => s + p.monthlyCostUsd, 0);
  const smMonthly = fleet.sageMakerEndpoints.reduce((s, e) => s + e.monthlyCostUsd, 0);
  const managedMonthly = fleet.managedAiServices.reduce((s, a) => s + a.monthlySpendUsd, 0);

  const totalMonthlyAiSpendUsd =
    Math.round((bedrockMonthly + ptMonthly + smMonthly + managedMonthly) * 100) / 100;

  const totalHourlyBurnRateUsd =
    Math.round(
      (fleet.bedrockModels.reduce((s, m) => s + m.hourlyBurnRateUsd, 0) +
        fleet.sageMakerEndpoints.reduce((s, e) => s + e.hourlyCostUsd, 0)) *
        100
    ) / 100;

  const potentialMonthlySavingsUsd =
    Math.round(
      recommendations.reduce((s, r) => s + r.projectedMonthlySavingsUsd, 0) * 100
    ) / 100;

  const totalBedrockTokens24h = fleet.bedrockModels.reduce(
    (s, m) => s + m.inputTokens24h + m.outputTokens24h,
    0
  );

  const idleSageMakerEndpointsCount = fleet.sageMakerEndpoints.filter(
    (e) => e.invocations24h === 0 || e.idleHours24h >= 20
  ).length;

  const runawayRiskCount = fleet.bedrockModels.filter((m) => m.burnRateStatus === 'runaway').length;
  const activeGuardrailAlertsCount = guardrails.filter((g) => g.status !== 'healthy').length;

  return {
    totalMonthlyAiSpendUsd,
    projectedMonthlyAiSpendUsd: totalMonthlyAiSpendUsd,
    potentialMonthlySavingsUsd,
    totalHourlyBurnRateUsd,
    totalBedrockTokens24h,
    bedrockModelsCount: fleet.bedrockModels.length,
    sageMakerEndpointsCount: fleet.sageMakerEndpoints.length,
    idleSageMakerEndpointsCount,
    runawayRiskCount,
    activeGuardrailAlertsCount,
  };
}
