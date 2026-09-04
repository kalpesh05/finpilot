import {
  getCostCategoriesSummary,
  calculateSplitAllocations,
  generateCostCategoryTerraform,
  generateCostCategoryCli,
  exportLedgerToCsv,
  SHARED_COST_POOL,
  BASE_BUSINESS_UNITS,
} from '../src/lib/cost-categories/cost-categories-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runCostCategoriesTests() {
  console.log('  🧪 Running AWS Cost Categories & Proportional Chargeback Tests...');

  // 1. Validate Base Cost Figures & Ledger Balance
  const summary = getCostCategoriesSummary('proportional_spend');
  assert(summary.totalSpendUsd === 28450.0, `Expected $28,450.00 total spend, got ${summary.totalSpendUsd}`);
  assert(summary.totalDirectSpendUsd === 21200.0, `Expected $21,200.00 direct spend, got ${summary.totalDirectSpendUsd}`);
  assert(summary.totalSharedSpendUsd === 7250.0, `Expected $7,250.00 shared overhead, got ${summary.totalSharedSpendUsd}`);
  assert(
    summary.totalDirectSpendUsd + summary.totalSharedSpendUsd === summary.totalSpendUsd,
    'Direct spend plus shared overhead must strictly balance total cloud spend'
  );
  assert(summary.sharedOverheadPercentage === 25.5, `Expected 25.5% shared overhead, got ${summary.sharedOverheadPercentage}`);
  console.log('    ✓ Base organizational spend, shared platform pool, and balance equations verified');

  // 2. Validate Shared Cost Pool Items
  assert(SHARED_COST_POOL.length === 4, 'Must have 4 shared infrastructure components');
  const eksItem = SHARED_COST_POOL.find((i) => i.id === 'shared-eks-platform');
  assert(!!eksItem && eksItem.monthlyCostUsd === 3850.0, 'EKS platform core must be $3,850.00/mo');
  const supportItem = SHARED_COST_POOL.find((i) => i.id === 'shared-enterprise-support');
  assert(!!supportItem && supportItem.monthlyCostUsd === 1422.5, 'AWS Enterprise Support must be $1,422.50/mo');
  console.log('    ✓ Shared cost pool items (Central EKS, Enterprise Support, TGW, Security Hub) verified');

  // 3. Validate Split Method A: Spend-Proportional Split
  const propAlloc = calculateSplitAllocations('proportional_spend');
  const propPayments = propAlloc.find((a) => a.categoryValue === 'Payments & Financial Services');
  const propLogistics = propAlloc.find((a) => a.categoryValue === 'Logistics & Global Fulfillment');
  const propGrowth = propAlloc.find((a) => a.categoryValue === 'Growth, Marketing & Analytics');
  const propUnallocated = propAlloc.find((a) => a.categoryValue === 'Unallocated / Dark Spend');

  assert(!!propPayments && propPayments.allocatedSharedSpendUsd === 3625.0, 'Payments proportional split must be $3,625.00');
  assert(propPayments!.fullyLoadedSpendUsd === 14225.0, 'Payments fully loaded must be $14,225.00');
  assert(!!propLogistics && propLogistics.allocatedSharedSpendUsd === 2175.0, 'Logistics proportional split must be $2,175.00');
  assert(!!propGrowth && propGrowth.allocatedSharedSpendUsd === 1087.5, 'Growth proportional split must be $1,087.50');
  assert(!!propUnallocated && propUnallocated.allocatedSharedSpendUsd === 362.5, 'Unallocated proportional split must be $362.50');

  const propSum = propAlloc.reduce((sum, a) => sum + a.fullyLoadedSpendUsd, 0);
  assert(Math.abs(propSum - 28450.0) < 0.01, `Proportional allocations sum must equal $28,450.00, got ${propSum}`);
  console.log('    ✓ Spend-proportional chargeback math and departmental balance verified');

  // 4. Validate Split Method B: Fixed 50/30/20 Split
  const fixedAlloc = calculateSplitAllocations('fixed_percentage');
  const fixedPayments = fixedAlloc.find((a) => a.categoryValue === 'Payments & Financial Services');
  const fixedLogistics = fixedAlloc.find((a) => a.categoryValue === 'Logistics & Global Fulfillment');
  const fixedGrowth = fixedAlloc.find((a) => a.categoryValue === 'Growth, Marketing & Analytics');
  const fixedUnallocated = fixedAlloc.find((a) => a.categoryValue === 'Unallocated / Dark Spend');

  assert(!!fixedPayments && fixedPayments.allocatedSharedSpendUsd === 3625.0, 'Payments fixed 50% must be $3,625.00');
  assert(!!fixedLogistics && fixedLogistics.allocatedSharedSpendUsd === 2175.0, 'Logistics fixed 30% must be $2,175.00');
  assert(!!fixedGrowth && fixedGrowth.allocatedSharedSpendUsd === 1450.0, 'Growth fixed 20% must be $1,450.00');
  assert(!!fixedUnallocated && fixedUnallocated.allocatedSharedSpendUsd === 0.0, 'Unallocated must receive $0 shared in fixed model');

  const fixedSum = fixedAlloc.reduce((sum, a) => sum + a.fullyLoadedSpendUsd, 0);
  assert(Math.abs(fixedSum - 28450.0) < 0.01, `Fixed allocations sum must equal $28,450.00, got ${fixedSum}`);
  console.log('    ✓ Fixed percentage executive split (50/30/20) math verified');

  // 5. Validate Split Method C: Even Split Across Active Units
  const evenAlloc = calculateSplitAllocations('even_split');
  const evenPayments = evenAlloc.find((a) => a.categoryValue === 'Payments & Financial Services');
  const evenLogistics = evenAlloc.find((a) => a.categoryValue === 'Logistics & Global Fulfillment');
  const evenGrowth = evenAlloc.find((a) => a.categoryValue === 'Growth, Marketing & Analytics');

  assert(!!evenPayments && evenPayments.allocatedSharedSpendUsd === 2416.67, 'Payments equal share must be $2,416.67');
  assert(!!evenLogistics && evenLogistics.allocatedSharedSpendUsd === 2416.67, 'Logistics equal share must be $2,416.67');
  assert(!!evenGrowth && evenGrowth.allocatedSharedSpendUsd === 2416.66, 'Growth equal share must be $2,416.66');

  const evenSum = evenAlloc.reduce((sum, a) => sum + a.fullyLoadedSpendUsd, 0);
  assert(Math.abs(evenSum - 28450.0) < 0.01, `Even allocations sum must equal $28,450.00, got ${evenSum}`);
  console.log('    ✓ Even division split math across active business units verified');

  // 6. Validate Rules Hierarchy & Priority Precedence
  const rules = summary.activeDefinition.rules;
  assert(rules.length === 3, 'Must have 3 primary mapping rules');
  assert(rules[0].priority === 1 && rules[0].targetValue === 'Payments & Financial Services', 'Rule 1 must target Payments');
  assert(rules[1].priority === 2 && rules[1].targetValue === 'Logistics & Global Fulfillment', 'Rule 2 must target Logistics');
  assert(rules[2].priority === 3 && rules[2].targetValue === 'Growth, Marketing & Analytics', 'Rule 3 must target Growth');
  assert(summary.activeDefinition.defaultValue === 'Unallocated / Dark Spend', 'Default must be Unallocated');
  console.log('    ✓ Rule hierarchy, priorities, and default fallback bucket verified');

  // 7. Validate ERP General Ledger & CSV Export
  const entries = summary.erpLedgerEntries;
  assert(entries.length === 4, 'Must have 4 ERP ledger journal entries');
  assert(entries[0].costCenterCode === 'CC-1010', 'Payments cost center must be CC-1010');
  assert(entries[0].glAccount === '6010-CLOUD-PAYMENTS', 'Payments GL account must match');

  const csv = exportLedgerToCsv(entries);
  assert(csv.includes('TransactionID,AccountingDate,CostCenterCode'), 'CSV must contain standard accounting header');
  assert(csv.includes('CC-1010'), 'CSV must contain CC-1010');
  assert(csv.includes('CC-2020'), 'CSV must contain CC-2020');
  assert(csv.includes('CC-3030'), 'CSV must contain CC-3030');
  assert(csv.includes('CC-9999'), 'CSV must contain CC-9999');
  console.log('    ✓ ERP General Ledger journal entries and CSV export format verified');

  // 8. Validate Terraform & CLI Generation
  const tf = generateCostCategoryTerraform(summary.activeDefinition);
  assert(tf.includes('resource "aws_ce_cost_category" "business_units"'), 'Terraform must define aws_ce_cost_category');
  assert(tf.includes('split_charge_rule'), 'Terraform must include split_charge_rule block');

  const cli = generateCostCategoryCli(summary.activeDefinition);
  assert(cli.includes('aws ce create-cost-category-definition'), 'CLI command must invoke create-cost-category-definition');
  console.log('    ✓ Terraform IaC and AWS CLI definition blueprints verified');

  console.log('  ✅ AWS Cost Categories & Proportional Chargeback tests passed successfully!\n');
}
