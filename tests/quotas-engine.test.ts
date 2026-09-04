import {
  getQuotaSummary,
  updateTeamQuota,
  resetQuotasStore,
  evaluateTeamMetrics,
  generateDailyBurnDownSeries,
  generateSlackAlertPayload,
  generateTeamsAdaptiveCard,
  generateTerraformOrgBudgets,
  generateCliOrgBudgetCommand,
  exportShowbackToCsv,
  INITIAL_TEAM_QUOTAS,
} from '../src/lib/quotas/quota-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runQuotasEngineTests() {
  console.log('  🧪 Running FinOps Team Budget & Showback Quotas Tests...');

  // Reset store to known pristine initial state
  resetQuotasStore();

  // 1. Validate Base Organization Metrics & Quota Balance
  const summary = getQuotaSummary();
  assert(summary.totalOrgQuotaUsd === 30000.0, `Expected $30,000.00 org quota, got ${summary.totalOrgQuotaUsd}`);
  assert(summary.totalOrgSpendUsd === 28450.0, `Expected $28,450.00 org spend, got ${summary.totalOrgSpendUsd}`);
  assert(summary.netVarianceUsd === 1550.0, `Expected $1,550.00 net variance buffer, got ${summary.netVarianceUsd}`);
  assert(summary.totalOrgUtilizationPercent === 94.8, `Expected 94.8% utilization, got ${summary.totalOrgUtilizationPercent}`);
  console.log('    ✓ Organization quota totals ($30,000 quota, $28,450 spend, $1,550 buffer) verified');

  // 2. Validate Initial Department Team Counts & Status Distributions
  assert(summary.teams.length === 4, 'Must have 4 departmental business units');
  assert(summary.breachedTeamsCount === 1, `Expected 1 breached team, got ${summary.breachedTeamsCount}`);
  assert(summary.warningTeamsCount === 2, `Expected 2 warning teams, got ${summary.warningTeamsCount}`);
  assert(summary.healthyTeamsCount === 1, `Expected 1 healthy team, got ${summary.healthyTeamsCount}`);
  console.log('    ✓ Initial status distribution (1 Breached, 2 Warning, 1 Healthy) verified');

  // 3. Validate Specific Department Quota Attributes & Overrun Math
  const payments = summary.teams.find((t) => t.id === 'quota-payments');
  assert(!!payments, 'Payments team must exist');
  assert(payments!.costCenter === 'CC-104', 'Payments cost center must be CC-104');
  assert(payments!.utilizationPercent === 97.8, 'Payments utilization must be 97.8%');
  assert(payments!.status === 'warning', 'Payments must be in warning status');

  const aiTeam = summary.teams.find((t) => t.id === 'quota-data-ai');
  assert(!!aiTeam, 'Data Science & AI team must exist');
  assert(aiTeam!.costCenter === 'CC-315', 'AI team cost center must be CC-315');
  assert(aiTeam!.utilizationPercent === 106.4, 'AI team utilization must be 106.4%');
  assert(aiTeam!.status === 'breached', 'AI team status must be breached');
  assert(aiTeam!.varianceUsd === -350.0, `AI team deficit must be -$350.00, got ${aiTeam!.varianceUsd}`);

  const sreTeam = summary.teams.find((t) => t.id === 'quota-platform-eng');
  assert(!!sreTeam, 'SRE Platform team must exist');
  assert(sreTeam!.status === 'healthy', 'SRE Platform team must be healthy');
  assert(sreTeam!.varianceUsd === 1450.0, 'SRE Platform team must have $1,450.00 surplus');
  console.log('    ✓ Departmental team properties, cost centers, and deficit variances verified');

  // 4. Validate 30-Day Burn-Down Projection Series
  const burnDown = summary.burnDownSeries;
  assert(burnDown.length === 30, `Burn-down series must have 30 days, got ${burnDown.length}`);
  const day1 = burnDown[0];
  const day30 = burnDown[29];
  assert(day1.day === 1 && day30.day === 30, 'Days must range from 1 to 30');
  assert(day30.idealBurnUsd === 30000.0, `Day 30 ideal burn must hit $30,000 ceiling, got ${day30.idealBurnUsd}`);
  assert(day30.actualBurnUsd > 0, 'Actual burn must accumulate positive spend');
  assert(day30.quotaCeilingUsd === 30000.0, 'Quota ceiling must match $30,000.00');
  console.log('    ✓ 30-day burn-down projection points and linear trajectory equations verified');

  // 5. Validate Quota Update Mutation
  // Increase AI quota from $5,500 to $6,500 to alleviate breach
  const updatedAi = updateTeamQuota({
    teamId: 'quota-data-ai',
    allocatedMonthlyQuotaUsd: 6500.0,
  });
  assert(updatedAi.allocatedMonthlyQuotaUsd === 6500.0, 'Quota must be updated to $6,500.00');
  assert(updatedAi.utilizationPercent === 90.0, `Updated utilization must be 90.0%, got ${updatedAi.utilizationPercent}`);
  assert(updatedAi.status === 'warning', `Updated status must be warning (not breached), got ${updatedAi.status}`);
  assert(updatedAi.varianceUsd === 650.0, `Updated variance must be +$650.00 surplus, got ${updatedAi.varianceUsd}`);

  // Summary re-evaluation
  const updatedSummary = getQuotaSummary();
  assert(updatedSummary.breachedTeamsCount === 0, 'Breached teams count must decrease to 0');
  assert(updatedSummary.warningTeamsCount === 3, 'Warning teams count must increase to 3');
  console.log('    ✓ Quota mutation and live status transition (Breached -> Warning) verified');

  // Reset store back to pristine baseline for subsequent runs
  resetQuotasStore();
  const resetSummary = getQuotaSummary();
  assert(resetSummary.breachedTeamsCount === 1, 'Reset must restore 1 breached team');

  // 6. Validate Slack & Teams Webhook Payload Generators
  const slackPayloadStr = generateSlackAlertPayload(aiTeam!, 'hard_breach');
  const slackJson = JSON.parse(slackPayloadStr);
  assert(slackJson.channel === '#ai-infra-alerts', 'Slack channel must match');
  assert(slackJson.blocks.length >= 3, 'Slack payload must have header, fields, and actions');
  assert(slackPayloadStr.includes('CRITICAL QUOTA BREACH'), 'Slack payload must announce breach');

  const teamsPayloadStr = generateTeamsAdaptiveCard(payments!, 'soft_warning');
  const teamsJson = JSON.parse(teamsPayloadStr);
  assert(teamsJson.type === 'AdaptiveCard', 'Teams payload must be AdaptiveCard type');
  assert(teamsPayloadStr.includes('Soft Quota Warning'), 'Teams card must announce warning');
  console.log('    ✓ Multi-channel webhook alerts (Slack Block Kit & MS Teams Adaptive Cards) verified');

  // 7. Validate Terraform & CLI Blueprints
  const tfBlueprints = generateTerraformOrgBudgets(summary.teams);
  assert(tfBlueprints.includes('resource "aws_budgets_budget" "budget_quota_payments"'), 'Must define Payments budget resource');
  assert(tfBlueprints.includes('user:CostCenter$CC-104'), 'Must filter by CostCenter tag CC-104');
  assert(tfBlueprints.includes('threshold                  = 80'), 'Must include 80% soft warning alert');
  assert(tfBlueprints.includes('threshold                  = 100'), 'Must include 100% hard breach alert');

  const cliCmd = generateCliOrgBudgetCommand();
  assert(cliCmd.includes('aws budgets create-budget'), 'Must generate AWS CLI budget command');
  console.log('    ✓ Terraform tag-filtered aws_budgets_budget & AWS CLI blueprints verified');

  // 8. Validate Showback CSV Export
  const csv = exportShowbackToCsv(summary.teams);
  const csvLines = csv.trim().split('\n');
  assert(csvLines.length === 5, `Expected 1 header + 4 team rows = 5 lines, got ${csvLines.length}`);
  assert(csvLines[0].includes('Allocated Quota (USD)'), 'Header must contain column labels');
  assert(csv.includes('"quota-data-ai"'), 'CSV must include Data Science team row');
  console.log('    ✓ Showback CSV export generator format and row integrity verified');

  console.log('  ✅ FinOps Team Budget & Showback Quotas Engine: ALL 8 TEST SUITES PASSED!\n');
}
