import {
  getOrganizationsSummary,
  getAllAccounts,
  getAccountById,
  SCP_CATALOG,
  VOLUME_DISCOUNT_TIERS,
} from '../src/lib/organizations/organizations-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runOrganizationsTests() {
  console.log('  🧪 Running AWS Organizations & Hierarchical Tree Tests...');

  // 1. Validate Organization Root & Aggregated Metrics
  const summary = getOrganizationsSummary();
  assert(summary.organizationId === 'o-finpilot-org-root', 'Organization ID must match');
  assert(summary.totalAccounts === 9, 'Must contain 9 linked member accounts');
  assert(summary.totalOus === 4, 'Must define 4 organizational units');
  assert(summary.totalMonthlySpendUsd === 28450.0, 'Total consolidated spend must be exactly $28,450.00/mo');
  assert(summary.featureSet === 'ALL', 'Feature set must be ALL');
  assert(summary.masterAccountId === '111122223333', 'Master account ID must be 111122223333');
  console.log('    ✓ Root organization structure and consolidated spend roll-up verified');

  // 2. Validate OU Hierarchy & Spend Shares
  const root = summary.root;
  assert(root.id === 'r-root-001', 'Root OU ID must be r-root-001');
  assert(root.childOus.length === 4, 'Root must contain 4 child OUs');

  const coreOu = root.childOus.find((ou) => ou.id === 'ou-core-001');
  const prodOu = root.childOus.find((ou) => ou.id === 'ou-workloads-prod');
  const preprodOu = root.childOus.find((ou) => ou.id === 'ou-workloads-preprod');
  const sandboxOu = root.childOus.find((ou) => ou.id === 'ou-sandbox-rnd');

  assert(!!coreOu && coreOu.monthlySpendUsd === 6200.0, 'Core OU spend must be $6,200.00');
  assert(!!prodOu && prodOu.monthlySpendUsd === 17800.0, 'Prod OU spend must be $17,800.00');
  assert(!!preprodOu && preprodOu.monthlySpendUsd === 3450.0, 'Pre-Prod OU spend must be $3,450.00');
  assert(!!sandboxOu && sandboxOu.monthlySpendUsd === 1000.0, 'Sandbox OU spend must be $1,000.00');

  // Verify percentage math
  const calculatedTotal =
    coreOu!.monthlySpendUsd +
    prodOu!.monthlySpendUsd +
    preprodOu!.monthlySpendUsd +
    sandboxOu!.monthlySpendUsd;
  assert(calculatedTotal === summary.totalMonthlySpendUsd, 'Sum of OU spends must equal total monthly spend');
  console.log('    ✓ 4-tier OU hierarchy spend partitioning and percentages verified');

  // 3. Validate Cross-Account Pooled Volume Tiering Discounts
  assert(summary.pooledSavingsUsd === 3640.0, 'Pooled volume discount savings must equal $3,640.00/mo');
  assert(summary.volumeDiscountTiers.length === 3, 'Must define 3 volume discount tiers');

  const s3Tier = summary.volumeDiscountTiers.find((t) => t.service.includes('S3'));
  assert(!!s3Tier && s3Tier.monthlySavingsUsd === 960.0, 'S3 volume tiering must save $960.00/mo');

  const spTier = summary.volumeDiscountTiers.find((t) => t.service.includes('Savings Plans'));
  assert(!!spTier && spTier.monthlySavingsUsd === 2180.0, 'Pooled Savings Plans sharing must save $2,180.00/mo');
  console.log('    ✓ Cross-account volume tiering and pooled Savings Plans math verified');

  // 4. Validate Service Control Policies (SCPs) & Inheritance
  assert(summary.scps.length === 5, 'Must have 5 enterprise SCPs');
  for (const scp of summary.scps) {
    assert(!!scp.id && !!scp.name, 'SCP must have id and name');
    assert(scp.policyJson.includes('"Effect": "Deny"'), `SCP ${scp.name} must contain Deny statements`);
  }

  // Check effective SCP inheritance for Production account
  const prodAccount = getAccountById('555566667777');
  assert(!!prodAccount, 'Production API account must exist');
  assert(prodAccount!.environment === 'production', 'Must be production environment');
  assert(prodAccount!.effectiveScpIds.includes('p-deny-leave-org'), 'Must inherit p-deny-leave-org from root');
  assert(prodAccount!.effectiveScpIds.includes('p-protect-audit'), 'Must inherit p-protect-audit from root');
  assert(prodAccount!.effectiveScpIds.includes('p-deny-unapproved-regions'), 'Must inherit p-deny-unapproved-regions from OU');
  assert(prodAccount!.effectiveScpIds.includes('p-enforce-tags'), 'Must inherit p-enforce-tags from OU');

  // Check Sandbox account restrictions
  const sandboxAccount = getAccountById('999900001111');
  assert(!!sandboxAccount, 'Developer sandbox account must exist');
  assert(sandboxAccount!.effectiveScpIds.includes('p-restrict-expensive-instances'), 'Sandbox must inherit p-restrict-expensive-instances');
  console.log('    ✓ Service Control Policy (SCP) inheritance matrix and guardrails verified');

  // 5. Validate Declarative Terraform IaC Blueprint & CLI
  assert(summary.terraformSnippet.includes('resource "aws_organizations_organization"'), 'Must define aws_organizations_organization');
  assert(summary.terraformSnippet.includes('resource "aws_organizations_organizational_unit" "prod"'), 'Must define prod OU in Terraform');
  assert(summary.terraformSnippet.includes('resource "aws_organizations_policy" "deny_regions"'), 'Must define SCP policy in Terraform');
  assert(summary.terraformSnippet.includes('resource "aws_organizations_policy_attachment"'), 'Must define SCP policy attachment');

  assert(summary.cliSnippet.includes('aws organizations describe-organization'), 'CLI snippet must include describe-organization');
  assert(summary.cliSnippet.includes('aws organizations list-accounts'), 'CLI snippet must include list-accounts');
  console.log('    ✓ Declarative Terraform blueprint and AWS CLI operational snippets verified');

  console.log('  ✅ AWS Organizations & Hierarchical Tree tests passed successfully!\n');
}
