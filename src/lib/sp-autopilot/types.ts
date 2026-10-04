export type CommitmentStrategyType = 'conservative' | 'balanced' | 'aggressive';

export type CommitmentTerm =
  | '1yr_no_upfront'
  | '1yr_partial_upfront'
  | '3yr_partial_upfront'
  | '3yr_all_upfront';

export interface HourlyComputePoint {
  hour: number;
  label: string;
  onDemandCostUsd: number;
  committedCoverageUsd: number;
  uncoveredOnDemandUsd: number;
  wasteUsd: number;
  utilizationPercent: number;
}

export interface PurchaseTranche {
  trancheId: string;
  quarter: string;
  targetEffectiveDate: string;
  commitmentHourlyUsd: number;
  planType: string;
  termYears: 1 | 3;
  paymentOption: string;
  upfrontCostUsd: number;
  monthlyRecurringUsd: number;
  estimatedMonthlySavingsUsd: number;
  expirationDate: string;
}

export interface DownsideScenario {
  trafficDropPercent: number;
  label: string;
  simulatedComputeMonthlyUsd: number;
  netMonthlySavingsUsd: number;
  monthlyWasteUsd: number;
  effectiveSavingsRatePercent: number;
  verdict: 'optimal' | 'profitable' | 'marginal' | 'loss';
}

export interface StrategySummary {
  strategy: CommitmentStrategyType;
  name: string;
  description: string;
  riskProfile: string;
  percentileFloor: string;
  recommendedHourlyCommitUsd: number;
  targetCoveragePercent: number;
  monthlyOnDemandEquivalentUsd: number;
  monthlyCommitmentCostUsd: number;
  netMonthlySavingsUsd: number;
  annualSavingsUsd: number;
  discountPercent: number;
  breakEvenMonths: number;
}

export interface SpSimulationResult {
  tenantId: string;
  simulatedAt: string;
  awsAccountId?: string;
  awsAccountName?: string;
  baselineHourlyMeanUsd: number;
  baselineHourlyP10Usd: number;
  baselineHourlyP25Usd: number;
  baselineHourlyMedianUsd: number;
  baselineHourlyPeakUsd: number;
  selectedStrategy: CommitmentStrategyType;
  selectedTerm: CommitmentTerm;
  activeStrategy: StrategySummary;
  strategies: Record<CommitmentStrategyType, StrategySummary>;
  hourlyProfile: HourlyComputePoint[];
  downsideMatrix: DownsideScenario[];
  purchaseLadder: PurchaseTranche[];
  awsCliCommand: string;
  terraformSnippet: string;
}
