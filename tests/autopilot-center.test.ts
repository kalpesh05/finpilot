import {
  getBaselineDemoAutopilotActions,
  calculateAutopilotSummary,
  executeSafeQuickWinsBatch,
  executeSingleAction,
} from '../src/lib/autopilot/autopilot-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runAutopilotCenterTests() {
  console.log('  🧪 Running Unified Autopilot Action Center Tests...');

  // 1. Aggregated Action Catalog validation
  const actions = getBaselineDemoAutopilotActions();
  assert(actions.length >= 10, 'Must aggregate at least 10 high-confidence optimization actions');

  const safeWins = actions.filter((a) => a.bucket === 'safe_wins');
  const modernization = actions.filter((a) => a.bucket === 'modernization');
  const dataTiering = actions.filter((a) => a.bucket === 'data_tiering');

  assert(safeWins.length >= 4, 'Must have at least 4 safe quick-wins');
  assert(modernization.length >= 3, 'Must have at least 3 compute modernization options');
  assert(dataTiering.length >= 2, 'Must have at least 2 storage & data tiering options');
  console.log('    ✓ Multi-service action catalog across 3 prioritized buckets validated');

  // 2. Production Blast-Radius & Auto-executable validation
  for (const act of actions) {
    if (act.isProduction) {
      assert(!act.isAutoExecutable, `Production resource ${act.resourceId} must NEVER be marked isAutoExecutable`);
    }
    if (act.riskTier === 'TIER_2') {
      assert(!act.isAutoExecutable, `Tier 2 action ${act.id} must NEVER be auto-executable`);
    }
  }
  console.log('    ✓ Production blast-radius lock and auto-executable boundary validated');

  // 3. Portfolio Summary Metrics
  const summary = calculateAutopilotSummary(actions, 'SAFE_QUICK_WINS');
  assert(summary.totalMonthlySavingsUsd > 2000, 'Total monthly savings should exceed $2,000/mo');
  assert(summary.safeWinsMonthlySavingsUsd > 500, 'Safe wins savings should exceed $500/mo');
  assert(summary.productionProtectedCount >= 2, 'Should protect at least 2 production resources');
  console.log('    ✓ Financial metrics and safe-wins savings aggregation validated');

  // 4. Batch Execution under SAFE_QUICK_WINS tier
  const batchResult = executeSafeQuickWinsBatch(actions, 'SAFE_QUICK_WINS');
  assert(batchResult.success, 'Batch run under SAFE_QUICK_WINS must succeed');
  assert(batchResult.executedCount >= 4, 'Must execute all eligible non-prod Tier 0/1 quick wins');
  assert(batchResult.monthlySavingsUnlockedUsd > 500, 'Batch run must unlock >$500/mo in savings');

  for (const res of batchResult.actionResults) {
    if (res.status === 'completed') {
      assert(!!res.rollbackToken, 'Executed action must include a 72-hour rollback token');
      assert(res.rollbackToken!.startsWith('rbk-'), 'Rollback token must follow rbk-* format');
    }
  }
  console.log('    ✓ 1-Click Optimize All Safe Wins batch execution & rollback tokens validated');

  // 5. Batch Execution under AUDIT_ONLY tier (Zero-Admin Permission Sentinel)
  const auditBatchResult = executeSafeQuickWinsBatch(actions, 'AUDIT_ONLY');
  assert(!auditBatchResult.success, 'Audit tier batch run must not execute any mutations');
  assert(auditBatchResult.executedCount === 0, 'Zero actions should be executed under AUDIT_ONLY');
  assert(auditBatchResult.blockedCount >= 4, 'Must block actions due to missing write permissions');

  const blockedRes = auditBatchResult.actionResults.find((r) => r.status === 'permission_blocked');
  assert(!!blockedRes, 'Expected permission_blocked result in audit mode');
  assert(!!blockedRes!.missingPermission, 'Must identify missing permission string');
  console.log('    ✓ Zero-trust permission sentinel blocking unauthorized batch executions validated');

  // 6. Single Action Execution & Production Manual Override
  const prodAction = actions.find((a) => a.isProduction);
  assert(!!prodAction, 'Must have at least one production action');

  // Blind execution without manual override should fail
  const blockedProdRun = executeSingleAction(prodAction!, 'FULL_MODERNIZER', false);
  assert(!blockedProdRun.success, 'Production action without manual confirmation must fail');
  assert(blockedProdRun.message.includes('Safety Constraint Violation'), 'Must cite safety constraint violation');

  // With manual override under FULL_MODERNIZER
  const approvedProdRun = executeSingleAction(prodAction!, 'FULL_MODERNIZER', true);
  assert(approvedProdRun.success, 'Production action with manual confirmation under FULL_MODERNIZER must succeed');
  assert(!!approvedProdRun.rollbackToken, 'Must generate rollback token for manual production action');
  console.log('    ✓ Production manual override gating and single-action execution validated');
}
