import assert from 'node:assert/strict';
import http from 'node:http';
import {
  fetchLiveAiFinOpsFleet,
  runLiveBedrockEvaluation,
} from '../src/lib/ai-finops/live-ai-discovery';

async function readRawBody(req: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

export async function runAiFinOpsLiveMockTests() {
  console.log('🧪 Running AI FinOps Live-SDK Integration Tests (Local AWS Stub)...');

  let simulateAccessDenied = false;

  const server = http.createServer(async (req, res) => {
    const rawBody = await readRawBody(req);
    const body = rawBody.toString('utf8');
    const target = String(req.headers['x-amz-target'] || '');
    const url = req.url || '/';
    // Debug: log incoming stub requests if needed
    if (process.env.DEBUG_STUB) {
      console.log('[STUB]', req.method, url, target, req.headers['content-type']);
    }

    // 1. SageMaker JSON-RPC
    if (target.startsWith('SageMaker.')) {
      if (simulateAccessDenied) {
        res.writeHead(403, {
          'Content-Type': 'application/x-amz-json-1.1',
          'x-amzn-errortype': 'AccessDeniedException',
        });
        res.end(JSON.stringify({ message: 'User is not authorized to perform sagemaker:ListEndpoints' }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/x-amz-json-1.1' });
      if (target === 'SageMaker.ListEndpoints') {
        res.end(
          JSON.stringify({
            Endpoints: [
              {
                EndpointName: 'sm-stub-gpu-dev',
                EndpointArn: 'arn:aws:sagemaker:us-east-1:123456789012:endpoint/sm-stub-gpu-dev',
                EndpointStatus: 'InService',
              },
            ],
          })
        );
        return;
      }
      if (target === 'SageMaker.DescribeEndpoint') {
        res.end(JSON.stringify({ EndpointConfigName: 'sm-stub-cfg' }));
        return;
      }
      if (target === 'SageMaker.DescribeEndpointConfig') {
        res.end(
          JSON.stringify({
            ProductionVariants: [
              {
                VariantName: 'PrimaryVariant',
                InstanceType: 'ml.g5.12xlarge',
                InitialInstanceCount: 1,
              },
            ],
          })
        );
        return;
      }
    }

    // 2. Cost Explorer JSON-RPC
    if (target.startsWith('AWSInsightsIndexService.')) {
      res.writeHead(200, { 'Content-Type': 'application/x-amz-json-1.1' });
      res.end(
        JSON.stringify({
          ResultsByTime: [
            {
              Groups: [
                {
                  Keys: ['Amazon Textract'],
                  Metrics: { UnblendedCost: { Amount: '450.00', Unit: 'USD' } },
                },
              ],
            },
          ],
        })
      );
      return;
    }

    // 3. CloudWatch JSON-1.0 (GraniteServiceVersion20100801)
    if (target === 'GraniteServiceVersion20100801.ListMetrics') {
      res.writeHead(200, { 'Content-Type': 'application/x-amz-json-1.0' });
      res.end(
        JSON.stringify({
          Metrics: [
            {
              Namespace: 'AWS/Bedrock',
              MetricName: 'Invocations',
              Dimensions: [
                { Name: 'ModelId', Value: 'anthropic.claude-3-opus-20240229-v1:0' },
              ],
            },
          ],
        })
      );
      return;
    }

    if (target === 'GraniteServiceVersion20100801.GetMetricStatistics') {
      const decoded: any = body ? JSON.parse(body) : {};
      const metricName = decoded.MetricName || '';
      const namespace = decoded.Namespace || '';
      const startMs = decoded.StartTime ? Number(decoded.StartTime) * 1000 : 0;
      const endMs = decoded.EndTime ? Number(decoded.EndTime) * 1000 : 0;
      const spanHours = startMs && endMs ? (endMs - startMs) / 3600000 : 24;

      let sumVal = 0;
      let avgVal = 0;

      if (namespace === 'AWS/Bedrock') {
        const isBaselineWindow = spanHours > 48;
        if (metricName === 'InputTokenCount') {
          sumVal = isBaselineWindow ? 7_000_000 : 10_000_000;
        } else if (metricName === 'OutputTokenCount') {
          sumVal = isBaselineWindow ? 1_400_000 : 2_000_000;
        } else if (metricName === 'Invocations') {
          sumVal = 25000;
        } else if (metricName === 'InvocationLatency') {
          avgVal = 1950;
        }
      }

      res.writeHead(200, { 'Content-Type': 'application/x-amz-json-1.0' });
      res.end(
        JSON.stringify({
          Label: metricName,
          Datapoints: [
            {
              Timestamp: Math.floor(Date.now() / 1000),
              Sum: sumVal,
              Average: avgVal,
              Unit: 'Count',
            },
          ],
        })
      );
      return;
    }

    // 4. Bedrock REST-JSON
    if (url.startsWith('/guardrails')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ guardrails: [] }));
      return;
    }

    if (url.startsWith('/provisioned-model-throughputs')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ provisionedModelSummaries: [] }));
      return;
    }

    if (url.includes('/converse')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          output: { message: { role: 'assistant', content: [{ text: 'Stubbed Bedrock summary' }] } },
          stopReason: 'end_turn',
          usage: { inputTokens: 120, outputTokens: 42, totalTokens: 162 },
          metrics: { latencyMs: 310 },
        })
      );
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: `Unhandled stub route: ${req.method} ${url} (${target})` }));
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as { port: number };
  const prevEndpoint = process.env.AWS_ENDPOINT_URL;
  process.env.AWS_ENDPOINT_URL = `http://127.0.0.1:${addr.port}`;

  try {
    const creds = {
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    };

    // Case 1: Full live-SDK discovery with 10x Bedrock spike + idle SageMaker GPU + Textract CE
    const fleet = await fetchLiveAiFinOpsFleet(creds, 'us-east-1');
    if (fleet.bedrockModels.length === 0) {
      console.log('DEBUG fleet.warnings:', fleet.warnings);
    }
    assert.ok(fleet.bedrockModels.length >= 1, 'Should discover Bedrock model via CloudWatch');
    const opus = fleet.bedrockModels.find((m) => m.modelId.includes('opus'));
    assert.ok(opus, 'Should find Claude 3 Opus');
    assert.equal(opus.burnRateStatus, 'runaway', '10x token spike over 7-day baseline should be flagged runaway');
    assert.ok(
      opus.hourlyBurnRateUsd > opus.baselineHourlyBurnUsd * 5,
      'Hourly burn should exceed 5x baseline'
    );

    assert.equal(fleet.sageMakerEndpoints.length, 1, 'Should discover 1 SageMaker endpoint');
    assert.equal(fleet.sageMakerEndpoints[0].instanceType, 'ml.g5.12xlarge');
    assert.equal(fleet.sageMakerEndpoints[0].invocations24h, 0);
    assert.equal(fleet.sageMakerEndpoints[0].idleHours24h, 24);

    assert.equal(fleet.managedAiServices.length, 1, 'Should discover Textract via Cost Explorer');
    assert.equal(fleet.managedAiServices[0].serviceName, 'Amazon Textract');
    assert.equal(fleet.managedAiServices[0].monthlySpendUsd, 450);

    // Case 2: Live Bedrock Converse evaluation
    const liveEval = await runLiveBedrockEvaluation({
      creds,
      region: 'us-east-1',
      prompt: 'Summarize this ticket',
      currentModelId: 'anthropic.claude-3-opus-20240229-v1:0',
      candidateModelIds: ['anthropic.claude-3-5-haiku-20241022-v1:0'],
      requestsPerDay: 5000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
    });
    assert.equal(liveEval.mode, 'live-bedrock');
    assert.equal(liveEval.candidates[0].liveOutput, 'Stubbed Bedrock summary');

    // Case 3: AccessDenied surfaces warning instead of crashing
    simulateAccessDenied = true;
    const partialFleet = await fetchLiveAiFinOpsFleet(creds, 'us-east-1');
    assert.ok(
      (partialFleet.warnings || []).some((w) => w.includes('sagemaker:ListEndpoints')),
      'Should surface missing SageMaker IAM permission warning'
    );

    console.log('   ✅ AI FinOps Live-SDK Integration Tests passed!');
  } finally {
    if (prevEndpoint === undefined) {
      delete process.env.AWS_ENDPOINT_URL;
    } else {
      process.env.AWS_ENDPOINT_URL = prevEndpoint;
    }
    server.close();
  }
}

if (require.main === module) {
  runAiFinOpsLiveMockTests().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
