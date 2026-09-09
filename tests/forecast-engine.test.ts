import {
  runMonteCarloForecast,
  generateTerraformBudgets,
  generateCliBudgetCommand,
  BASELINE_MONTHLY_SPEND,
  TARGET_MONTHLY_BUDGET,
  BASELINE_DAILY_BURN,
} from '../src/lib/forecast/forecast-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runForecastEngineTests() {
  console.log('  🧪 Running FinOps Budget Forecasting & Monte Carlo Simulation Tests...');

  // 1. Validate Baseline spend and constants
  assert(BASELINE_MONTHLY_SPEND === 28450.0, `Expected baseline spend $28,450.00, got ${BASELINE_MONTHLY_SPEND}`);
  assert(TARGET_MONTHLY_BUDGET === 30000.0, `Expected budget $30,000.00, got ${TARGET_MONTHLY_BUDGET}`);
  assert(
    Math.abs(BASELINE_DAILY_BURN - 948.333) < 0.01,
    `Expected daily burn around $948.33, got ${BASELINE_DAILY_BURN}`
  );
  console.log('    ✓ Baseline parameters ($28,450.00 spend, $30,000.00 budget, ~$948.33/day burn) verified');

  // 2. Validate Default Scenario Projection & Percentile Relationships
  const defaultForecast = runMonteCarloForecast();
  assert(defaultForecast.projectionSeries.length === 90, 'Must generate 90-day projection series');
  assert(defaultForecast.targetBudgetUsd === 30000.0, 'Target budget must match $30,000.00');

  // Check cumulative percentile monotonicity: P10 < P50 < P80 < P95 at Day 30 and Day 90
  const day30 = defaultForecast.projectionSeries[29];
  assert(day30.dayIndex === 30, 'Day 30 index must be 30');
  assert(
    day30.p10Amount < day30.p50Amount &&
    day30.p50Amount < day30.p80Amount &&
    day30.p80Amount < day30.p95Amount,
    `Percentile monotonicity violated at Day 30: P10=${day30.p10Amount}, P50=${day30.p50Amount}, P80=${day30.p80Amount}, P95=${day30.p95Amount}`
  );

  const day90 = defaultForecast.projectionSeries[89];
  assert(day90.dayIndex === 90, 'Day 90 index must be 90');
  assert(
    day90.p10Amount < day90.p50Amount &&
    day90.p50Amount < day90.p80Amount &&
    day90.p80Amount < day90.p95Amount,
    `Percentile monotonicity violated at Day 90: P10=${day90.p10Amount}, P50=${day90.p50Amount}, P80=${day90.p80Amount}, P95=${day90.p95Amount}`
  );
  console.log('    ✓ 90-day stochastic series and percentile ordering (P10 < P50 < P80 < P95) verified');

  // 3. Validate Date Formatting & Day Structure
  assert(/^\d{4}-\d{2}-\d{2}$/.test(day30.dateStr), `Date format must be YYYY-MM-DD, got ${day30.dateStr}`);
  assert(day30.budgetThreshold === 30000.0, 'Budget threshold must be present on daily point');
  console.log('    ✓ Daily projection point schema and ISO date formats verified');

  // 4. Validate Budget Overrun Detection (Under default baseline)
  // At default baseline: P80 breaches $30,000 month-end budget
  const alert = defaultForecast.overrunAlert;
  assert(alert.status === 'critical', `Expected critical siren status under default P80 overrun, got ${alert.status}`);
  assert(alert.probabilityOfBreachPercent >= 70, `Expected >=70% breach probability, got ${alert.probabilityOfBreachPercent}%`);
  assert(alert.projectedBreachDayP80 !== undefined && alert.projectedBreachDayP80 <= 30, 'Breach day must occur within Month 1');
  assert(alert.projectedBreachDateP80 !== undefined, 'Breach date string must be populated');
  assert(alert.projectedOverrunAmountP80 > 0, 'Projected overrun amount must be positive');
  assert(alert.primaryRiskDrivers.length >= 3, 'Must identify at least 3 primary risk drivers');
  assert(alert.recommendedMitigations.length >= 3, 'Must provide at least 3 actionable mitigations');
  console.log(`    ✓ Budget overrun siren validated: breach on Day ${alert.projectedBreachDayP80} with deficit +$${alert.projectedOverrunAmountP80}`);

  // 5. Validate What-If Scenario Mitigations (Waste Reduction + Savings Plans)
  const mitigatedForecast = runMonteCarloForecast({
    applyWasteReduction: true,
    applySavingsPlans: true,
    growthRatePercent: 0,
    newWorkloadMonthlyCostUsd: 0,
  });

  assert(
    mitigatedForecast.baselineDailyBurnUsd < defaultForecast.baselineDailyBurnUsd,
    'Mitigated daily burn must be strictly lower than default'
  );
  assert(
    mitigatedForecast.simulatedMonthEndP50 < defaultForecast.simulatedMonthEndP50,
    'Mitigated P50 must be lower than baseline P50'
  );
  assert(
    mitigatedForecast.simulatedMonthEndP80 < defaultForecast.simulatedMonthEndP80,
    'Mitigated P80 must be lower than baseline P80'
  );
  assert(
    mitigatedForecast.overrunAlert.status === 'healthy',
    `Expected healthy status after applying mitigations, got ${mitigatedForecast.overrunAlert.status}`
  );
  assert(
    mitigatedForecast.overrunAlert.projectedOverrunAmountP80 === 0,
    'Projected overrun amount must be $0.00 when healthy'
  );
  console.log('    ✓ What-If scenario mitigation (Waste Reduction + Savings Plans) rescues budget to healthy status');

  // 6. Validate Growth Drift Expansion
  const growthForecast = runMonteCarloForecast({
    growthRatePercent: 30, // +30% traffic growth
  });
  assert(
    growthForecast.baselineDailyBurnUsd > defaultForecast.baselineDailyBurnUsd,
    'Growth scenario must increase daily burn rate'
  );
  assert(
    growthForecast.simulatedMonthEndP50 > defaultForecast.simulatedMonthEndP50,
    'Growth scenario must increase month-end P50 spend'
  );
  console.log('    ✓ What-If traffic growth sensitivity (+30%) dynamically scales burn and risk corridor');

  // 7. Validate New Workload Sizing
  const workloadForecast = runMonteCarloForecast({
    newWorkloadMonthlyCostUsd: 2500,
  });
  assert(
    workloadForecast.baselineDailyBurnUsd > defaultForecast.baselineDailyBurnUsd,
    'New workload must add incremental daily spend'
  );
  console.log('    ✓ What-If new workload injection (+$2,500/mo) accurately reflects in forecast burn');

  // 8. Validate IaC Terraform & CLI Playbook Generation
  const terraformCode = generateTerraformBudgets();
  assert(terraformCode.includes('resource "aws_budgets_budget" "monthly_spend_limit"'), 'Must define aws_budgets_budget');
  assert(terraformCode.includes('threshold                  = 80'), 'Must include 80% warning notification');
  assert(terraformCode.includes('threshold                  = 100'), 'Must include 100% critical notification');

  const cliCommand = generateCliBudgetCommand();
  assert(cliCommand.includes('aws budgets create-budget'), 'Must include aws budgets CLI command');
  console.log('    ✓ Copyable Terraform aws_budgets_budget and AWS CLI playbook generators verified');

  // 9. Validate Dynamic Real AWS Telemetry Baseline & Custom Budget
  const realTelemetryForecast = runMonteCarloForecast(
    { growthRatePercent: 0 },
    {
      baselineMonthlySpend: 2591.43,
      targetMonthlyBudget: 3000.0,
      isRealTelemetry: true,
      telemetrySource: 'AWS Cost Explorer Telemetry (Account 683398733618)',
    }
  );
  assert(realTelemetryForecast.baselineMonthlySpendUsd === 2591.43, 'Must match real detected spend $2,591.43');
  assert(realTelemetryForecast.targetBudgetUsd === 3000.0, 'Must match custom budget target $3,000.00');
  assert(realTelemetryForecast.isRealTelemetry === true, 'isRealTelemetry flag must be true');
  assert(
    Math.abs(realTelemetryForecast.baselineDailyBurnUsd - (2591.43 / 30)) < 0.1,
    'Daily burn must scale proportionally to detected spend'
  );
  assert(
    realTelemetryForecast.terraformBudgetsSnippet.includes('limit_amount      = "3000"'),
    'Terraform template must use dynamic custom budget limit'
  );
  assert(
    realTelemetryForecast.cliBudgetsCommand.includes('"Amount": "3000"'),
    'CLI command must use dynamic custom budget limit'
  );
  console.log('    ✓ Dynamic real AWS telemetry baseline ($2,591.43) and custom budget ($3,000.00) verified');

  console.log('  ✅ FinOps Budget Forecasting & Monte Carlo Simulation Engine: ALL 9 TEST SUITES PASSED!\n');
}
