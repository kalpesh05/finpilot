import {
  LambdaFunction,
  ApiGatewayEndpoint,
  ServerlessRecommendation,
  ServerlessFleetSummary,
} from './types';

// Official AWS Lambda & API Gateway Pricing (us-east-1)
export const SERVERLESS_PRICING = {
  lambdaRequestsPerMillion: 0.20,
  lambdaX86PerGbSecond: 0.0000166667,
  lambdaArm64PerGbSecond: 0.0000133334, // 20% cheaper than x86
  lambdaProvisionedConcurrencyPerGbSecond: 0.0000041667, // ~$10.95/GB-month
  apiGatewayRestPerMillion: 3.50,
  apiGatewayHttpPerMillion: 1.00, // 71.4% cheaper than REST
};

/**
 * Evaluates memory rightsizing, ARM64 Graviton upgrade, and provisioned concurrency
 * opportunities for an individual AWS Lambda function.
 */
export function evaluateLambdaOptimizations(fn: LambdaFunction): ServerlessRecommendation[] {
  const recommendations: ServerlessRecommendation[] = [];
  const rate = fn.architecture === 'arm64'
    ? SERVERLESS_PRICING.lambdaArm64PerGbSecond
    : SERVERLESS_PRICING.lambdaX86PerGbSecond;
  let residualMonthlyCost = fn.monthlyCostUsd;
  let effectiveMemoryMb = fn.memorySizeMb;

  // 1. Memory Rightsizing Heuristic (p99 memory + 25% safety buffer)
  const targetBufferMemoryMb = Math.round(fn.p99MemoryUsedMb * 1.25);
  // Round up to nearest 64MB, minimum 128MB
  const recommendedMemoryMb = Math.max(128, Math.ceil(targetBufferMemoryMb / 64) * 64);

  if (recommendedMemoryMb <= fn.memorySizeMb * 0.70) {
    const currentGbSeconds = (fn.memorySizeMb / 1024) * (fn.averageDurationMs / 1000) * fn.monthlyInvocations;
    const targetGbSeconds = (recommendedMemoryMb / 1024) * (fn.averageDurationMs / 1000) * fn.monthlyInvocations;
    const rawDurationSavingsUsd = (currentGbSeconds - targetGbSeconds) * rate;
    const durationSavingsUsd = Math.min(residualMonthlyCost, Math.max(0, rawDurationSavingsUsd));

    if (durationSavingsUsd > 5.0) {
      residualMonthlyCost = Math.max(0, residualMonthlyCost - durationSavingsUsd);
      effectiveMemoryMb = recommendedMemoryMb;

      recommendations.push({
        id: `rec-mem-${fn.functionName}`,
        resourceId: fn.functionName,
        type: 'memory_rightsizing',
        title: `Rightsize Memory: ${fn.memorySizeMb}MB ➔ ${recommendedMemoryMb}MB (${Math.round((1 - recommendedMemoryMb / fn.memorySizeMb) * 100)}% Cut)`,
        description: `Function observed peak p99 memory usage of only ${fn.p99MemoryUsedMb}MB against an allocated ${fn.memorySizeMb}MB limit. Rightsizing to ${recommendedMemoryMb}MB preserves a generous 25% safety buffer while drastically reducing per-millisecond GB-s execution charges.`,
        currentSpec: `${fn.memorySizeMb} MB`,
        recommendedSpec: `${recommendedMemoryMb} MB (+25% buffer above ${fn.p99MemoryUsedMb}MB p99)`,
        monthlySavingsUsd: Math.round(durationSavingsUsd * 100) / 100,
        savingsPercent: Math.round((durationSavingsUsd / fn.monthlyCostUsd) * 100),
        risk: 'Zero Downtime',
        cliPlaybook: `aws lambda update-function-configuration \\\n  --function-name "${fn.functionName}" \\\n  --memory-size ${recommendedMemoryMb}`,
        terraformPlaybook: `resource "aws_lambda_function" "fn" {\n  function_name = "${fn.functionName}"\n  memory_size   = ${recommendedMemoryMb}\n}`,
        serverlessYamlSnippet: `functions:\n  ${fn.functionName}:\n    memorySize: ${recommendedMemoryMb}`,
      });
    }
  }

  // 2. ARM64 Graviton Modernization Heuristic (20% Direct Price Cut on residual compute cost)
  if (fn.architecture === 'x86_64') {
    const baselineGbSeconds = (fn.memorySizeMb / 1024) * (fn.averageDurationMs / 1000) * fn.monthlyInvocations;
    const baselineGravitonDelta = baselineGbSeconds * (SERVERLESS_PRICING.lambdaX86PerGbSecond - SERVERLESS_PRICING.lambdaArm64PerGbSecond);
    const effectiveGbSeconds = (effectiveMemoryMb / 1024) * (fn.averageDurationMs / 1000) * fn.monthlyInvocations;
    const effectiveDurationCost = effectiveGbSeconds * SERVERLESS_PRICING.lambdaX86PerGbSecond;
    const effectiveGravitonCost = effectiveGbSeconds * SERVERLESS_PRICING.lambdaArm64PerGbSecond;
    const gravitonSavingsUsd = Math.min(
      residualMonthlyCost * 0.20,
      Math.max(0, effectiveDurationCost - effectiveGravitonCost)
    );

    if (baselineGravitonDelta > 5.0 && gravitonSavingsUsd > 0) {
      residualMonthlyCost = Math.max(0, residualMonthlyCost - gravitonSavingsUsd);
      const isInterpreted = fn.runtime.includes('node') || fn.runtime.includes('python');
      recommendations.push({
        id: `rec-arm64-${fn.functionName}`,
        resourceId: fn.functionName,
        type: 'graviton_arm64',
        title: `Modernize Architecture to AWS Graviton2 (ARM64, 20% Direct Cut)`,
        description: `Runtime ${fn.runtime} runs natively on ARM64 with zero code modifications. Switching architecture from x86_64 to arm64 yields an instant 20% price reduction on GB-second rates and up to 19% faster cold starts.`,
        currentSpec: `x86_64 (${fn.runtime})`,
        recommendedSpec: `arm64 / Graviton2 (${fn.runtime})`,
        monthlySavingsUsd: Math.round(gravitonSavingsUsd * 100) / 100,
        savingsPercent: 20,
        risk: isInterpreted ? 'Zero Downtime' : 'Low Risk',
        cliPlaybook: `aws lambda update-function-configuration \\\n  --function-name "${fn.functionName}" \\\n  --architectures arm64`,
        terraformPlaybook: `resource "aws_lambda_function" "fn" {\n  function_name = "${fn.functionName}"\n  architectures = ["arm64"]\n}`,
        serverlessYamlSnippet: `provider:\n  architecture: arm64`,
      });
    }
  }

  // 3. Idle Provisioned Concurrency Waste Heuristic (Little's Law concurrency check, applied to residual cost)
  if (fn.hasProvisionedConcurrency && fn.provisionedConcurrencyCount > 0) {
    const monthlySeconds = 730 * 3600;
    const arrivalRatePerSec = fn.monthlyInvocations / monthlySeconds;
    const averageConcurrencyNeeded = arrivalRatePerSec * (fn.averageDurationMs / 1000);

    // If provisioned concurrency exceeds 2.5x average concurrency needed, flag waste
    if (fn.provisionedConcurrencyCount > Math.max(2, averageConcurrencyNeeded * 2.5)) {
      const monthlyHours = 730;
      const hourlyPerInstance = (effectiveMemoryMb / 1024) * SERVERLESS_PRICING.lambdaProvisionedConcurrencyPerGbSecond * 3600;
      const totalMonthlyConcurrencyCost = hourlyPerInstance * fn.provisionedConcurrencyCount * monthlyHours;
      const rawPotentialSavingsUsd = totalMonthlyConcurrencyCost * 0.70; // 70% saved by disabling during low-traffic off-hours
      const potentialSavingsUsd = Math.min(residualMonthlyCost, rawPotentialSavingsUsd);
      residualMonthlyCost = Math.max(0, residualMonthlyCost - potentialSavingsUsd);

      recommendations.push({
        id: `rec-concurrency-${fn.functionName}`,
        resourceId: fn.functionName,
        type: 'provisioned_concurrency_cleanup',
        title: `Schedule or Downscale Idle Provisioned Concurrency (${fn.provisionedConcurrencyCount} Warm Instances)`,
        description: `Function maintains ${fn.provisionedConcurrencyCount} provisioned concurrency instances 24/7 despite average concurrency needed of only ${Math.round(averageConcurrencyNeeded * 10) / 10} (${Math.round(arrivalRatePerSec * 60)} req/min). Scheduling concurrency to sleep outside peak hours eliminates $${Math.round(potentialSavingsUsd)}/mo in idle standbys.`,
        currentSpec: `${fn.provisionedConcurrencyCount} Provisioned Units (24/7 Warm)`,
        recommendedSpec: `Auto-scaling concurrency (0 off-peak / ${Math.ceil(fn.provisionedConcurrencyCount * 0.4)} peak)`,
        monthlySavingsUsd: Math.round(potentialSavingsUsd * 100) / 100,
        savingsPercent: Math.round((potentialSavingsUsd / fn.monthlyCostUsd) * 100),
        risk: 'Low Risk',
        cliPlaybook: `aws lambda delete-provisioned-concurrency-config \\\n  --function-name "${fn.functionName}" \\\n  --qualifier live`,
        terraformPlaybook: `# Configure Application Auto Scaling policy for scheduled concurrency`,
        serverlessYamlSnippet: `functions:\n  ${fn.functionName}:\n    provisionedConcurrency: 0 # Dynamic autoscaling`,
      });
    }
  }

  return recommendations;
}

/**
 * Evaluates REST API vs. HTTP API migration opportunities for Amazon API Gateway.
 */
export function evaluateApiGatewayOptimizations(api: ApiGatewayEndpoint): ServerlessRecommendation[] {
  const recommendations: ServerlessRecommendation[] = [];

  if (api.apiType === 'REST') {
    // HTTP APIs are $1.00/M vs REST $3.50/M
    const millionRequests = api.monthlyRequests / 1_000_000;
    const currentRestCost = millionRequests * SERVERLESS_PRICING.apiGatewayRestPerMillion;
    const targetHttpCost = millionRequests * SERVERLESS_PRICING.apiGatewayHttpPerMillion;
    const savingsUsd = currentRestCost - targetHttpCost;

    if (savingsUsd > 10.0) {
      recommendations.push({
        id: `rec-apigw-${api.apiId}`,
        resourceId: api.apiName,
        type: 'apigateway_http_migration',
        title: `Migrate REST API to HTTP API (71% Cost Reduction)`,
        description: `API Gateway "${api.apiName}" processes ${Math.round(millionRequests * 10) / 10}M requests/mo on expensive v1 REST API ($3.50/M). Migrating standard proxy routes to v2 HTTP API ($1.00/M) saves 71% with lower latency and OIDC/JWT native auth.`,
        currentSpec: `REST API ($3.50 per 1M requests)`,
        recommendedSpec: `HTTP API ($1.00 per 1M requests, 71.4% cheaper)`,
        monthlySavingsUsd: Math.round(savingsUsd * 100) / 100,
        savingsPercent: 71,
        risk: 'Low Risk',
        cliPlaybook: `aws apigatewayv2 create-api \\\n  --name "${api.apiName}-v2" \\\n  --protocol-type HTTP \\\n  --target <LAMBDA_ARN>`,
        terraformPlaybook: `resource "aws_apigatewayv2_api" "http_api" {\n  name          = "${api.apiName}-v2"\n  protocol_type = "HTTP"\n}`,
        serverlessYamlSnippet: `provider:\n  httpApi:\n    cors: true`,
      });
    }
  }

  return recommendations;
}

/**
 * Calculates high-level portfolio summary metrics for the Serverless Tuner.
 */
export function calculateServerlessSummary(
  functions: LambdaFunction[],
  apis: ApiGatewayEndpoint[]
): ServerlessFleetSummary {
  const lambdaSpend = functions.reduce((sum, f) => sum + f.monthlyCostUsd, 0);
  const apiSpend = apis.reduce((sum, a) => sum + a.monthlyCostUsd, 0);
  const totalMonthlySpendUsd = Math.round((lambdaSpend + apiSpend) * 100) / 100;

  const lambdaRecs = functions.flatMap((f) => evaluateLambdaOptimizations(f));
  const apiRecs = apis.flatMap((a) => evaluateApiGatewayOptimizations(a));
  const potentialMonthlySavingsUsd = Math.round(
    (lambdaRecs.reduce((sum, r) => sum + r.monthlySavingsUsd, 0) +
     apiRecs.reduce((sum, r) => sum + r.monthlySavingsUsd, 0)) * 100
  ) / 100;

  const gravitonCount = functions.filter((f) => f.architecture === 'arm64').length;
  const gravitonAdoptionPercent = functions.length > 0
    ? Math.round((gravitonCount / functions.length) * 100)
    : 0;

  const overProvisionedMemoryCount = functions.filter(
    (f) => f.p99MemoryUsedMb * 1.25 <= f.memorySizeMb * 0.70
  ).length;

  const totalInvocationsMonthly = functions.reduce((sum, f) => sum + f.monthlyInvocations, 0);

  return {
    totalFunctions: functions.length,
    totalApiGateways: apis.length,
    totalMonthlySpendUsd,
    potentialMonthlySavingsUsd,
    gravitonAdoptionPercent,
    overProvisionedMemoryCount,
    totalInvocationsMonthly,
  };
}

/**
 * Sample realistic enterprise Serverless fleet.
 */
export function getSampleServerlessFleet(): {
  functions: LambdaFunction[];
  apis: ApiGatewayEndpoint[];
} {
  const functions: LambdaFunction[] = [
    {
      functionName: 'prod-order-webhook-processor',
      functionArn: 'arn:aws:lambda:us-east-1:123456789012:function:prod-order-webhook-processor',
      runtime: 'nodejs20.x',
      memorySizeMb: 1024,
      architecture: 'x86_64',
      p99MemoryUsedMb: 92, // Heavily over-allocated!
      averageDurationMs: 140,
      monthlyInvocations: 18_000_000,
      hasProvisionedConcurrency: false,
      provisionedConcurrencyCount: 0,
      monthlyCostUsd: 46.50,
      environment: 'production',
      region: 'us-east-1',
    },
    {
      functionName: 'prod-media-image-resizer',
      functionArn: 'arn:aws:lambda:us-east-1:123456789012:function:prod-media-image-resizer',
      runtime: 'python3.11',
      memorySizeMb: 2048,
      architecture: 'x86_64',
      p99MemoryUsedMb: 240, // 2048MB down to 320MB!
      averageDurationMs: 420,
      monthlyInvocations: 8_500_000,
      hasProvisionedConcurrency: false,
      provisionedConcurrencyCount: 0,
      monthlyCostUsd: 123.80,
      environment: 'production',
      region: 'us-east-1',
    },
    {
      functionName: 'prod-analytics-batch-exporter',
      functionArn: 'arn:aws:lambda:us-east-1:123456789012:function:prod-analytics-batch-exporter',
      runtime: 'nodejs20.x',
      memorySizeMb: 1024,
      architecture: 'arm64',
      p99MemoryUsedMb: 480,
      averageDurationMs: 850,
      monthlyInvocations: 2_000_000,
      hasProvisionedConcurrency: true,
      provisionedConcurrencyCount: 15, // Idle warm concurrency
      monthlyCostUsd: 184.20,
      environment: 'production',
      region: 'us-east-1',
    },
    {
      functionName: 'staging-auth-token-validator',
      functionArn: 'arn:aws:lambda:us-east-1:123456789012:function:staging-auth-token-validator',
      runtime: 'nodejs20.x',
      memorySizeMb: 512,
      architecture: 'x86_64',
      p99MemoryUsedMb: 85,
      averageDurationMs: 45,
      monthlyInvocations: 12_000_000,
      hasProvisionedConcurrency: false,
      provisionedConcurrencyCount: 0,
      monthlyCostUsd: 16.90,
      environment: 'staging',
      region: 'us-east-1',
    },
  ];

  const apis: ApiGatewayEndpoint[] = [
    {
      apiId: 'api-rest-ecommerce',
      apiName: 'ecommerce-public-checkout-api',
      apiType: 'REST',
      monthlyRequests: 35_000_000, // 35M * $3.50 = $122.50 vs $35.00 HTTP!
      monthlyCostUsd: 122.50,
      environment: 'production',
      region: 'us-east-1',
    },
    {
      apiId: 'api-rest-partner-ingest',
      apiName: 'partner-webhooks-ingest-api',
      apiType: 'REST',
      monthlyRequests: 22_000_000, // 22M * $3.50 = $77.00 vs $22.00 HTTP!
      monthlyCostUsd: 77.00,
      environment: 'production',
      region: 'us-east-1',
    },
    {
      apiId: 'api-http-notifications',
      apiName: 'notifications-microservice-http',
      apiType: 'HTTP',
      monthlyRequests: 40_000_000,
      monthlyCostUsd: 40.00,
      environment: 'production',
      region: 'us-east-1',
    },
  ];

  return { functions, apis };
}
