import assert from 'assert';
import { calculateCommitmentScenarios } from '../src/lib/aws/savings-plans';

export async function runSavingsPlansTests() {
  console.log('  🧪 Running Savings Plans Simulator Tests...');

  const monthlyComputeSpend = 5000;
  const analysis = calculateCommitmentScenarios(monthlyComputeSpend);

  assert(analysis !== null, 'Analysis must not be null');
  assert.strictEqual(analysis.totalMonthlyComputeSpend, 5000);
  assert.strictEqual(analysis.scenarios.length, 4, 'Must simulate 4 scenarios across Compute, EC2, and RDS');

  // Test Plan 1: 1-Year Compute Savings Plan
  const computePlan1Yr = analysis.scenarios.find((p) => p.id === 'compute-sp-1yr-no-upfront');
  assert(computePlan1Yr, '1-Year Compute Savings Plan must exist');
  assert.strictEqual(computePlan1Yr.termYears, 1);
  assert.strictEqual(computePlan1Yr.discountPercent, 28);
  assert(computePlan1Yr.recommendedHourlyCommitUsd > 0, 'Hourly commitment must be > 0');
  assert(computePlan1Yr.estimatedMonthlySavingsUsd > 0, 'Estimated monthly savings must be > 0');
  assert.strictEqual(computePlan1Yr.estimatedAnnualSavingsUsd, computePlan1Yr.estimatedMonthlySavingsUsd * 12);
  assert(computePlan1Yr.breakEvenMonths <= 12, 'Break-even must be <= 12 months');

  // Test Plan 2: 3-Year Compute Savings Plan
  const computePlan3Yr = analysis.scenarios.find((p) => p.id === 'compute-sp-3yr-partial-upfront');
  assert(computePlan3Yr, '3-Year Compute Savings Plan must exist');
  assert.strictEqual(computePlan3Yr.termYears, 3);
  assert.strictEqual(computePlan3Yr.discountPercent, 52);
  assert(computePlan3Yr.estimatedMonthlySavingsUsd > computePlan1Yr.estimatedMonthlySavingsUsd, '3-year plan must deliver higher savings than 1-year');

  // Test Plan 3: RDS Reserved Instance
  const rdsPlan = analysis.scenarios.find((p) => p.type === 'RDS_RI');
  assert(rdsPlan, 'RDS RI plan must exist');
  assert.strictEqual(rdsPlan.discountPercent, 35);

  console.log('  ✅ Savings Plans Simulator Tests Passed!');
}
