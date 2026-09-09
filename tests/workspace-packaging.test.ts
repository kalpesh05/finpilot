import {
  PACK_DEFINITIONS,
  LENS_ROUTES,
  LENS_DEFINITIONS,
  isRouteInLens,
  isRouteInActivePacks,
  FeaturePackId,
} from '../src/lib/packaging/types';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runWorkspacePackagingTests() {
  console.log('  🧪 Running Workspace Packaging & Persona Lenses Tests...');

  // 1. Validate Feature Pack Definitions & Commercial Tiers
  const packKeys = Object.keys(PACK_DEFINITIONS) as FeaturePackId[];
  assert(packKeys.length === 5, `Expected 5 feature packs, got ${packKeys.length}`);
  assert(packKeys.includes('core'), 'Must include core pack');
  assert(packKeys.includes('devops_k8s'), 'Must include devops_k8s pack');
  assert(packKeys.includes('database_storage'), 'Must include database_storage pack');
  assert(packKeys.includes('governance_enterprise'), 'Must include governance_enterprise pack');
  assert(packKeys.includes('multicloud'), 'Must include multicloud pack');

  // Validate Tiers & Pricing
  assert(PACK_DEFINITIONS.core.tier === 'starter', 'Core pack must be starter tier');
  assert(PACK_DEFINITIONS.core.monthlyPriceUsd === 99, 'Starter must be $99/mo');

  assert(PACK_DEFINITIONS.devops_k8s.tier === 'growth', 'DevOps pack must be growth tier');
  assert(PACK_DEFINITIONS.database_storage.tier === 'growth', 'Database & Storage pack must be growth tier');
  assert(PACK_DEFINITIONS.devops_k8s.monthlyPriceUsd === 299, 'Growth tier must be $299/mo');

  assert(PACK_DEFINITIONS.governance_enterprise.tier === 'enterprise', 'Governance pack must be enterprise tier');
  assert(PACK_DEFINITIONS.multicloud.tier === 'enterprise', 'Multi-Cloud pack must be enterprise tier');
  assert(PACK_DEFINITIONS.governance_enterprise.monthlyPriceUsd === 799, 'Enterprise tier must be $799/mo');
  console.log('    ✓ 5 modular feature packs and commercial selling tiers (Starter $99, Growth $299, Enterprise $799) verified');

  // 2. Validate Persona Lens Definitions & Scoped Route Routing
  assert(LENS_DEFINITIONS.executive.emoji === '👔', 'Executive emoji must be 👔');
  assert(LENS_DEFINITIONS.devops.emoji === '🛠️', 'DevOps emoji must be 🛠️');
  assert(LENS_DEFINITIONS.finops.emoji === '💰', 'FinOps emoji must be 💰');
  assert(LENS_DEFINITIONS.all.emoji === '🌐', 'All Access emoji must be 🌐');

  // Executive lens scoping
  assert(isRouteInLens('/', 'executive') === true, 'Overview must be in executive');
  assert(isRouteInLens('/forecast', 'executive') === true, 'Forecast must be in executive');
  assert(isRouteInLens('/unit-economics', 'executive') === true, 'Unit Economics must be in executive');
  assert(isRouteInLens('/quotas', 'executive') === true, 'Quotas must be in executive');
  assert(isRouteInLens('/reports', 'executive') === true, 'Reports must be in executive');
  assert(isRouteInLens('/kubernetes', 'executive') === false, 'K8s must NOT be in executive view');
  assert(isRouteInLens('/cicd', 'executive') === false, 'CI/CD must NOT be in executive view');
  assert(isRouteInLens('/database-tuner', 'executive') === false, 'Database tuner must NOT be in executive view');

  // DevOps lens scoping
  assert(isRouteInLens('/', 'devops') === true, 'Overview must be in devops');
  assert(isRouteInLens('/kubernetes', 'devops') === true, 'Kubernetes must be in devops view');
  assert(isRouteInLens('/k8s-autoscale', 'devops') === true, 'K8s autoscale must be in devops view');
  assert(isRouteInLens('/database-tuner', 'devops') === true, 'Database tuner must be in devops view');
  assert(isRouteInLens('/storage-lens', 'devops') === true, 'Storage lens must be in devops view');
  assert(isRouteInLens('/cleanup', 'devops') === true, 'Cleanup must be in devops view');
  assert(isRouteInLens('/iac', 'devops') === true, 'IaC must be in devops view');
  assert(isRouteInLens('/cost-categories', 'devops') === false, 'Cost categories must NOT be in devops view');
  assert(isRouteInLens('/organizations', 'devops') === false, 'AWS Organizations must NOT be in devops view');

  // FinOps lens scoping
  assert(isRouteInLens('/', 'finops') === true, 'Overview must be in finops');
  assert(isRouteInLens('/savings-plans', 'finops') === true, 'Savings plans must be in finops view');
  assert(isRouteInLens('/sp-autopilot', 'finops') === true, 'SP autopilot must be in finops view');
  assert(isRouteInLens('/tag-enforcer', 'finops') === true, 'Tag enforcer must be in finops view');
  assert(isRouteInLens('/cost-categories', 'finops') === true, 'Cost categories must be in finops view');
  assert(isRouteInLens('/organizations', 'finops') === true, 'Organizations must be in finops view');
  assert(isRouteInLens('/governance', 'finops') === true, 'Governance OPA must be in finops view');
  assert(isRouteInLens('/cicd', 'finops') === false, 'CI/CD must NOT be in finops view');

  // All access mode
  assert(isRouteInLens('/kubernetes', 'all') === true, 'K8s must be in all view');
  assert(isRouteInLens('/forecast', 'all') === true, 'Forecast must be in all view');
  assert(isRouteInLens('/database-tuner', 'all') === true, 'Database tuner must be in all view');
  console.log('    ✓ Persona lens route filters (Executive, DevOps, FinOps, All Access) verified');

  // 3. Validate Feature Pack Toggle Deactivation Logic
  const allPacks: FeaturePackId[] = ['core', 'devops_k8s', 'database_storage', 'governance_enterprise', 'multicloud'];

  // All packs active
  assert(isRouteInActivePacks('/kubernetes', allPacks) === true, 'K8s route visible when devops_k8s active');
  assert(isRouteInActivePacks('/database-tuner', allPacks) === true, 'Database tuner visible when database_storage active');
  assert(isRouteInActivePacks('/governance', allPacks) === true, 'Governance visible when governance_enterprise active');

  // Disable Kubernetes Pack
  const withoutK8s: FeaturePackId[] = ['core', 'database_storage', 'governance_enterprise', 'multicloud'];
  assert(isRouteInActivePacks('/kubernetes', withoutK8s) === false, 'K8s route must be hidden when pack disabled');
  assert(isRouteInActivePacks('/k8s-autoscale', withoutK8s) === false, 'K8s autoscale must be hidden when pack disabled');
  assert(isRouteInActivePacks('/k8s-headroom', withoutK8s) === false, 'K8s headroom must be hidden when pack disabled');
  assert(isRouteInActivePacks('/database-tuner', withoutK8s) === true, 'Database tuner remains visible');

  // Disable Database & Storage Pack
  const withoutDb: FeaturePackId[] = ['core', 'devops_k8s', 'governance_enterprise', 'multicloud'];
  assert(isRouteInActivePacks('/database-tuner', withoutDb) === false, 'Database tuner must be hidden when pack disabled');
  assert(isRouteInActivePacks('/storage-lens', withoutDb) === false, 'Storage lens must be hidden when pack disabled');
  assert(isRouteInActivePacks('/data-transfer', withoutDb) === false, 'Data transfer must be hidden when pack disabled');
  assert(isRouteInActivePacks('/kubernetes', withoutDb) === true, 'K8s remains visible');

  // Core routes are NEVER hidden even if all other packs are removed
  const coreOnly: FeaturePackId[] = ['core'];
  assert(isRouteInActivePacks('/', coreOnly) === true, 'Overview is always visible');
  assert(isRouteInActivePacks('/anomalies', coreOnly) === true, 'Anomalies always visible in core');
  assert(isRouteInActivePacks('/cleanup', coreOnly) === true, 'Waste cleanup always visible in core');
  assert(isRouteInActivePacks('/savings-plans', coreOnly) === true, 'Savings plans always visible in core');
  console.log('    ✓ Modular feature pack toggle exclusion & persistent core baseline verified');

  console.log('  ✅ Workspace Packaging & Persona Lenses: ALL 3 TEST SUITES PASSED!\n');
}
