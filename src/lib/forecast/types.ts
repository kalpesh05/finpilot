export type ForecastPercentile = 'p10' | 'p50' | 'p80' | 'p95';

export interface DailyProjectionPoint {
  dayIndex: number; // 1..90
  dateStr: string; // YYYY-MM-DD
  p10Amount: number; // Conservative
  p50Amount: number; // Most likely / Median
  p80Amount: number; // High risk
  p95Amount: number; // Tail risk
  budgetThreshold: number; // e.g. 30000
  isOverrunP80: boolean;
  isOverrunP95: boolean;
}

export interface BudgetOverrunAlert {
  status: 'healthy' | 'warning' | 'critical';
  targetBudgetUsd: number;
  projectedMonthEndP50: number;
  projectedMonthEndP80: number;
  projectedMonthEndP95: number;
  projectedBreachDayP80?: number;
  projectedBreachDateP80?: string;
  projectedOverrunAmountP80: number;
  probabilityOfBreachPercent: number;
  primaryRiskDrivers: string[];
  recommendedMitigations: string[];
}

export interface SimulationScenario {
  growthRatePercent: number; // e.g. -20 to +50
  applyWasteReduction: boolean; // -$738.40/mo
  applySavingsPlans: boolean; // -20% on compute
  newWorkloadMonthlyCostUsd: number; // e.g. $0 to $5000
}

export interface ForecastEngineOptions {
  baselineMonthlySpend?: number;
  targetMonthlyBudget?: number;
  isRealTelemetry?: boolean;
  telemetrySource?: string;
}

export interface ForecastSummary {
  baselineMonthlySpendUsd: number;
  baselineDailyBurnUsd: number;
  targetBudgetUsd: number;
  monthProgressPercent: number;
  simulatedMonthEndP10: number;
  simulatedMonthEndP50: number;
  simulatedMonthEndP80: number;
  simulatedMonthEndP95: number;
  quarterEndProjectionP50: number;
  quarterEndProjectionP80: number;
  overrunAlert: BudgetOverrunAlert;
  scenario: SimulationScenario;
  projectionSeries: DailyProjectionPoint[];
  terraformBudgetsSnippet: string;
  cliBudgetsCommand: string;
  isRealTelemetry?: boolean;
  telemetrySource?: string;
  actualDetectedSpendUsd?: number;
  userDefinedBudgetUsd?: number;
}
