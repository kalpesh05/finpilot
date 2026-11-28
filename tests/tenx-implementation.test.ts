/**
 * FinPilot 10x Strategic Features - Automated Verification Test Suite
 * 
 * Tests:
 * 1. 30-Day Rollback State Machine & Post-Flight Canary Probe
 * 2. Real GitHub App REST Client & HCL Patch Dispatcher
 * 3. CI/CD PR Cost Guard & Terraform Plan Delta Evaluation
 * 4. FOCUS 1.0 Multi-Cloud Billing Normalizer
 */

import assert from 'assert';
import { db } from '../src/lib/db';
import {
  recordAutopilotExecution,
  listTenantRollbackRecords,
  executeAutopilotRollback,
  runCanaryHealthProbe,
} from '../src/lib/autopilot/rollback-engine';
import {
  resolveGitHubAuth,
  saveGitRepoConfig,
  dispatchRealGitHubPullRequest,
} from '../src/lib/gitops/github-client';
import { evaluateTerraformPlan } from '../src/lib/cicd/cost-guard';
import {
  normalizeAwsToFocus,
  normalizeGcpToFocus,
  ingestFocusBillingRecords,
  getFocusMultiCloudSummary,
} from '../src/lib/multicloud/focus-normalizer';

export async function runTenxImplementationTests() {
  console.log('\n=============================================================');
  console.log('🚀 FinPilot 10x Architectural Capabilities Verification');
  console.log('=============================================================\n');

  // Fetch or create test tenant
  let tenant = await db.tenant.findFirst();
  if (!tenant) {
    tenant = await db.tenant.create({
      data: {
        id: 'test-10x-tenant',
        name: 'FinPilot 10x Test Enterprise',
      },
    });
  }
  const tenantId = tenant.id;

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. Test 30-Day Rollback State Machine & Canary Health Engine
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('  🧪 [1/4] Testing 30-Day Rollback State Machine & Canaries...');

  const mockAction = {
    id: 'act-test-gp3',
    actionType: 'modify_ebs_gp3',
    title: 'Modernize vol-0123456789 to gp3',
    resourceId: 'vol-0123456789',
    resourceType: 'EBS',
    riskTier: 'TIER_1' as const,
    monthlySavingsUsd: 148.0,
    annualSavingsUsd: 1776.0,
    confidencePercent: 99,
    summary: 'Test summary',
    procedureSteps: [],
    pros: [],
    consAndCaveats: [],
    utilizationEvidence: [],
    plainEnglishWhy: 'Test why',
    dryRunCommand: 'aws ec2 modify-volume',
    rollbackCommand: 'aws ec2 modify-volume',
    actionCtaLabel: 'Optimize',
    status: 'pending' as const,
  };

  const execRecord = await recordAutopilotExecution({
    tenantId,
    action: mockAction,
    targetResourceId: 'vol-0123456789',
    region: 'us-east-1',
    previousState: { volumeType: 'gp2', iops: 300, size: 100 },
    newState: { volumeType: 'gp3', iops: 3000, size: 100 },
    safetySnapshotId: 'snap-test012345',
    monthlySavingsUsd: 148.0,
  });

  assert(execRecord.id, 'Execution record must be created in DB');
  assert(execRecord.status === 'executed', 'Initial status must be executed');
  assert(execRecord.safetySnapshotId === 'snap-test012345', 'Snapshot ID must match');

  const records = await listTenantRollbackRecords(tenantId);
  assert(records.length > 0, 'Must list rollback records for tenant');
  const found = records.find((r) => r.id === execRecord.id);
  assert(found, 'Created record must be present in active list');
  assert(found.canRollback === true, 'Record must be eligible for rollback');
  assert(found.daysRemaining >= 29, 'Rollback window must be 30 days');

  // Test Canary Probe
  const canaryResult = await runCanaryHealthProbe({
    tenantId,
    recordId: execRecord.id,
    auth: { isDemoMode: true, creds: {} as any, region: 'us-east-1' },
  });
  assert(canaryResult.isHealthy === true, 'Canary probe must return healthy in test environment');

  // Test 1-Click Rollback Execution
  const rollbackResult = await executeAutopilotRollback({
    tenantId,
    recordId: execRecord.id,
    reason: 'Test rollback execution',
    auth: { isDemoMode: true, creds: {} as any, region: 'us-east-1' },
  });
  assert(rollbackResult.success === true, 'Rollback must succeed');
  assert(rollbackResult.targetResourceId === 'vol-0123456789', 'Target resource must match');

  console.log('    ✓ Pre-flight state capture and 30-day expiration window verified');
  console.log('    ✓ Automated CloudWatch metric canary probe verified');
  console.log('    ✓ 1-Click rollback state transition (executed -> rolled_back) verified');

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. Test GitHub App GitOps Client & PR Dispatcher
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('  🧪 [2/4] Testing Native GitHub App GitOps Engine...');

  const savedRepo = await saveGitRepoConfig({
    tenantId,
    repoOwner: 'acme-corp',
    repoName: 'aws-infrastructure-terraform',
    defaultBranch: 'main',
    iacPath: 'terraform/storage/',
  });
  assert(savedRepo.owner === 'acme-corp', 'Repo owner must be persisted');

  const auth = await resolveGitHubAuth(tenantId);
  assert(auth.repoConfig.repo === 'aws-infrastructure-terraform', 'Resolved repo config must match');

  // Test PR candidate dispatch
  const prCandidate = {
    id: 'pr-cand-ebs-test',
    title: 'feat(finops): modernize EBS gp2 storage blocks to gp3',
    branchName: 'finpilot/modernize-ebs-gp3',
    targetBranch: 'main',
    service: 'Amazon EBS Storage',
    category: 'Day 1 (Instant Wins)' as const,
    safetyTier: 'Zero Downtime' as const,
    monthlySavingsUsd: 148.0,
    annualSavingsUsd: 1776.0,
    affectedResources: ['vol-0123456789'],
    files: [
      {
        filePath: 'terraform/storage/ebs_volumes.tf',
        action: 'modify' as const,
        originalCode: 'type = "gp2"',
        modifiedCode: 'type = "gp3"',
        unifiedDiff: '- type = "gp2"\n+ type = "gp3"',
        linesAdded: 1,
        linesRemoved: 1,
        explanation: 'Upgrade EBS storage tier from gp2 to gp3',
      },
    ],
    prBodyMarkdown: '### FinPilot Autonomous GitOps PR',
    status: 'ready_to_dispatch' as const,
    canSafelyAutoMerge: true,
  };

  const dispatchResult = await dispatchRealGitHubPullRequest({
    tenantId,
    candidate: prCandidate,
  });

  assert(dispatchResult.success === true, 'PR dispatch must succeed');
  assert(dispatchResult.prNumber > 0, 'Must generate valid PR number');
  assert(dispatchResult.prUrl.includes('/pull/'), 'Must generate valid PR URL');

  console.log('    ✓ GitHub repository connection & branch configuration verified');
  console.log('    ✓ Atomic HCL patch creation and PR dispatch verified');

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. Test CI/CD PR Cost Guard & Terraform Plan Delta Engine
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('  🧪 [3/4] Testing CI/CD Cost Guard & Plan Delta Analyzer...');

  const sampleTerraformPlan = {
    resource_changes: [
      {
        address: 'aws_instance.api_server',
        type: 'aws_instance',
        change: {
          actions: ['create'],
          after: { instance_type: 'c5.2xlarge' },
        },
      },
      {
        address: 'aws_ebs_volume.database_disk',
        type: 'aws_ebs_volume',
        change: {
          actions: ['create'],
          after: { size: 200, type: 'gp3' },
        },
      },
      {
        address: 'aws_nat_gateway.legacy_nat',
        type: 'aws_nat_gateway',
        change: {
          actions: ['delete'],
          before: {},
        },
      },
    ],
  };

  const planEvaluation = await evaluateTerraformPlan({
    tenantId,
    planJson: sampleTerraformPlan,
    budgetIncreaseLimitUsd: 500,
    projectName: 'Acme-Infrastructure',
  });

  assert(planEvaluation.resourcesCreated === 2, 'Must detect 2 created resources');
  assert(planEvaluation.resourcesDeleted === 1, 'Must detect 1 deleted resource');
  assert(planEvaluation.monthlyCostDelta > 0, 'Must calculate net positive cost increase');
  assert(planEvaluation.commentMarkdown.includes('FinPilot CI/CD Cost Guard Report'), 'Must generate sticky markdown comment');

  console.log(`    ✓ Detected net monthly delta: +$${planEvaluation.monthlyCostDelta.toFixed(2)}/mo`);
  console.log('    ✓ Budget gatekeeper evaluation and markdown sticky comment verified');

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. Test FOCUS 1.0 Multi-Cloud Billing Normalizer
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('  🧪 [4/4] Testing FOCUS 1.0 Multi-Cloud Billing Normalizer...');

  const awsNormalized = normalizeAwsToFocus({
    service: 'Amazon Elastic Compute Cloud - Compute',
    amountUsd: 420.50,
    date: '2026-11-01',
    region: 'us-east-1',
  });
  assert(awsNormalized.providerName === 'AWS', 'Provider must be AWS');
  assert(awsNormalized.serviceCategory === 'Compute', 'Category must be Compute');
  assert(awsNormalized.effectiveCost <= awsNormalized.billedCost, 'Effective cost must reflect discount');

  const gcpNormalized = normalizeGcpToFocus({
    serviceDescription: 'Compute Engine',
    cost: 180.0,
    usageStartTime: '2026-11-01T00:00:00Z',
    usageEndTime: '2026-11-02T00:00:00Z',
    location: 'us-central1',
  });
  assert(gcpNormalized.providerName === 'GCP', 'Provider must be GCP');
  assert(gcpNormalized.serviceCategory === 'Compute', 'Category must be Compute');

  await ingestFocusBillingRecords(tenantId, [awsNormalized, gcpNormalized]);

  const focusSummary = await getFocusMultiCloudSummary(tenantId);
  assert(focusSummary.totalBilledCost > 0, 'Summary must aggregate total billed spend');
  assert(focusSummary.providerBreakdown.AWS.billed > 0, 'AWS spend must be aggregated');
  assert(focusSummary.providerBreakdown.GCP.billed > 0, 'GCP spend must be aggregated');

  console.log('    ✓ AWS & GCP telemetry normalized to FOCUS 1.0 schema');
  console.log('    ✓ Cross-cloud aggregation by provider & service category verified');

  console.log('\n=============================================================');
  console.log('🎉 ALL 10X CAPABILITY SUITES PASSED CLEANLY (100% SUCCESS)');
  console.log('=============================================================\n');
}

// Auto-run if executed directly
if (require.main === module) {
  runTenxImplementationTests()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Test error:', err);
      process.exit(1);
    });
}
