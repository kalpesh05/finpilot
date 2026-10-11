import assert from 'assert';
import { getRankedActionList } from '../src/lib/recommendations/action-ranker';
import { classifyActionRisk, RISK_TIER_DEFINITIONS } from '../src/lib/aws/safety-tier';
import { FINOPS_EXPLANATIONS } from '../src/components/FinOpsTooltip';
import { db } from '../src/lib/db';

export async function runPhase1EaseOfUseTests() {
  console.log('  🧪 Running Phase 1: Radical Ease of Use & Action-Ranked Tests...');

  // 1. Fetch default tenant
  const tenant = await db.tenant.findFirst().catch(() => null);
  const tenantId = tenant ? tenant.id : 'demo-tenant';

  // 2. Test Ranked Action List Ordering & Zero-Truncation Micro-Savings
  const ranked = await getRankedActionList(tenantId);
  assert(Array.isArray(ranked), 'Must return an array of ranked actions');
  assert(ranked.length >= 3, 'Must return all ranked opportunities without artificial 5-item truncation');
  assert(
    ranked.some((item) => item.monthlySavingsUsd <= 25),
    'Must include deep/micro-savings (<= $25/mo) without dropping small optimizations'
  );

  // Verify descending dollar ranking
  for (let i = 0; i < ranked.length - 1; i++) {
    assert(
      ranked[i].monthlySavingsUsd >= ranked[i + 1].monthlySavingsUsd,
      `Action #${ranked[i].rank} ($${ranked[i].monthlySavingsUsd}) must have >= savings than Action #${ranked[i + 1].rank} ($${ranked[i + 1].monthlySavingsUsd})`
    );
  }

  // 3. Test Full Context On Every Recommendation (Acceptance 1.4)
  for (const item of ranked) {
    assert(typeof item.monthlySavingsUsd === 'number' && item.monthlySavingsUsd > 0, `${item.title} must have positive $ monthly impact`);
    assert(typeof item.confidencePercent === 'number' && item.confidencePercent >= 80, `${item.title} must have confidence >= 80%`);
    assert(['TIER_0', 'TIER_1', 'TIER_2'].includes(item.riskTier), `${item.title} must have a valid RiskTier`);
    assert(typeof item.plainEnglishWhy === 'string' && item.plainEnglishWhy.length > 20, `${item.title} must have a plain-English why`);
    assert(Array.isArray(item.utilizationEvidence) && item.utilizationEvidence.length > 0, `${item.title} must have utilization evidence`);
    assert(typeof item.dryRunCommand === 'string', `${item.title} must have a dry-run command`);
    assert(typeof item.rollbackCommand === 'string', `${item.title} must have a rollback command`);
  }

  // 4. Test Safety Tier & Blast-Radius Rules (Part 3.2 & 3.4)
  const eipRisk = classifyActionRisk('release_idle_eip');
  assert.strictEqual(eipRisk.tier, 'TIER_0', 'Releasing idle EIP must be Tier 0 (Safe)');
  assert.strictEqual(eipRisk.autoExecutable, true, 'Tier 0 must be auto-executable');

  const gp3Risk = classifyActionRisk('modify_ebs_gp3');
  assert.strictEqual(gp3Risk.tier, 'TIER_1', 'gp2 to gp3 modification must be Tier 1 (Low Risk)');
  assert.strictEqual(gp3Risk.requiresRollbackWindow, true, 'Tier 1 must require rollback window');

  const terminateRisk = classifyActionRisk('terminate_instance');
  assert.strictEqual(terminateRisk.tier, 'TIER_2', 'Terminating EC2 must be Tier 2 (Recommend Only)');
  assert.strictEqual(terminateRisk.autoExecutable, false, 'Tier 2 must NEVER be auto-executable');

  // Blast-radius: Any production-tagged resource overrides to Tier 2
  const prodEipRisk = classifyActionRisk('release_idle_eip', { Environment: 'production' });
  assert.strictEqual(prodEipRisk.tier, 'TIER_2', 'Production-tagged EIP must be forced to Tier 2');
  assert.strictEqual(prodEipRisk.autoExecutable, false, 'Production resources must NEVER be auto-executable');

  // 5. Test Jargon-Free Tooltip Dictionary (Acceptance 1.2)
  assert(FINOPS_EXPLANATIONS['savings_plan_coverage'] !== undefined, 'Must define savings plan coverage');
  assert(FINOPS_EXPLANATIONS['z_score_anomaly'] !== undefined, 'Must define Z-score anomaly');
  assert(FINOPS_EXPLANATIONS['gp3_modernization'] !== undefined, 'Must define gp3 modernization');
  assert(FINOPS_EXPLANATIONS['risk_tier'] !== undefined, 'Must define risk tier');

  for (const [key, exp] of Object.entries(FINOPS_EXPLANATIONS)) {
    assert(exp.plainExplanation.length > 15, `${key} must have plain explanation`);
    assert(exp.whyItMatters.length > 15, `${key} must explain why it matters`);
  }

  console.log('  ✅ Phase 1: Radical Ease of Use & Action-Ranked Tests Passed!');
}
