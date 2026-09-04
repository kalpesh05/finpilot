import { simulateSavingsPlans } from '../src/lib/sp-autopilot/commitment-engine';
import { CommitmentStrategyType, CommitmentTerm } from '../src/lib/sp-autopilot/types';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runSpAutopilotTests() {
  console.log('  🧪 Running Savings Plans & RI Auto-Purchaser Simulator Tests...');

  // 1. Validate Statistical Hourly Percentiles & Baselines
  const sim = simulateSavingsPlans('balanced', '1yr_partial_upfront');
  assert(sim.baselineHourlyMeanUsd > 2.0, 'Mean hourly compute should be > $2.00/hr');
  assert(sim.baselineHourlyP10Usd > 1.0, 'P10 floor should be > $1.00/hr');
  assert(sim.baselineHourlyP10Usd <= sim.baselineHourlyP25Usd, 'P10 must be <= P25');
  assert(sim.baselineHourlyP25Usd <= sim.baselineHourlyMedianUsd, 'P25 must be <= Median');
  assert(sim.baselineHourlyMedianUsd <= sim.baselineHourlyPeakUsd, 'Median must be <= Peak');
  assert(sim.hourlyProfile.length === 24, '24-hour profile must contain exactly 24 data points');

  for (const pt of sim.hourlyProfile) {
    assert(pt.onDemandCostUsd > 0, `Spend must be > 0 at hour ${pt.hour}`);
    assert(pt.committedCoverageUsd <= pt.onDemandCostUsd, `Coverage cannot exceed spend at hour ${pt.hour}`);
    assert(pt.utilizationPercent >= 0 && pt.utilizationPercent <= 100, `Utilization must be 0-100% at hour ${pt.hour}`);
  }
  console.log('    ✓ Hourly compute distribution, P10/P25/Median percentiles validated');

  // 2. Validate Multi-Strategy Commitment Mathematics
  const conservative = sim.strategies.conservative;
  const balanced = sim.strategies.balanced;
  const aggressive = sim.strategies.aggressive;

  assert(
    conservative.recommendedHourlyCommitUsd < balanced.recommendedHourlyCommitUsd,
    'Conservative commit must be less than Balanced'
  );
  assert(
    balanced.recommendedHourlyCommitUsd < aggressive.recommendedHourlyCommitUsd,
    'Balanced commit must be less than Aggressive'
  );
  assert(conservative.netMonthlySavingsUsd > 0, 'Conservative net monthly savings must be > 0');
  assert(balanced.netMonthlySavingsUsd > 0, 'Balanced net monthly savings must be > 0');
  assert(aggressive.netMonthlySavingsUsd > 0, 'Aggressive net monthly savings must be > 0');
  assert(
    Math.abs(balanced.annualSavingsUsd - balanced.netMonthlySavingsUsd * 12) < 0.05,
    'Annual savings must equal 12x monthly'
  );
  assert(balanced.targetCoveragePercent >= 50 && balanced.targetCoveragePercent <= 90, 'Balanced coverage must be 50-90%');
  console.log('    ✓ Conservative, Balanced, and Aggressive commitment math validated');

  // 3. Validate Term Discounts & Break-Even Timelines
  const terms: CommitmentTerm[] = [
    '1yr_no_upfront',
    '1yr_partial_upfront',
    '3yr_partial_upfront',
    '3yr_all_upfront',
  ];

  for (const t of terms) {
    const termSim = simulateSavingsPlans('balanced', t);
    assert(termSim.activeStrategy.discountPercent >= 28, `Discount for ${t} must be >= 28%`);
    assert(termSim.activeStrategy.breakEvenMonths >= 1.0, `Break-even for ${t} must be >= 1.0 months`);
    assert(termSim.activeStrategy.annualSavingsUsd > 3000, `Annual savings for ${t} must exceed $3,000`);
  }
  console.log('    ✓ 1-Year and 3-Year discount tiers & break-even timelines validated');

  // 4. Validate Downside Sensitivity Stress-Test Matrix
  assert(sim.downsideMatrix.length === 4, 'Downside matrix must have 4 scenarios (0%, 15%, 30%, 50%)');
  const baseScenario = sim.downsideMatrix.find((s) => s.trafficDropPercent === 0);
  const severeScenario = sim.downsideMatrix.find((s) => s.trafficDropPercent === 50);

  assert(!!baseScenario, 'Base 0% scenario must exist');
  assert(baseScenario!.verdict === 'optimal', 'Base scenario verdict must be optimal');
  assert(baseScenario!.netMonthlySavingsUsd > baseScenario!.monthlyWasteUsd, 'Net monthly savings must exceed any minor off-peak waste');

  const conservativeSim = simulateSavingsPlans('conservative', '1yr_partial_upfront');
  const conservativeBase = conservativeSim.downsideMatrix.find((s) => s.trafficDropPercent === 0);
  assert(conservativeBase!.monthlyWasteUsd < 10.0, 'Conservative P10 base must have minimal waste (< $10/mo)');
  assert(conservativeBase!.netMonthlySavingsUsd > conservativeBase!.monthlyWasteUsd * 20, 'Savings must massively outweigh minimal off-peak waste');

  assert(!!severeScenario, 'Severe 50% scenario must exist');
  assert(severeScenario!.simulatedComputeMonthlyUsd < baseScenario!.simulatedComputeMonthlyUsd, 'Simulated spend must decrease in downturn');
  console.log('    ✓ Downside waste sensitivity & downturn stress-test matrix verified');

  // 5. Validate Staggered Quarterly Ladder & IaC / CLI Payloads
  assert(sim.purchaseLadder.length === 4, 'Purchase ladder must have 4 quarterly tranches');
  const sumTranches = sim.purchaseLadder.reduce((acc, t) => acc + t.commitmentHourlyUsd, 0);
  assert(
    Math.abs(sumTranches - sim.activeStrategy.recommendedHourlyCommitUsd) < 0.1,
    'Tranches must sum to total hourly commitment'
  );

  for (const tranche of sim.purchaseLadder) {
    assert(tranche.commitmentHourlyUsd > 0, `Tranche ${tranche.trancheId} commit must be > 0`);
    assert(!!tranche.expirationDate, `Tranche ${tranche.trancheId} must have expiration date`);
  }

  assert(sim.awsCliCommand.includes('aws savingsplans create-savings-plan'), 'AWS CLI command must be valid');
  assert(sim.terraformSnippet.includes('resource "aws_savingsplans_plan"'), 'Terraform snippet must be valid');
  console.log('    ✓ Anti-cliff quarterly laddered schedule & Terraform/CLI generation validated');

  console.log('  ✅ Savings Plans & RI Auto-Purchaser Simulator tests passed successfully!\n');
}
