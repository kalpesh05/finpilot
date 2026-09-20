import {
  getSampleOpenSearchFleet,
  evaluateOpenSearchOptimizations,
  calculateOpenSearchSummary,
  getEquivalentGravitonSearchNodeType,
  generateIsmPolicy,
} from '../src/lib/opensearch/opensearch-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runOpenSearchTunerTests() {
  console.log('  🧪 Running Amazon OpenSearch Performance & Cost Tuner Tests...');

  // 1. Equivalent Graviton node mapping
  assert(getEquivalentGravitonSearchNodeType('r5.large.search') === 'r7g.large.search', 'r5.large.search must map to r7g.large.search');
  assert(getEquivalentGravitonSearchNodeType('m5.large.search') === 'm7g.large.search', 'm5.large.search must map to m7g.large.search');
  console.log('    ✓ OpenSearch node equivalent Graviton3 mapping validated');

  // 2. ISM JSON Policy generation
  const ismPolicyStr = generateIsmPolicy(7, 30, 365);
  const parsed = JSON.parse(ismPolicyStr);
  assert(parsed.policy.default_state === 'hot', 'Default state must be hot');
  assert(parsed.policy.states.length === 4, 'Must define 4 lifecycle states (hot, warm, cold, delete)');
  console.log('    ✓ Automated Index State Management (ISM) JSON generator validated');

  // 3. Fleet sample evaluation
  const fleet = getSampleOpenSearchFleet();
  assert(fleet.length >= 3, 'Expected >= 3 sample domains');

  // 4. UltraWarm storage migration for heavy hot logging domain
  const loggingDomain = fleet.find((d) => d.domainId === 'prod-central-logging');
  assert(!!loggingDomain, 'Central logging domain must exist');
  const optLogging = evaluateOpenSearchOptimizations(loggingDomain!);
  const warmRec = optLogging.recommendations.find((r) => r.type === 'ultrawarm_migration');
  assert(!!warmRec, 'Must recommend UltraWarm migration for 12TB hot storage domain');
  assert(warmRec!.monthlySavingsUsd > 500, 'UltraWarm savings should exceed $500/mo on 12TB');

  const gravRec = optLogging.recommendations.find((r) => r.type === 'graviton_upgrade');
  assert(!!gravRec, 'Must recommend Graviton3 upgrade for r5 data nodes');
  assert(gravRec!.savingsPercent === 20, 'Graviton3 savings should be 20%');
  console.log('    ✓ UltraWarm storage tiering and Graviton3 node modernization validated');

  // 5. Dedicated master node rightsizing on small non-prod cluster
  const stagingDomain = fleet.find((d) => d.domainId === 'staging-observability');
  assert(!!stagingDomain, 'Staging domain must exist');
  const optStaging = evaluateOpenSearchOptimizations(stagingDomain!);
  const masterRec = optStaging.recommendations.find((r) => r.type === 'master_downsize');
  assert(!!masterRec, 'Must recommend removing dedicated masters for 2-node staging cluster');
  console.log('    ✓ Dedicated master node rightsizing validated');

  // 6. Fleet summary aggregation
  const summary = calculateOpenSearchSummary(fleet);
  assert(summary.totalDomains === fleet.length, 'Total domains count must match');
  assert(summary.totalStorageTb >= 10, 'Total storage should exceed 10 TB');
  assert(summary.potentialMonthlySavingsUsd > 500, 'Potential monthly savings must exceed $500');
  console.log('    ✓ OpenSearch fleet financial summary validated');
}
