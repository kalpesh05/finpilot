import {
  getProviderArbitrageOpportunities,
  getArbitrageScanSummary,
} from '../src/lib/arbitrage/arbitrage-engine';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runProviderArbitrageTests() {
  console.log('  🧪 Running Smart Provider Arbitrage & Surgical Offloading Tests...');

  // 1. Validate Opportunities Catalog
  const opps = getProviderArbitrageOpportunities();
  assert(opps.length >= 4, 'Must have at least 4 provider arbitrage opportunities');

  const providers = new Set(opps.map((o) => o.recommendedProvider));
  assert(providers.has('Cloudflare R2'), 'Must include Cloudflare R2 for S3 egress');
  assert(providers.has('Hetzner Cloud'), 'Must include Hetzner Cloud for non-prod compute');
  assert(providers.has('Grafana Cloud'), 'Must include Grafana Cloud for log ingestion');
  assert(providers.has('RunPod'), 'Must include RunPod for GPU model inference');

  for (const opp of opps) {
    assert(opp.monthlySavingsUsd > 100, `Opportunity ${opp.id} must save over $100/mo`);
    assert(opp.savingsPercent >= 50, `Opportunity ${opp.id} must deliver at least 50% savings`);
    assert(!!opp.cliMigrationSnippet, `Opportunity ${opp.id} must include CLI migration snippet`);
    assert(!!opp.terraformSnippet, `Opportunity ${opp.id} must include Terraform snippet`);
    assert(opp.runbookSteps.length >= 3, `Opportunity ${opp.id} must include at least 3 runbook steps`);
  }
  console.log('    ✓ 4 Core surgical offload providers & runbooks validated');

  // 2. Validate Financial Rollup Mathematics
  const tenant = await getOrCreateDefaultTenant();
  const summary = getArbitrageScanSummary(tenant.id);

  assert(summary.totalMonthlySavingsUsd > 1500, 'Total monthly arbitrage savings must exceed $1500');
  assert(
    Math.abs(summary.totalAnnualSavingsUsd - summary.totalMonthlySavingsUsd * 12) < 2.0,
    'Annual savings must equal monthly * 12'
  );
  assert(summary.easyDropInSavingsUsd > 1000, 'Easy drop-in savings must exceed $1000');
  assert(summary.averageSavingsPercent > 60, 'Average savings percent must be > 60%');
  console.log('    ✓ Provider arbitrage financial rollup & annual projections validated');
}
