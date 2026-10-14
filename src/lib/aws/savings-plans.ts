export interface SavingsPlanScenario {
  id: string;
  type: 'COMPUTE_SP' | 'EC2_INSTANCE_SP' | 'RDS_RI';
  name: string;
  termYears: 1 | 3;
  paymentOption: 'NO_UPFRONT' | 'PARTIAL_UPFRONT' | 'ALL_UPFRONT';
  discountPercent: number;
  recommendedHourlyCommitUsd: number;
  estimatedMonthlySavingsUsd: number;
  estimatedAnnualSavingsUsd: number;
  breakEvenMonths: number;
  riskLevel: 'Low (Flexible)' | 'Medium (Family Locked)' | 'High (Region Locked)';
  flexibilityDescription: string;
}

export interface CommitmentAnalysisResult {
  totalMonthlyComputeSpend: number;
  uncoveredComputeSpend: number;
  currentCoveragePercent: number;
  scenarios: SavingsPlanScenario[];
}

export const HOURS_PER_MONTH = 730;

/**
 * Analyzes total compute spend and computes optimal Savings Plans & Reserved Instances commitment scenarios.
 * Deducts pending right-sizing / Graviton savings and existing coverage before recommending commitments.
 */
export function calculateCommitmentScenarios(
  monthlyComputeSpend: number,
  existingPendingRightSizingSavingsMonthlyUsd: number = 0,
  currentCoveragePercent: number = 0
): CommitmentAnalysisResult {
  const clampedCoveragePct = Math.max(0, Math.min(100, currentCoveragePercent));
  const postRemediationMonthlySpend = Math.max(
    0,
    monthlyComputeSpend - Math.max(0, existingPendingRightSizingSavingsMonthlyUsd)
  );
  const uncoveredRatio = (100 - clampedCoveragePct) / 100;
  const uncoveredMonthlySpend = postRemediationMonthlySpend * uncoveredRatio;

  // Recommend covering 75% of uncovered post-remediation steady-state baseline to avoid over-commitment risk
  const baselineCoverableSpend = Math.max(uncoveredMonthlySpend * 0.75, 100);
  const baselineHourlySpend = baselineCoverableSpend / HOURS_PER_MONTH;

  const scenarios: SavingsPlanScenario[] = [
    {
      id: 'compute-sp-1yr-no-upfront',
      type: 'COMPUTE_SP',
      name: '1-Year Compute Savings Plan (No Upfront)',
      termYears: 1,
      paymentOption: 'NO_UPFRONT',
      discountPercent: 28,
      recommendedHourlyCommitUsd: Math.round(baselineHourlySpend * 0.72 * 100) / 100,
      estimatedMonthlySavingsUsd: Math.round(baselineCoverableSpend * 0.28 * 100) / 100,
      estimatedAnnualSavingsUsd: Math.round(baselineCoverableSpend * 0.28 * 12 * 100) / 100,
      breakEvenMonths: 1,
      riskLevel: 'Low (Flexible)',
      flexibilityDescription: 'Applies automatically across EC2, AWS Lambda, and AWS Fargate regardless of region, OS, or instance family.',
    },
    {
      id: 'compute-sp-3yr-partial-upfront',
      type: 'COMPUTE_SP',
      name: '3-Year Compute Savings Plan (Partial Upfront)',
      termYears: 3,
      paymentOption: 'PARTIAL_UPFRONT',
      discountPercent: 52,
      recommendedHourlyCommitUsd: Math.round(baselineHourlySpend * 0.48 * 100) / 100,
      estimatedMonthlySavingsUsd: Math.round(baselineCoverableSpend * 0.52 * 100) / 100,
      estimatedAnnualSavingsUsd: Math.round(baselineCoverableSpend * 0.52 * 12 * 100) / 100,
      breakEvenMonths: 6.8,
      riskLevel: 'Low (Flexible)',
      flexibilityDescription: 'Maximum flexibility across instance types and regions with deeper 3-year commitment discount.',
    },
    {
      id: 'ec2-instance-sp-1yr',
      type: 'EC2_INSTANCE_SP',
      name: '1-Year EC2 Instance Savings Plan (No Upfront)',
      termYears: 1,
      paymentOption: 'NO_UPFRONT',
      discountPercent: 40,
      recommendedHourlyCommitUsd: Math.round(baselineHourlySpend * 0.60 * 100) / 100,
      estimatedMonthlySavingsUsd: Math.round(baselineCoverableSpend * 0.40 * 100) / 100,
      estimatedAnnualSavingsUsd: Math.round(baselineCoverableSpend * 0.40 * 12 * 100) / 100,
      breakEvenMonths: 1,
      riskLevel: 'Medium (Family Locked)',
      flexibilityDescription: 'Locked to an instance family within your primary region (e.g. t3, c6g), but allows changing size and OS.',
    },
    {
      id: 'rds-ri-1yr-partial',
      type: 'RDS_RI',
      name: '1-Year RDS Reserved Instance (Partial Upfront)',
      termYears: 1,
      paymentOption: 'PARTIAL_UPFRONT',
      discountPercent: 35,
      recommendedHourlyCommitUsd: Math.round(baselineHourlySpend * 0.25 * 0.65 * 100) / 100,
      estimatedMonthlySavingsUsd: Math.round(baselineCoverableSpend * 0.25 * 0.35 * 100) / 100,
      estimatedAnnualSavingsUsd: Math.round(baselineCoverableSpend * 0.25 * 0.35 * 12 * 100) / 100,
      breakEvenMonths: 4.2,
      riskLevel: 'Medium (Family Locked)',
      flexibilityDescription: 'Applies to your steady-state PostgreSQL / MySQL databases for predictable 24/7 relational workloads.',
    },
  ];

  return {
    totalMonthlyComputeSpend: Math.round(monthlyComputeSpend * 100) / 100,
    uncoveredComputeSpend: Math.round(Math.max(0, uncoveredMonthlySpend - baselineCoverableSpend) * 100) / 100,
    currentCoveragePercent: clampedCoveragePct,
    scenarios,
  };
}

/**
 * Analyzes tenant Savings Plans eligibility after deducting pending right-sizing savings.
 */
export async function analyzeSavingsPlans(
  _tenantId: string,
  _creds?: unknown,
  daysBack: number = 30,
  existingPendingRightSizingSavingsMonthlyUsd: number = 0,
  currentCoveragePercent: number = 0,
  monthlyComputeSpendUsd: number = 2500
): Promise<CommitmentAnalysisResult> {
  const normalizedMonthlySpend = monthlyComputeSpendUsd * (30 / Math.max(1, daysBack));
  const computeEligibleHourly = Math.max(
    0,
    normalizedMonthlySpend / HOURS_PER_MONTH - existingPendingRightSizingSavingsMonthlyUsd / HOURS_PER_MONTH
  );
  return calculateCommitmentScenarios(
    computeEligibleHourly * HOURS_PER_MONTH,
    0,
    currentCoveragePercent
  );
}
