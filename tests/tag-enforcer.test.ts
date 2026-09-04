import {
  ENTERPRISE_TAG_RULES,
  MANDATORY_KEYS,
  normalizeTag,
  auditResourceTags,
} from '../src/lib/tag-enforcer/tag-schema';
import {
  auditAllResources,
  generateRemediationPatches,
} from '../src/lib/tag-enforcer/enforcer-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runTagEnforcerTests() {
  console.log('  🧪 Running Cost Allocation Tags Hygiene & Enforcement Tests...');

  // 1. Validate Enterprise Tag Schema & Normalizer
  assert(ENTERPRISE_TAG_RULES.length === 4, 'Enterprise schema must define 4 mandatory keys');
  assert(MANDATORY_KEYS.includes('Environment'), 'Must include Environment');
  assert(MANDATORY_KEYS.includes('Owner'), 'Must include Owner');
  assert(MANDATORY_KEYS.includes('Project'), 'Must include Project');
  assert(MANDATORY_KEYS.includes('CostCenter'), 'Must include CostCenter');

  const normEnv = normalizeTag('env', 'prod');
  assert(normEnv.canonicalKey === 'Environment', 'env key must normalize to Environment');
  assert(normEnv.canonicalValue === 'production', 'prod value must normalize to production');
  assert(normEnv.wasCorrected === true, 'wasCorrected must be true for env/prod');

  const normTeam = normalizeTag('team', 'sre');
  assert(normTeam.canonicalKey === 'Owner', 'team key must normalize to Owner');
  assert(normTeam.canonicalValue === 'sre-leads', 'sre value must normalize to sre-leads');

  const normCC = normalizeTag('cc', '1042');
  assert(normCC.canonicalKey === 'CostCenter', 'cc key must normalize to CostCenter');
  assert(normCC.canonicalValue === 'CC-1042', '1042 value must normalize to CC-1042');
  console.log('    ✓ Enterprise schema & key/value normalizers validated');

  // 2. Validate Resource Audit Status Classification
  const compliantAudit = auditResourceTags({
    Environment: 'production',
    Owner: 'platform-eng',
    Project: 'ecommerce-api',
    CostCenter: 'CC-1042',
  });
  assert(compliantAudit.complianceStatus === 'compliant', 'Expected compliant status');
  assert(compliantAudit.missingTags.length === 0, 'No missing tags for compliant resource');

  const ghostAudit = auditResourceTags({});
  assert(ghostAudit.complianceStatus === 'missing_all', 'Expected missing_all status');
  assert(ghostAudit.missingTags.length === 4, 'All 4 mandatory tags must be missing');

  const partialAudit = auditResourceTags({
    Environment: 'production',
    Project: 'ecommerce-api',
  });
  assert(partialAudit.complianceStatus === 'missing_partial', 'Expected missing_partial status');
  assert(partialAudit.missingTags.includes('Owner'), 'Owner must be in missing tags');
  assert(partialAudit.missingTags.includes('CostCenter'), 'CostCenter must be in missing tags');

  const invalidAudit = auditResourceTags({
    Environment: 'production',
    Owner: 'platform-eng',
    Project: 'ecommerce-api',
    CostCenter: 'CC-INVALID-999',
  });
  assert(invalidAudit.complianceStatus === 'invalid_value', 'Expected invalid_value status');
  assert(invalidAudit.invalidTags.some((i) => i.key === 'CostCenter'), 'CostCenter must be invalid');
  console.log('    ✓ Compliance status classification & validation rules verified');

  // 3. Validate Engine Inventory & Unallocated Dark Spend Calculation
  const summary = auditAllResources();
  assert(summary.totalResources >= 10, 'Expected at least 10 audited resources');
  assert(summary.overallComplianceScorePercent >= 0 && summary.overallComplianceScorePercent <= 100, 'Score must be 0-100%');
  assert(summary.totalMonthlySpendUsd > 1000, 'Total monthly spend must exceed $1000');
  assert(summary.unallocatedSpendUsd > 0, 'Unallocated spend must be greater than 0');
  assert(summary.unallocatedSpendUsd <= summary.totalMonthlySpendUsd, 'Unallocated spend cannot exceed total spend');
  assert(summary.compliantCount + summary.nonCompliantCount === summary.totalResources, 'Counts must sum to total resources');
  assert(summary.ghostResourcesCount >= 2, 'Must detect at least 2 ghost resources');
  console.log('    ✓ FinOps dark spend & governance score percentage verified');

  // 4. Validate Terraform & CLI Remediation Playbooks
  const patches = generateRemediationPatches(summary.resources);
  assert(patches.rootModuleDefaultTagsHcl.includes('default_tags'), 'Terraform HCL must include default_tags');
  assert(patches.rootModuleDefaultTagsHcl.includes('CostCenter'), 'Terraform HCL must include CostCenter');
  assert(patches.gitDiffPatch.includes('diff --git'), 'Git diff patch must have valid diff header');
  assert(patches.gitDiffPatch.includes('+  default_tags {'), 'Git diff patch must add default_tags block');
  assert(patches.bashCliScript.startsWith('#!/usr/bin/env bash'), 'Bash script must start with shebang');
  assert(patches.bashCliScript.includes('aws ec2 create-tags'), 'Bash script must include aws ec2 create-tags');
  console.log('    ✓ Terraform default_tags HCL, Git diff PR, and CLI scripts validated');

  console.log('  ✅ Cost Allocation Tags Hygiene & Enforcement tests passed successfully!\n');
}
