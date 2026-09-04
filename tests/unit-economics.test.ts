import { getUnitEconomicsSummary } from '../src/lib/unit-economics/cogs-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runUnitEconomicsTests() {
  console.log('  🧪 Running FinOps Unit Economics & SaaS COGS Tests...');

  // 1. Validate SaaS Gross Margin & High-Level Baseline
  const summary = getUnitEconomicsSummary('test-tenant');
  assert(summary.totalMonthlySpendUsd > 1000, 'Cloud COGS must exceed $1,000');
  assert(summary.grossMargin.monthlyRecurringRevenueUsd > summary.totalMonthlySpendUsd, 'MRR must exceed cloud spend');

  const expectedProfit =
    summary.grossMargin.monthlyRecurringRevenueUsd - summary.totalMonthlySpendUsd;
  assert(
    Math.abs(summary.grossMargin.grossProfitUsd - expectedProfit) < 0.05,
    'Gross profit must equal MRR minus cloud spend'
  );

  const calculatedMargin = (expectedProfit / summary.grossMargin.monthlyRecurringRevenueUsd) * 100;
  assert(
    Math.abs(summary.grossMargin.grossMarginPercent - calculatedMargin) < 0.2,
    'Gross margin percentage calculation must match formula'
  );
  assert(summary.grossMargin.marginStatus === 'elite', 'SaaS margin > 85% must be classified as elite');
  console.log('    ✓ SaaS Gross Margin & MRR baseline formulas verified');

  // 2. Validate Business Unit Cost Metrics
  assert(summary.unitMetrics.length === 4, 'Must include 4 core unit cost metrics');

  const costPerTenant = summary.unitMetrics.find((m) => m.key === 'cost_per_tenant');
  const costPerApi = summary.unitMetrics.find((m) => m.key === 'cost_per_million_apis');
  const costPerTx = summary.unitMetrics.find((m) => m.key === 'cost_per_transaction');
  const costPerGb = summary.unitMetrics.find((m) => m.key === 'cost_per_gb_data');

  assert(!!costPerTenant, 'Cost per tenant metric must exist');
  assert(costPerTenant!.unitCostUsd > 1.0 && costPerTenant!.unitCostUsd < 2.5, 'Cost per tenant must be ~$1.73');

  assert(!!costPerApi, 'Cost per 1M APIs metric must exist');
  assert(costPerApi!.unitCostUsd > 30.0 && costPerApi!.unitCostUsd < 60.0, 'Cost per 1M APIs must be ~$44.68');

  assert(!!costPerTx, 'Cost per transaction metric must exist');
  assert(costPerTx!.unitCostUsd > 0 && costPerTx!.unitCostUsd < 0.02, 'Cost per transaction must be ~$0.0068');

  assert(!!costPerGb, 'Cost per GB metric must exist');
  assert(costPerGb!.unitCostUsd > 0 && costPerGb!.unitCostUsd < 0.1, 'Cost per GB must be ~$0.045');
  console.log('    ✓ Unit metrics (tenant, API, transaction, GB) math validated');

  // 3. Validate Feature-Level Product COGS
  assert(summary.featureCogs.length === 4, 'Must have 4 product feature buckets');
  const sumFeatureSpend = summary.featureCogs.reduce((acc, f) => acc + f.monthlyCostUsd, 0);
  assert(
    Math.abs(sumFeatureSpend - summary.totalMonthlySpendUsd) < 0.05,
    'Feature spend must sum to total monthly cloud spend'
  );

  const sumFeaturePct = summary.featureCogs.reduce((acc, f) => acc + f.percentOfTotalSpend, 0);
  assert(Math.abs(sumFeaturePct - 100) < 1.0, 'Feature spend percentages must sum to ~100%');

  for (const f of summary.featureCogs) {
    assert(f.awsServices.length > 0, `AWS services must be mapped for ${f.featureId}`);
    assert(!!f.costDriver, `Cost driver must be specified for ${f.featureId}`);
    assert(!!f.unitMetricValue, `Unit metric value must be specified for ${f.featureId}`);
  }
  console.log('    ✓ Feature-level product COGS allocation validated');

  // 4. Validate Customer Profitability Audits & Unprofitable Subsidies
  assert(summary.tenantAudits.length >= 8, 'Expected at least 8 tenant audits');

  const unprofitableTenant = summary.tenantAudits.find((t) => t.marginHealth === 'critical');
  assert(!!unprofitableTenant, 'Must detect at least one unprofitable subsidized tenant');
  assert(unprofitableTenant!.netGrossProfitUsd < 0, 'Critical tenant net gross profit must be negative');
  assert(unprofitableTenant!.grossMarginPercent < 0, 'Critical tenant gross margin must be negative');
  assert(
    unprofitableTenant!.suggestedRemediation.includes('UNPROFITABLE'),
    'Remediation must highlight unprofitability'
  );

  // Test filtering
  const criticalOnly = getUnitEconomicsSummary('test-tenant', 'critical');
  assert(criticalOnly.tenantAudits.every((t) => t.marginHealth === 'critical'), 'Filter critical must only return critical tenants');

  const healthyOnly = getUnitEconomicsSummary('test-tenant', 'healthy');
  assert(healthyOnly.tenantAudits.every((t) => t.marginHealth === 'healthy'), 'Filter healthy must only return healthy tenants');
  console.log('    ✓ Customer profitability, negative margin detection, and health filters verified');

  console.log('  ✅ FinOps Unit Economics & SaaS COGS tests passed successfully!\n');
}
