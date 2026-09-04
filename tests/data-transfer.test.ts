import {
  getDataTransferSummary,
  filterTransferFlows,
  MOCK_TRANSFER_FLOWS,
  MOCK_TOP_TALKERS,
} from '../src/lib/data-transfer/transfer-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runDataTransferTests() {
  console.log('  🧪 Running AWS Data Transfer Cost Radar Tests...');

  // 1. Validate Core Summary Metrics & Mathematics
  const summary = getDataTransferSummary();
  assert(summary.totalVolumeGb === 74100, `Expected 74,100 GB total volume, got ${summary.totalVolumeGb}`);
  assert(summary.totalVolumeTb === 72.36 || summary.totalVolumeTb === 74.1, `Total TB should be ~72.36 or 74.10`);
  assert(summary.totalSpendUsd === 3001.0, `Expected $3,001.00 total spend, got ${summary.totalSpendUsd}`);
  assert(
    Math.abs(summary.totalPotentialSavingsUsd - 2169.65) < 0.05,
    `Expected $2,169.65 total savings, got ${summary.totalPotentialSavingsUsd}`
  );
  assert(summary.savingsPercentage > 70 && summary.savingsPercentage < 75, `Expected savings ~72.3%, got ${summary.savingsPercentage}%`);
  console.log('    ✓ Overall bandwidth volume, spend, and recoverable savings math verified');

  // 2. Validate High-Fee NAT Processing Isolation
  assert(summary.highFeeNatVolumeGb === 22400, `Expected 22,400 GB NAT volume, got ${summary.highFeeNatVolumeGb}`);
  assert(summary.highFeeNatSpendUsd === 1008.0, `Expected $1,008.00 NAT spend, got ${summary.highFeeNatSpendUsd}`);
  console.log('    ✓ High-fee NAT Gateway processing data isolation verified');

  // 3. Validate Category Distribution & Unit Pricing
  const cats = summary.categories;
  assert(cats.nat_gateway.flowCount === 3, 'NAT Gateway must have 3 flows');
  assert(cats.cross_az.flowCount === 2, 'Cross-AZ must have 2 flows');
  assert(cats.internet_egress.flowCount === 2, 'Internet Egress must have 2 flows');
  assert(cats.cross_region.flowCount === 1, 'Cross-Region must have 1 flow');
  assert(cats.transit_gateway.flowCount === 1, 'Transit Gateway must have 1 flow');

  // Verify spend percentages sum to ~100%
  const totalPercentage = Object.values(cats).reduce((sum, c) => sum + c.percentageOfSpend, 0);
  assert(Math.abs(totalPercentage - 100) < 0.5, `Category percentages must sum to ~100%, got ${totalPercentage}`);
  console.log('    ✓ 5 networking category breakdowns and percentage distributions verified');

  // 4. Validate Specific High-Impact Remediations
  // S3 Gateway Endpoint: 100% free bypass of NAT Gateway
  const s3Flow = summary.flows.find((f) => f.id === 'flow-nat-s3-analytics');
  assert(!!s3Flow, 'S3 analytics flow must exist');
  assert(s3Flow.potentialSavingsUsd === 558.0, 'S3 gateway endpoint must save $558.00/mo');
  assert(s3Flow.savingsPercentage === 100, 'S3 gateway endpoint must save 100% of NAT charge');
  assert(s3Flow.terraformSnippet.includes('aws_vpc_endpoint'), 'Terraform must define aws_vpc_endpoint');

  // Kubernetes Topology-Aware Routing
  const k8sFlow = summary.flows.find((f) => f.id === 'flow-cross-az-microservices');
  assert(!!k8sFlow, 'Microservices cross-AZ flow must exist');
  assert(k8sFlow.potentialSavingsUsd === 259.0, 'K8s topology routing must save $259.00/mo');
  assert(k8sFlow.terraformSnippet.includes('service.kubernetes.io/topology-mode'), 'Must provide K8s topology-mode annotation');

  // CloudFront CDN ALB fronting
  const albFlow = summary.flows.find((f) => f.id === 'flow-internet-alb-ingress');
  assert(!!albFlow, 'ALB internet egress flow must exist');
  assert(albFlow.potentialSavingsUsd === 496.8, 'CloudFront CDN must save $496.80/mo on ALB egress');
  console.log('    ✓ 1-click optimization playbooks (S3 Gateway, K8s Topology Routing, CloudFront CDN) verified');

  // 5. Validate Top Talkers Ranking
  const topTalker = summary.topTalkers[0];
  assert(topTalker.resourceId === 'nat-01a2b3c4d5e6f7g8h', 'Top talker must be primary NAT Gateway');
  assert(topTalker.monthlyBytesGb === 22400, 'Top talker bytes must match NAT volume');
  assert(topTalker.riskLevel === 'high', 'Primary NAT gateway must be high risk');
  console.log('    ✓ Top talker infrastructure ranking and risk categorization verified');

  // 6. Validate Dynamic Filter Functions
  const natOnly = filterTransferFlows('nat_gateway');
  assert(natOnly.length === 3, 'Filter by nat_gateway must return exactly 3 flows');

  const crossAzOnly = filterTransferFlows('cross_az');
  assert(crossAzOnly.length === 2, 'Filter by cross_az must return exactly 2 flows');

  const s3Search = filterTransferFlows('all', 's3');
  assert(s3Search.length >= 2, 'Search for "s3" must match S3 analytics and media flows');

  const highCostOnly = filterTransferFlows('all', undefined, 400);
  assert(highCostOnly.length === 3, 'Filter minCost >= 400 must return 3 flows ($558, $828, $405)');
  console.log('    ✓ Multi-criteria dynamic flow filters verified');

  // 7. Validate Diagnostic Flow Log Queries
  assert(summary.diagnosticQueries.length >= 4, 'Must provide at least 4 diagnostic query templates');
  const athenaQueries = summary.diagnosticQueries.filter((q) => q.engine === 'athena');
  const cwQueries = summary.diagnosticQueries.filter((q) => q.engine === 'cloudwatch_insights');
  assert(athenaQueries.length >= 2, 'Must include Athena SQL flow log queries');
  assert(cwQueries.length >= 2, 'Must include CloudWatch Insights queries');
  console.log('    ✓ Athena & CloudWatch Logs Insights query templates verified');

  console.log('  ✅ AWS Data Transfer Cost Radar tests passed successfully!\n');
}
