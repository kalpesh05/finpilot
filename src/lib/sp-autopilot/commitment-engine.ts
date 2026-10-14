import {
  CommitmentStrategyType,
  CommitmentTerm,
  HourlyComputePoint,
  PurchaseTranche,
  DownsideScenario,
  StrategySummary,
  SpSimulationResult,
} from './types';

// Hourly on-demand spend distribution across a 24-hour business cycle ($/hour)
const BASELINE_24H_SPEND_USD = [
  1.65, 1.62, 1.58, 1.60, 1.68, 1.85, 2.15, 2.65, 3.10, 3.65, 3.95, 4.05,
  3.80, 3.90, 4.10, 3.95, 3.70, 3.35, 2.90, 2.55, 2.20, 1.95, 1.80, 1.70,
];

// Term discount specifications
const TERM_CONFIG: Record<
  CommitmentTerm,
  {
    name: string;
    termYears: 1 | 3;
    paymentOption: string;
    discountPercent: number;
    breakEvenMonths: number;
    upfrontFraction: number;
  }
> = {
  '1yr_no_upfront': {
    name: '1-Year Compute SP (No Upfront)',
    termYears: 1,
    paymentOption: 'No Upfront',
    discountPercent: 28,
    breakEvenMonths: 1.0,
    upfrontFraction: 0,
  },
  '1yr_partial_upfront': {
    name: '1-Year Compute SP (Partial Upfront)',
    termYears: 1,
    paymentOption: 'Partial Upfront',
    discountPercent: 34,
    breakEvenMonths: 3.5,
    upfrontFraction: 0.5,
  },
  '3yr_partial_upfront': {
    name: '3-Year Compute SP (Partial Upfront)',
    termYears: 3,
    paymentOption: 'Partial Upfront',
    discountPercent: 52,
    breakEvenMonths: 6.8,
    upfrontFraction: 0.5,
  },
  '3yr_all_upfront': {
    name: '3-Year Compute SP (All Upfront)',
    termYears: 3,
    paymentOption: 'All Upfront',
    discountPercent: 56,
    breakEvenMonths: 7.5,
    upfrontFraction: 1.0,
  },
};

/**
 * Calculates statistical percentiles from array of numbers
 */
function calculatePercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

export const HOURS_PER_MONTH = 730; // 365 * 24 / 12 = 730 hours/month (30.4167 days)

/**
 * Simulates 24-hour hourly points for a chosen on-demand floor commitment
 */
function buildHourlyPoints(
  onDemandFloorUsd: number,
  discountPercent: number,
  hourlySpendDistribution: number[] = BASELINE_24H_SPEND_USD
): HourlyComputePoint[] {
  const commitmentRate = 1 - discountPercent / 100;

  return hourlySpendDistribution.map((spend, hour) => {
    const coveredCostUsd = Math.min(spend, onDemandFloorUsd);
    const uncoveredOnDemandUsd = Math.max(0, spend - onDemandFloorUsd);
    const wasteUsd = Math.max(0, onDemandFloorUsd - spend) * commitmentRate;
    const utilizationPercent =
      onDemandFloorUsd > 0
        ? Math.min(100, Math.round((coveredCostUsd / onDemandFloorUsd) * 100))
        : 100;

    return {
      hour,
      label: `${hour.toString().padStart(2, '0')}:00`,
      onDemandCostUsd: Math.round(spend * 100) / 100,
      committedCoverageUsd: Math.round(coveredCostUsd * 100) / 100,
      uncoveredOnDemandUsd: Math.round(uncoveredOnDemandUsd * 100) / 100,
      wasteUsd: Math.round(wasteUsd * 100) / 100,
      utilizationPercent,
    };
  });
}

/**
 * Generates downside sensitivity stress-test matrix
 */
function buildDownsideMatrix(
  onDemandFloorUsd: number,
  discountPercent: number,
  hourlySpendDistribution: number[] = BASELINE_24H_SPEND_USD
): DownsideScenario[] {
  const drops = [0, 15, 30, 50];
  const labels: Record<number, string> = {
    0: 'Baseline (Normal Operations)',
    15: 'Mild Contraction (-15% Traffic)',
    30: 'Moderate Downturn (-30% Traffic)',
    50: 'Severe Stress Test (-50% Traffic)',
  };

  const daysPerMonth = HOURS_PER_MONTH / 24;
  const baselineMonthly =
    hourlySpendDistribution.reduce((a, b) => a + b, 0) * daysPerMonth;

  return drops.map((drop) => {
    const multiplier = 1 - drop / 100;
    const simulatedMonthlySpend = baselineMonthly * multiplier;

    // Simulate hourly usage with drop
    let totalCoveredOnDemand = 0;
    let totalWasteCost = 0;

    for (const hourlySpend of hourlySpendDistribution) {
      const droppedSpend = hourlySpend * multiplier;
      const covered = Math.min(droppedSpend, onDemandFloorUsd);
      const wasteOnDemand = Math.max(0, onDemandFloorUsd - droppedSpend);
      totalCoveredOnDemand += covered;
      totalWasteCost += wasteOnDemand * (1 - discountPercent / 100);
    }

    const monthlyCoveredOnDemand = totalCoveredOnDemand * daysPerMonth;
    const monthlyWasteUsd = totalWasteCost * daysPerMonth;

    // Gross savings from discounted usage minus waste
    const grossSavings = monthlyCoveredOnDemand * (discountPercent / 100);
    const netMonthlySavingsUsd = grossSavings - monthlyWasteUsd;
    const effectiveSavingsRatePercent =
      simulatedMonthlySpend > 0
        ? Math.round((netMonthlySavingsUsd / simulatedMonthlySpend) * 100)
        : 0;

    let verdict: 'optimal' | 'profitable' | 'marginal' | 'loss' = 'profitable';
    if (drop === 0) verdict = 'optimal';
    else if (netMonthlySavingsUsd < 0) verdict = 'loss';
    else if (effectiveSavingsRatePercent < 10) verdict = 'marginal';

    return {
      trafficDropPercent: drop,
      label: labels[drop],
      simulatedComputeMonthlyUsd: Math.round(simulatedMonthlySpend * 100) / 100,
      netMonthlySavingsUsd: Math.round(netMonthlySavingsUsd * 100) / 100,
      monthlyWasteUsd: Math.round(monthlyWasteUsd * 100) / 100,
      effectiveSavingsRatePercent,
      verdict,
    };
  });
}

/**
 * Builds a staggered quarterly laddered purchase schedule
 */
function buildPurchaseLadder(
  totalHourlyCommitUsd: number,
  termConfig: (typeof TERM_CONFIG)[CommitmentTerm]
): PurchaseTranche[] {
  const currentYear = new Date().getFullYear();
  const tranchesConfig = [
    { q: `Q1 ${currentYear}`, pct: 0.4, monthOffset: 0 },
    { q: `Q2 ${currentYear}`, pct: 0.25, monthOffset: 3 },
    { q: `Q3 ${currentYear}`, pct: 0.2, monthOffset: 6 },
    { q: `Q4 ${currentYear}`, pct: 0.15, monthOffset: 9 },
  ];

  return tranchesConfig.map((t, idx) => {
    const trancheHourly = Math.round(totalHourlyCommitUsd * t.pct * 100) / 100;
    const monthlyCost = Math.round(trancheHourly * HOURS_PER_MONTH * 100) / 100;
    const upfrontCost =
      termConfig.upfrontFraction > 0
        ? Math.round(monthlyCost * 12 * termConfig.termYears * termConfig.upfrontFraction * 100) / 100
        : 0;
    const onDemandEquivalentMonthly = monthlyCost / (1 - termConfig.discountPercent / 100);
    const monthlySavings = Math.round((onDemandEquivalentMonthly - monthlyCost) * 100) / 100;

    const effectiveDate = new Date();
    effectiveDate.setMonth(effectiveDate.getMonth() + t.monthOffset);
    const expirationDate = new Date(effectiveDate);
    expirationDate.setFullYear(expirationDate.getFullYear() + termConfig.termYears);

    return {
      trancheId: `tranche-${idx + 1}`,
      quarter: t.q,
      targetEffectiveDate: effectiveDate.toISOString().split('T')[0],
      commitmentHourlyUsd: trancheHourly,
      planType: 'Compute Savings Plan',
      termYears: termConfig.termYears,
      paymentOption: termConfig.paymentOption,
      upfrontCostUsd: upfrontCost,
      monthlyRecurringUsd: termConfig.upfrontFraction === 1 ? 0 : monthlyCost,
      estimatedMonthlySavingsUsd: monthlySavings,
      expirationDate: expirationDate.toISOString().split('T')[0],
    };
  });
}

/**
 * Main simulation runner
 */
export function simulateSavingsPlans(
  selectedStrategy: CommitmentStrategyType = 'balanced',
  selectedTerm: CommitmentTerm = '1yr_partial_upfront',
  customHourlyDistribution?: number[],
  postRemediationReductionRatio: number = 0
): SpSimulationResult {
  const baseDistribution =
    customHourlyDistribution && customHourlyDistribution.length === 24
      ? customHourlyDistribution
      : BASELINE_24H_SPEND_USD;

  const clampedReduction = Math.max(0, Math.min(0.9, postRemediationReductionRatio));
  const effective24hSpend = baseDistribution.map((s) =>
    Math.max(0.01, s * (1 - clampedReduction))
  );

  const sortedSpend = [...effective24hSpend].sort((a, b) => a - b);
  const meanSpend =
    effective24hSpend.reduce((a, b) => a + b, 0) / effective24hSpend.length;
  const p10Spend = calculatePercentile(sortedSpend, 10);
  const p25Spend = calculatePercentile(sortedSpend, 25);
  const medianSpend = calculatePercentile(sortedSpend, 50);
  const peakSpend = sortedSpend[sortedSpend.length - 1];

  const term = TERM_CONFIG[selectedTerm] || TERM_CONFIG['1yr_partial_upfront'];
  const discountRate = term.discountPercent / 100;
  const hoursInMonth = HOURS_PER_MONTH;

  // Compute 3 strategies
  const strategyConfigs: Record<
    CommitmentStrategyType,
    { name: string; desc: string; risk: string; floor: string; onDemandFloor: number }
  > = {
    conservative: {
      name: 'Conservative (Zero Waste Floor)',
      desc: 'Anchors to P10 minimum night trough. Eliminates over-commitment risk even if traffic drops.',
      risk: 'Zero Waste Risk (P10 Safe Floor)',
      floor: `P10 Floor (~$${p10Spend.toFixed(2)}/hr)`,
      onDemandFloor: p10Spend,
    },
    balanced: {
      name: 'Balanced (Recommended ROI)',
      desc: 'Anchors to P25 baseline. Maximizes net monthly dollar savings while insulating against minor traffic drops.',
      risk: 'Low Risk (P25 Baseline Floor)',
      floor: `P25 Baseline (~$${p25Spend.toFixed(2)}/hr)`,
      onDemandFloor: p25Spend,
    },
    aggressive: {
      name: 'Aggressive (Maximum Coverage)',
      desc: 'Anchors to Median usage. Maximizes compute coverage for predictable, growing enterprise workloads.',
      risk: 'Medium Risk (Median Coverage)',
      floor: `Median Usage (~$${medianSpend.toFixed(2)}/hr)`,
      onDemandFloor: medianSpend,
    },
  };

  const strategies: Record<CommitmentStrategyType, StrategySummary> = {} as any;

  for (const [key, cfg] of Object.entries(strategyConfigs) as [
    CommitmentStrategyType,
    (typeof strategyConfigs)[CommitmentStrategyType]
  ][]) {
    const hourlyCommitUsd = Math.round(cfg.onDemandFloor * (1 - discountRate) * 100) / 100;
    const monthlyCommitCost = hourlyCommitUsd * hoursInMonth;
    const coveredOnDemandMonthly = cfg.onDemandFloor * hoursInMonth;
    const netMonthlySavings = coveredOnDemandMonthly - monthlyCommitCost;
    const targetCoveragePercent = Math.round((cfg.onDemandFloor / meanSpend) * 100);

    const roundedNetMonthlySavings = Math.round(netMonthlySavings * 100) / 100;

    strategies[key] = {
      strategy: key,
      name: cfg.name,
      description: cfg.desc,
      riskProfile: cfg.risk,
      percentileFloor: cfg.floor,
      recommendedHourlyCommitUsd: hourlyCommitUsd,
      targetCoveragePercent,
      monthlyOnDemandEquivalentUsd: Math.round(coveredOnDemandMonthly * 100) / 100,
      monthlyCommitmentCostUsd: Math.round(monthlyCommitCost * 100) / 100,
      netMonthlySavingsUsd: roundedNetMonthlySavings,
      annualSavingsUsd: Math.round(roundedNetMonthlySavings * 12 * 100) / 100,
      discountPercent: term.discountPercent,
      breakEvenMonths: term.breakEvenMonths,
    };
  }

  const activeStrategy = strategies[selectedStrategy];
  const activeOnDemandFloor = strategyConfigs[selectedStrategy].onDemandFloor;

  const hourlyProfile = buildHourlyPoints(activeOnDemandFloor, term.discountPercent, effective24hSpend);
  const downsideMatrix = buildDownsideMatrix(activeOnDemandFloor, term.discountPercent, effective24hSpend);
  const purchaseLadder = buildPurchaseLadder(activeStrategy.recommendedHourlyCommitUsd, term);

  const awsCliCommand = `# Dry-run validation of Savings Plans commitment
aws savingsplans create-savings-plan \\
  --savings-plan-offering-id "c1f72a45-8b90-4c63-b672-000000000000" \\
  --commitment "${activeStrategy.recommendedHourlyCommitUsd.toFixed(2)}" \\
  --upfront-payment-amount "0.00" \\
  --purchase-time "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \\
  --tags Key=Environment,Value=production Key=ManagedBy,Value=FinOpsAutopilot`;

  const terraformSnippet = `# Terraform AWS Savings Plans Automated Commitment
# Generates baseline commitment for ${activeStrategy.name}
resource "aws_savingsplans_plan" "compute_sp" {
  commitment          = ${activeStrategy.recommendedHourlyCommitUsd.toFixed(2)}
  savings_plan_type   = "Compute"
  term_in_years       = ${term.termYears}
  payment_option      = "${term.paymentOption}"
  upfront_payment_usd = 0.0

  tags = {
    Environment = "production"
    CostCenter  = "CC-1042"
    Strategy    = "${selectedStrategy}"
    ManagedBy   = "Terraform"
  }
}`;

  return {
    tenantId: 'default-tenant',
    simulatedAt: new Date().toISOString(),
    baselineHourlyMeanUsd: Math.round(meanSpend * 100) / 100,
    baselineHourlyP10Usd: Math.round(p10Spend * 100) / 100,
    baselineHourlyP25Usd: Math.round(p25Spend * 100) / 100,
    baselineHourlyMedianUsd: Math.round(medianSpend * 100) / 100,
    baselineHourlyPeakUsd: Math.round(peakSpend * 100) / 100,
    selectedStrategy,
    selectedTerm,
    activeStrategy,
    strategies,
    hourlyProfile,
    downsideMatrix,
    purchaseLadder,
    awsCliCommand,
    terraformSnippet,
  };
}
