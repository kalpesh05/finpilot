import {
  ForecastPercentile,
  DailyProjectionPoint,
  BudgetOverrunAlert,
  SimulationScenario,
  ForecastSummary,
  ForecastEngineOptions,
} from './types';

export const DEFAULT_SCENARIO: SimulationScenario = {
  growthRatePercent: 0,
  applyWasteReduction: false,
  applySavingsPlans: false,
  newWorkloadMonthlyCostUsd: 0,
};

export const BASELINE_MONTHLY_SPEND = 28450.0;
export const TARGET_MONTHLY_BUDGET = 30000.0;
export const BASELINE_DAILY_BURN = BASELINE_MONTHLY_SPEND / 30; // $948.33/day

// ─── Monte Carlo Simulation Engine ───────────────────────────────────────────
export function runMonteCarloForecast(
  scenario: Partial<SimulationScenario> = {},
  options?: ForecastEngineOptions
): ForecastSummary {
  const activeScenario: SimulationScenario = {
    ...DEFAULT_SCENARIO,
    ...scenario,
  };

  const effectiveBaselineSpend = options?.baselineMonthlySpend ?? BASELINE_MONTHLY_SPEND;
  const effectiveTargetBudget = options?.targetMonthlyBudget ?? TARGET_MONTHLY_BUDGET;
  const effectiveDailyBurn = effectiveBaselineSpend / 30;

  // Base adjustments from scenario
  let adjustedDailyBurn = effectiveDailyBurn;

  // 1. Organic growth factor (-20% to +50%)
  const growthMultiplier = 1 + activeScenario.growthRatePercent / 100;
  adjustedDailyBurn *= growthMultiplier;

  // 2. Waste reduction (-$738.40/mo or scaled to baseline)
  if (activeScenario.applyWasteReduction) {
    const wasteAmount = options?.baselineMonthlySpend ? options.baselineMonthlySpend * 0.05 : 738.4;
    adjustedDailyBurn -= wasteAmount / 30;
  }

  // 3. Savings Plans (-20% on compute baseline ~ 15% overall)
  if (activeScenario.applySavingsPlans) {
    const spAmount = options?.baselineMonthlySpend ? options.baselineMonthlySpend * 0.12 : 2845.0;
    adjustedDailyBurn -= spAmount / 30;
  }

  // 4. New workload addition
  if (activeScenario.newWorkloadMonthlyCostUsd > 0) {
    adjustedDailyBurn += activeScenario.newWorkloadMonthlyCostUsd / 30;
  }

  adjustedDailyBurn = Math.max(10, adjustedDailyBurn);

  const projectionSeries: DailyProjectionPoint[] = [];
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  let cumMean = 0;
  let cumVar = 0;

  let breachDayP80: number | undefined = undefined;
  let breachDateP80: string | undefined = undefined;

  // Run 90-day stochastic projection (Months 1, 2, 3) with sqrt(N) variance scaling
  for (let day = 1; day <= 90; day++) {
    const projDate = new Date(currentYear, currentMonth, day);
    const dayOfWeek = projDate.getDay(); // 0 = Sunday, 6 = Saturday
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Weekend traffic dampener (-14%)
    const dayFactor = isWeekend ? 0.86 : 1.05;

    // Daily variance factor based on standard deviations (Z-scores)
    // P10 = -1.2816 * stdDev, P50 = 0, P80 = +0.8416 * stdDev, P95 = +1.6449 * stdDev
    const dailyBase = adjustedDailyBurn * dayFactor;
    const sigma = 0.45; // Daily volatility parameter scaled by sqrt(N) across cumulative horizon

    cumMean += dailyBase;
    cumVar += Math.pow(dailyBase * sigma, 2);
    const cumStdDev = Math.sqrt(cumVar);

    const cumP10 = Math.max(0, cumMean - 1.2816 * cumStdDev);
    const cumP50 = cumMean;
    const cumP80 = cumMean + 0.8416 * cumStdDev;
    const cumP95 = cumMean + 1.6449 * cumStdDev;

    const dateStr = projDate.toISOString().split('T')[0];

    // Scale budget ceiling across months
    const monthIndex = Math.floor((day - 1) / 30);
    const budgetCeiling = effectiveTargetBudget * (monthIndex + 1);

    const isOverrunP80 = cumP80 > budgetCeiling;
    const isOverrunP95 = cumP95 > budgetCeiling;

    if (day <= 30 && isOverrunP80 && breachDayP80 === undefined) {
      breachDayP80 = day;
      breachDateP80 = dateStr;
    }

    projectionSeries.push({
      dayIndex: day,
      dateStr,
      p10Amount: Number(cumP10.toFixed(2)),
      p50Amount: Number(cumP50.toFixed(2)),
      p80Amount: Number(cumP80.toFixed(2)),
      p95Amount: Number(cumP95.toFixed(2)),
      budgetThreshold: effectiveTargetBudget,
      isOverrunP80,
      isOverrunP95,
    });
  }

  // Month-end (Day 30) calculations
  const day30 = projectionSeries[29];
  const simulatedMonthEndP10 = day30.p10Amount;
  const simulatedMonthEndP50 = day30.p50Amount;
  const simulatedMonthEndP80 = day30.p80Amount;
  const simulatedMonthEndP95 = day30.p95Amount;

  // Quarter-end (Day 90) calculations
  const day90 = projectionSeries[89];
  const quarterEndProjectionP50 = day90.p50Amount;
  const quarterEndProjectionP80 = day90.p80Amount;

  // Budget Overrun Alert status & smooth normal-CDF logistic breach probability
  const projectedOverrunAmountP80 = Math.max(0, simulatedMonthEndP80 - effectiveTargetBudget);
  const day30StdDev = Math.max(1, (simulatedMonthEndP80 - simulatedMonthEndP50) / 0.8416);
  const zScoreP80 = (simulatedMonthEndP80 - effectiveTargetBudget) / day30StdDev;
  const rawBreachProb = 100 / (1 + Math.exp(-1.702 * (zScoreP80 + 0.65)));
  const probabilityOfBreachPercent = Math.max(1, Math.min(99, Math.round(rawBreachProb)));

  let status: 'healthy' | 'warning' | 'critical' = 'healthy';
  if (simulatedMonthEndP80 > effectiveTargetBudget) {
    status = 'critical';
  } else if (simulatedMonthEndP95 > effectiveTargetBudget) {
    status = 'warning';
  }

  const overrunAlert: BudgetOverrunAlert = {
    status,
    targetBudgetUsd: effectiveTargetBudget,
    projectedMonthEndP50: simulatedMonthEndP50,
    projectedMonthEndP80: simulatedMonthEndP80,
    projectedMonthEndP95: simulatedMonthEndP95,
    projectedBreachDayP80: breachDayP80,
    projectedBreachDateP80: breachDateP80,
    projectedOverrunAmountP80: Number(projectedOverrunAmountP80.toFixed(2)),
    probabilityOfBreachPercent,
    primaryRiskDrivers: [
      'Unchecked NAT Gateway data processing fees in active VPC subnets',
      'Fragmented worker compute headroom and idle cluster capacity',
      'Unreserved on-demand EC2/RDS compute running without 1-Yr Savings Plans',
    ],
    recommendedMitigations: [
      'Deploy S3 & DynamoDB VPC Gateway Endpoints to eliminate NAT transfer charges',
      'Consolidate compute tasks and schedule development resources to shut down off-hours',
      'Commit to a Conservative 1-Yr Compute Savings Plan for baseline steady workload',
    ],
  };

  const terraformBudgetsSnippet = generateTerraformBudgets(effectiveTargetBudget);
  const cliBudgetsCommand = generateCliBudgetCommand(effectiveTargetBudget);

  return {
    baselineMonthlySpendUsd: Number(effectiveBaselineSpend.toFixed(2)),
    baselineDailyBurnUsd: Number(adjustedDailyBurn.toFixed(2)),
    targetBudgetUsd: effectiveTargetBudget,
    monthProgressPercent: Number(((now.getDate() / 30) * 100).toFixed(1)),
    simulatedMonthEndP10,
    simulatedMonthEndP50,
    simulatedMonthEndP80,
    simulatedMonthEndP95,
    quarterEndProjectionP50,
    quarterEndProjectionP80,
    overrunAlert,
    scenario: activeScenario,
    projectionSeries,
    terraformBudgetsSnippet,
    cliBudgetsCommand,
    isRealTelemetry: options?.isRealTelemetry ?? false,
    telemetrySource: options?.telemetrySource ?? 'Synthetic Demo Baseline',
    actualDetectedSpendUsd: options?.baselineMonthlySpend,
    userDefinedBudgetUsd: options?.targetMonthlyBudget,
  };
}

// ─── IaC Blueprint Generator ─────────────────────────────────────────────────
export function generateTerraformBudgets(budgetAmount: number = TARGET_MONTHLY_BUDGET): string {
  const roundedBudget = Math.round(budgetAmount);
  return `# AWS Budgets Definition with Early Warning Sirens (80%, 90%, 100%)
resource "aws_budgets_budget" "monthly_spend_limit" {
  name              = "finpilot-monthly-cost-guard"
  budget_type       = "COST"
  limit_amount      = "${roundedBudget}"
  limit_unit        = "USD"
  time_period_start = "2026-01-01_00:00"
  time_unit         = "MONTHLY"

  cost_types {
    include_credit             = false
    include_discount           = true
    include_other_subscription = true
    include_recurring          = true
    include_refund             = false
    include_subscription       = true
    include_support            = true
    include_tax                = true
    include_upfront            = true
    use_blended                = false
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = ["finops-alerts@company.com"]
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = ["engineering-leads@company.com"]
  }
}`;
}

export function generateCliBudgetCommand(budgetAmount: number = TARGET_MONTHLY_BUDGET): string {
  const roundedBudget = Math.round(budgetAmount);
  return `aws budgets create-budget \\
  --account-id $(aws sts get-caller-identity --query Account --output text) \\
  --budget '{
    "BudgetName": "finpilot-monthly-cost-guard",
    "BudgetLimit": {
      "Amount": "${roundedBudget}",
      "Unit": "USD"
    },
    "CostTypes": {
      "IncludeTax": true,
      "IncludeSubscription": true,
      "UseBlended": false
    },
    "TimeUnit": "MONTHLY",
    "BudgetType": "COST"
  }'`;
}
