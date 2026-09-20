import {
  getSampleElastiCacheFleet,
  evaluateClusterOptimizations,
  calculateElastiCacheSummary,
  getEquivalentGravitonNodeType,
} from '../src/lib/elasticache/elasticache-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runElastiCacheTunerTests() {
  console.log('  🧪 Running Amazon ElastiCache Performance & Cost Tuner Tests...');

  // 1. Equivalent Graviton node mapping
  assert(getEquivalentGravitonNodeType('cache.r5.large') === 'cache.r7g.large', 'r5.large must map to r7g.large');
  assert(getEquivalentGravitonNodeType('cache.m5.xlarge') === 'cache.m7g.xlarge', 'm5.xlarge must map to m7g.xlarge');
  console.log('    ✓ Cache node equivalent Graviton3 mapping validated');

  // 2. Fleet sample evaluation
  const fleet = getSampleElastiCacheFleet();
  assert(fleet.length >= 4, 'Expected >= 4 sample clusters');

  // 3. Graviton upgrade on Intel r5 cluster
  const intelCluster = fleet.find((c) => c.clusterId === 'prod-redis-session-store');
  assert(!!intelCluster, 'Intel session store cluster must exist');
  const optIntel = evaluateClusterOptimizations(intelCluster!);
  const gravRec = optIntel.recommendations.find((r) => r.type === 'graviton_upgrade');
  assert(!!gravRec, 'Must recommend Graviton upgrade on Intel cluster');
  assert(gravRec!.targetNodeType === 'cache.r7g.xlarge', 'Target node must be r7g.xlarge');
  assert(gravRec!.savingsPercent === 20, 'Graviton savings should be 20%');
  console.log('    ✓ Graviton3 cluster modernization recommendations validated');

  // 4. Data Tiering on large memory cluster (>50GB)
  const largeCluster = fleet.find((c) => c.clusterId === 'prod-redis-large-catalog');
  assert(!!largeCluster, 'Large catalog cluster must exist');
  const optLarge = evaluateClusterOptimizations(largeCluster!);
  const dataTieringRec = optLarge.recommendations.find((r) => r.type === 'data_tiering');
  assert(!!dataTieringRec, 'Must recommend Data Tiering for cluster with >50GB RAM');
  assert(dataTieringRec!.savingsPercent >= 40, 'Data tiering savings should exceed 40%');
  console.log('    ✓ NVMe SSD Data Tiering recommendations validated');

  // 5. Staging Multi-AZ replica removal
  const stagingCluster = fleet.find((c) => c.clusterId === 'staging-redis-cluster');
  assert(!!stagingCluster, 'Staging cluster must exist');
  const optStaging = evaluateClusterOptimizations(stagingCluster!);
  const standbyRec = optStaging.recommendations.find((r) => r.type === 'remove_dev_standby');
  assert(!!standbyRec, 'Must recommend removing Multi-AZ on staging cluster');
  assert(standbyRec!.savingsPercent === 50, 'Removing standby replica should save 50%');
  console.log('    ✓ Non-production Multi-AZ standby removal validated');

  // 6. Fleet summary aggregation
  const summary = calculateElastiCacheSummary(fleet);
  assert(summary.totalClusters === fleet.length, 'Total clusters count must match');
  assert(summary.potentialMonthlySavingsUsd > 200, 'Potential monthly savings must exceed $200');
  console.log('    ✓ ElastiCache fleet financial summary validated');
}
