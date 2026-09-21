import {
  IAM_TIER_DEFINITIONS,
  PermissionTier,
  verifyPermissionForAction,
  generateExternalId,
  generateCloudFormationTemplate,
  generateCloudFormationConsoleUrl,
  generateTerraformRoleConfig,
  FINPILOT_AWS_ACCOUNT_ID,
  DEFAULT_ROLE_NAME,
} from '../src/lib/aws/iam-wizard';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runIamWizardTests() {
  console.log('  🧪 Running Guided IAM Onboarding & Pre-Flight Permission Sentinel Tests...');

  // 1. Validate Tier Definitions and Zero-Admin Guarantee
  const tiers: PermissionTier[] = ['AUDIT_ONLY', 'SAFE_QUICK_WINS', 'FULL_MODERNIZER'];
  assert(tiers.length === 3, 'Must support 3 distinct least-privilege tiers');

  const auditTier = IAM_TIER_DEFINITIONS.AUDIT_ONLY;
  assert(auditTier.riskLevel === 'Zero Risk', 'Audit tier must be zero risk');
  assert(!auditTier.customPermissions.includes('ec2:ModifyVolume'), 'Audit tier must NOT have write permissions');
  assert(!auditTier.customPermissions.includes('ec2:ModifyInstanceAttribute'), 'Audit tier must NOT have instance modification');

  const quickTier = IAM_TIER_DEFINITIONS.SAFE_QUICK_WINS;
  assert(quickTier.customPermissions.includes('ec2:ModifyVolume'), 'Quick-wins tier must permit online gp3 conversion');
  assert(quickTier.customPermissions.includes('s3:AbortMultipartUpload'), 'Quick-wins tier must permit multipart cleanup');
  assert(!quickTier.customPermissions.includes('ec2:ModifyInstanceAttribute'), 'Quick-wins must NOT permit instance modernization without Tier 3');

  const modernizerTier = IAM_TIER_DEFINITIONS.FULL_MODERNIZER;
  assert(modernizerTier.customPermissions.includes('ec2:ModifyInstanceAttribute'), 'Modernizer tier must permit AMD switch');
  assert(modernizerTier.customPermissions.includes('elasticache:ModifyReplicationGroup'), 'Modernizer must permit ElastiCache upgrade');
  console.log('    ✓ Least-privilege tier definitions and zero-admin guarantees validated');

  // 2. Pre-flight permission sentinel under AUDIT_ONLY mode
  const blockedCheck = verifyPermissionForAction('modify_ebs_gp3', 'AUDIT_ONLY', 'vol-0123456789abcdef0');
  assert(!blockedCheck.allowed, 'Audit tier must block EBS modification');
  assert(blockedCheck.missingPermissions.includes('ec2:ModifyVolume'), 'Must flag ec2:ModifyVolume as missing');
  assert(blockedCheck.explanation.includes('gp3'), 'Must provide educational rationale for needed permission');

  const parsedPolicy = JSON.parse(blockedCheck.policySnippet);
  assert(parsedPolicy.Statement[0].Action.includes('ec2:ModifyVolume'), 'Minimal policy must contain missing action');
  assert(parsedPolicy.Statement[0].Effect === 'Allow', 'Statement effect must be Allow');
  assert(blockedCheck.cliFixCommand.includes('aws iam put-role-policy'), 'Must provide copyable CLI fix command');
  assert(blockedCheck.cliFixCommand.includes(DEFAULT_ROLE_NAME), 'CLI command must target default role name');
  console.log('    ✓ Missing permission sentinel & minimal 1-click JSON/CLI patch generator validated');

  // 3. Pre-flight permission sentinel under SAFE_QUICK_WINS mode
  const allowedQuick = verifyPermissionForAction('modify_ebs_gp3', 'SAFE_QUICK_WINS');
  assert(allowedQuick.allowed, 'SAFE_QUICK_WINS must allow gp2 to gp3 volume modification');
  assert(allowedQuick.missingPermissions.length === 0, 'No missing permissions expected for gp3');

  const blockedAmdUnderQuick = verifyPermissionForAction('ec2_amd_switch', 'SAFE_QUICK_WINS', 'i-0a1b2c3d4e5f6g');
  assert(!blockedAmdUnderQuick.allowed, 'SAFE_QUICK_WINS must block AMD instance type switch');
  assert(blockedAmdUnderQuick.missingPermissions.includes('ec2:ModifyInstanceAttribute'), 'Must require ec2:ModifyInstanceAttribute');
  console.log('    ✓ Guarded quick-wins authorization boundaries validated');

  // 4. Pre-flight permission sentinel under FULL_MODERNIZER mode
  const allowedAmd = verifyPermissionForAction('ec2_amd_switch', 'FULL_MODERNIZER');
  assert(allowedAmd.allowed, 'FULL_MODERNIZER must allow AMD instance switch');

  const allowedElastiCache = verifyPermissionForAction('elasticache_graviton', 'FULL_MODERNIZER');
  assert(allowedElastiCache.allowed, 'FULL_MODERNIZER must allow ElastiCache Graviton modernizations');

  const allowedOpenSearch = verifyPermissionForAction('opensearch_ultrawarm', 'FULL_MODERNIZER');
  assert(allowedOpenSearch.allowed, 'FULL_MODERNIZER must allow OpenSearch UltraWarm tiering');
  console.log('    ✓ Full modernizer tier end-to-end authorization validated');

  // 5. CloudFormation template generator & Confused Deputy protection
  const testExtId = generateExternalId('cust-tenant-999');
  assert(testExtId.startsWith('finpilot-cust-tenant-999'), 'ExternalId must have deterministic customer prefix');

  const cfnTemplate = generateCloudFormationTemplate(testExtId, 'SAFE_QUICK_WINS');
  assert(cfnTemplate.includes(FINPILOT_AWS_ACCOUNT_ID), 'Must configure FinPilot AWS Account parameter');
  assert(cfnTemplate.includes('${FinPilotAwsAccountId}:root'), 'Must trust FinPilot AWS Account');
  assert(cfnTemplate.includes('sts:ExternalId'), 'Must enforce Confused Deputy condition check');
  assert(cfnTemplate.includes('arn:aws:iam::aws:policy/SecurityAudit'), 'Must attach SecurityAudit');

  const consoleUrl = generateCloudFormationConsoleUrl(testExtId, 'SAFE_QUICK_WINS');
  assert(consoleUrl.includes('quickcreate'), 'URL must link to AWS Quick-Create stack console');
  assert(consoleUrl.includes(FINPILOT_AWS_ACCOUNT_ID), 'URL must pass FinPilot AWS Account ID');
  console.log('    ✓ 1-Click CloudFormation YAML template and Quick-Create URL validated');

  // 6. Terraform HCL Generator
  const tfConfig = generateTerraformRoleConfig(testExtId, 'SAFE_QUICK_WINS');
  assert(tfConfig.includes('resource "aws_iam_role"'), 'Terraform config must define aws_iam_role');
  assert(tfConfig.includes('sts:ExternalId'), 'Terraform config must check sts:ExternalId');
  assert(tfConfig.includes('FinPilotLeastPrivilegePolicy'), 'Terraform config must create in-line policy');
  console.log('    ✓ Declarative Terraform HCL cross-account role generator validated');
}
