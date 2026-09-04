import {
  runEdgeSimulation,
  generateTerraformCloudFrontOriginShield,
  generateTerraformGlobalAccelerator,
  generateTerraformRoute53Lbr,
  generateCliEdgeCommand,
  BASELINE_TRAFFIC_GB,
  BASELINE_CACHEABLE_PERCENT,
  DIRECT_INTERNET_RATE_PER_GB,
  REGIONAL_LATENCY_BENCHMARKS,
} from '../src/lib/edge-optimizer/edge-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runEdgeOptimizerTests() {
  console.log('  🧪 Running Multi-Region Latency & Egress Optimizer Tests...');

  // 1. Validate Baseline Parameters & Direct Egress Calculations
  assert(BASELINE_TRAFFIC_GB === 18500.0, `Expected 18,500 GB traffic, got ${BASELINE_TRAFFIC_GB}`);
  assert(DIRECT_INTERNET_RATE_PER_GB === 0.090, `Expected $0.090/GB direct rate, got ${DIRECT_INTERNET_RATE_PER_GB}`);
  assert(BASELINE_CACHEABLE_PERCENT === 68.0, `Expected 68% cacheable content, got ${BASELINE_CACHEABLE_PERCENT}`);

  const defaultSummary = runEdgeSimulation();
  assert(
    defaultSummary.currentMonthlySpendUsd === 1665.0,
    `Expected $1,665.00 direct monthly spend, got ${defaultSummary.currentMonthlySpendUsd}`
  );
  console.log('    ✓ Baseline parameters (18.5 TB/mo, $0.090/GB, $1,665.00/mo spend) verified');

  // 2. Validate CloudFront + Origin Shield Economics & Net Savings
  assert(
    defaultSummary.optimizedMonthlySpendUsd === 582.75,
    `Expected $582.75 optimized spend, got ${defaultSummary.optimizedMonthlySpendUsd}`
  );
  assert(
    defaultSummary.netMonthlySavingsUsd === 1082.25,
    `Expected $1,082.25 net savings, got ${defaultSummary.netMonthlySavingsUsd}`
  );
  assert(
    defaultSummary.savingsPercentage === 65.0,
    `Expected 65.0% savings percentage, got ${defaultSummary.savingsPercentage}%`
  );
  console.log('    ✓ CloudFront Origin Shield economics ($582.75/mo spend, $1,082.25/mo / 65% net savings) verified');

  // 3. Validate Global Regional Latency Benchmarks & Reductions
  assert(REGIONAL_LATENCY_BENCHMARKS.length === 5, 'Must have 5 continental region benchmarks');
  const na = REGIONAL_LATENCY_BENCHMARKS.find((r) => r.regionCode === 'us-east-1');
  const eu = REGIONAL_LATENCY_BENCHMARKS.find((r) => r.regionCode === 'eu-central-1');
  const apac = REGIONAL_LATENCY_BENCHMARKS.find((r) => r.regionCode === 'ap-southeast-1');

  assert(!!na && na.directLatencyMs === 35 && na.cloudfrontLatencyMs === 18, 'NA latency must drop 35ms -> 18ms');
  assert(!!eu && eu.directLatencyMs === 145 && eu.cloudfrontLatencyMs === 24, 'EU latency must drop 145ms -> 24ms');
  assert(!!apac && apac.directLatencyMs === 230 && apac.cloudfrontLatencyMs === 38, 'APAC latency must drop 230ms -> 38ms');

  // Global P95 latency drop
  assert(
    defaultSummary.p95LatencyReductionMs === 183,
    `Expected 183ms P95 latency drop (215ms -> 32ms), got ${defaultSummary.p95LatencyReductionMs}ms`
  );
  assert(
    defaultSummary.speedupMultiplier === 6.7,
    `Expected 6.7x speedup, got ${defaultSummary.speedupMultiplier}`
  );
  console.log('    ✓ Global continental latency benchmarks and 6.7x P95 response speedup verified');

  // 4. Validate Strategy Comparison Matrix
  assert(defaultSummary.strategies.length === 4, 'Must evaluate 4 architectural strategies');
  const directStrat = defaultSummary.strategies.find((s) => s.strategy === 'direct_internet');
  const shieldStrat = defaultSummary.strategies.find((s) => s.strategy === 'cloudfront_origin_shield');
  const gaStrat = defaultSummary.strategies.find((s) => s.strategy === 'global_accelerator');

  assert(!!directStrat && directStrat.cacheHitRatioPercent === 0, 'Direct strategy CHR must be 0%');
  assert(!!shieldStrat && shieldStrat.recommended === true, 'CloudFront + Shield must be recommended winner');
  assert(!!shieldStrat && shieldStrat.cacheHitRatioPercent === 61.9, 'CloudFront + Shield total CHR must be 61.9%');
  assert(!!gaStrat && gaStrat.monthlyCostUsd > defaultSummary.currentMonthlySpendUsd, 'Global Accelerator must carry premium cost');
  console.log('    ✓ 4-way architectural strategy comparison matrix and winner selection verified');

  // 5. Validate Origin Shield ROI Metrics
  const os = defaultSummary.originShieldMetrics;
  assert(os.originEgressSavedGb === 11451.5 || os.originEgressSavedGb > 11000, 'Origin egress saved must be >11 TB');
  assert(os.originEgressSavingsUsd > 1000, 'Origin egress savings must exceed $1,000');
  assert(os.roiMultiplier > 50, `Origin Shield ROI multiplier must be >50x, got ${os.roiMultiplier}x`);
  console.log('    ✓ Origin Shield ROI calculations (>11 TB saved, >50x ROI multiplier) verified');

  // 6. Validate Dynamic Simulation Scaling
  // Scale traffic to 50,000 GB (50 TB)
  const scaled50Tb = runEdgeSimulation({ trafficVolumeGb: 50000 });
  assert(scaled50Tb.currentMonthlySpendUsd === 4500.0, `Expected $4,500 direct spend for 50TB, got ${scaled50Tb.currentMonthlySpendUsd}`);
  assert(scaled50Tb.optimizedMonthlySpendUsd < 1650.0, 'Optimized 50TB spend must be < $1,650');
  assert(scaled50Tb.netMonthlySavingsUsd > 2800.0, 'Net savings on 50TB must exceed $2,800/mo');

  // Adjust cacheability to 90%
  const highCache = runEdgeSimulation({ cacheablePercent: 90 });
  assert(highCache.originShieldMetrics.originEgressSavedGb > defaultSummary.originShieldMetrics.originEgressSavedGb, 'Higher cacheability must save more origin egress');
  console.log('    ✓ Dynamic simulation scaling (50 TB traffic surge, 90% caching) verified');

  // 7. Validate Terraform Blueprints
  const tfCf = generateTerraformCloudFrontOriginShield();
  assert(tfCf.includes('resource "aws_cloudfront_distribution" "optimized_edge"'), 'Must define CloudFront distribution');
  assert(tfCf.includes('origin_shield {'), 'Must include origin_shield block');
  assert(tfCf.includes('origin_shield_region = "us-east-1"'), 'Must specify origin shield region');

  const tfGa = generateTerraformGlobalAccelerator();
  assert(tfGa.includes('resource "aws_global_accelerator_accelerator"'), 'Must define Global Accelerator');
  assert(tfGa.includes('resource "aws_global_accelerator_endpoint_group"'), 'Must define endpoint group');

  const tfR53 = generateTerraformRoute53Lbr();
  assert(tfR53.includes('latency_routing_policy {'), 'Must define latency_routing_policy block');
  console.log('    ✓ Terraform CloudFront Origin Shield, Anycast, and Route 53 LBR blueprints verified');

  // 8. Validate AWS CLI Command Generator
  const cliCmd = generateCliEdgeCommand();
  assert(cliCmd.includes('aws cloudfront create-invalidation'), 'Must generate cloudfront create-invalidation command');
  console.log('    ✓ AWS CLI edge command generator verified');

  console.log('  ✅ Multi-Region Latency & Egress Optimizer Engine: ALL 8 TEST SUITES PASSED!\n');
}
