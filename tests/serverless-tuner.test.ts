import {
  SERVERLESS_PRICING,
  evaluateLambdaOptimizations,
  evaluateApiGatewayOptimizations,
  calculateServerlessSummary,
  getSampleServerlessFleet,
} from '../src/lib/serverless/serverless-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runServerlessTunerTests() {
  console.log('  🧪 Running AWS Lambda & Serverless Cost Tuner Tests...');

  // 1. Validate Pricing Constants & 20% Graviton / 71% HTTP API Math
  const x86Rate = SERVERLESS_PRICING.lambdaX86PerGbSecond;
  const arm64Rate = SERVERLESS_PRICING.lambdaArm64PerGbSecond;
  const gravitonDiscount = (x86Rate - arm64Rate) / x86Rate;
  assert(Math.abs(gravitonDiscount - 0.20) < 0.001, 'Graviton2 ARM64 must be exactly 20% cheaper than x86');

  const restPrice = SERVERLESS_PRICING.apiGatewayRestPerMillion;
  const httpPrice = SERVERLESS_PRICING.apiGatewayHttpPerMillion;
  const httpDiscount = (restPrice - httpPrice) / restPrice;
  assert(Math.round(httpDiscount * 100) === 71, 'HTTP APIs must be 71.4% cheaper than REST APIs');
  console.log('    ✓ AWS Lambda & API Gateway pricing constants and discount mathematics validated');

  // 2. Lambda Memory Rightsizing with 25% Safety Buffer
  const sampleFleet = getSampleServerlessFleet();
  const webhookFn = sampleFleet.functions.find((f) => f.functionName === 'prod-order-webhook-processor')!;
  assert(!!webhookFn, 'Expected prod-order-webhook-processor in fleet');

  const webhookRecs = evaluateLambdaOptimizations(webhookFn);
  const memRec = webhookRecs.find((r) => r.type === 'memory_rightsizing');
  assert(!!memRec, 'Must recommend memory rightsizing for 1024MB function with 92MB peak usage');
  assert(memRec!.recommendedSpec.includes('128 MB'), 'Target memory should be 128MB with 25% buffer above 92MB');
  assert(memRec!.monthlySavingsUsd > 30, 'Memory reduction from 1024MB to 128MB must save >$30/mo');
  assert(memRec!.cliPlaybook.includes('--memory-size 128'), 'Must provide copyable CLI update command');
  console.log('    ✓ CloudWatch p99 memory rightsizing heuristic & 25% buffer validated');

  // 3. ARM64 Graviton Modernization
  const armRec = webhookRecs.find((r) => r.type === 'graviton_arm64');
  assert(!!armRec, 'Must recommend ARM64 Graviton upgrade for x86 function');
  assert(armRec!.savingsPercent === 20, 'Graviton upgrade must deliver 20% savings');
  assert(armRec!.cliPlaybook.includes('--architectures arm64'), 'Must output --architectures arm64');
  console.log('    ✓ Lambda ARM64 Graviton2 modernization validated');

  // 4. Provisioned Concurrency Waste Hunter
  const batchFn = sampleFleet.functions.find((f) => f.functionName === 'prod-analytics-batch-exporter')!;
  assert(!!batchFn, 'Expected batch exporter function');
  const batchRecs = evaluateLambdaOptimizations(batchFn);
  const concRec = batchRecs.find((r) => r.type === 'provisioned_concurrency_cleanup');
  assert(!!concRec, 'Must flag 15 idle provisioned concurrency units');
  assert(concRec!.monthlySavingsUsd > 50, 'Concurrency cleanup must save >$50/mo');
  console.log('    ✓ Idle provisioned concurrency waste detector validated');

  // 5. API Gateway REST to HTTP Migration (71% cut)
  const restApi = sampleFleet.apis.find((a) => a.apiId === 'api-rest-ecommerce')!;
  assert(!!restApi, 'Expected ecommerce REST API');
  const apiRecs = evaluateApiGatewayOptimizations(restApi);
  const httpRec = apiRecs.find((r) => r.type === 'apigateway_http_migration');
  assert(!!httpRec, 'Must recommend HTTP API migration for 35M requests/mo REST API');
  assert(httpRec!.monthlySavingsUsd === 87.5, '35M requests at ($3.50 - $1.00) must save exactly $87.50/mo');
  assert(httpRec!.savingsPercent === 71, 'Savings percentage must be 71%');
  assert(httpRec!.cliPlaybook.includes('--protocol-type HTTP'), 'Must generate HTTP API CLI creation command');
  console.log('    ✓ API Gateway REST ➔ HTTP API 71% migration economics validated');

  // 6. Portfolio Summary Metrics
  const summary = calculateServerlessSummary(sampleFleet.functions, sampleFleet.apis);
  assert(summary.totalFunctions === 4, 'Total functions must be 4');
  assert(summary.totalApiGateways === 3, 'Total API Gateways must be 3');
  assert(summary.totalMonthlySpendUsd > 500, 'Total monthly spend must exceed $500');
  assert(summary.potentialMonthlySavingsUsd > 200, 'Potential savings must exceed $200');
  assert(summary.overProvisionedMemoryCount >= 2, 'Should flag at least 2 over-provisioned functions');
  console.log('    ✓ Serverless portfolio summary aggregation validated');
}
