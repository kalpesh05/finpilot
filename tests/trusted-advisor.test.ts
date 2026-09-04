import {
  getTrustedAdvisorSummary,
  filterAdvisorChecks,
  MOCK_TRUSTED_ADVISOR_CHECKS,
  SERVICE_QUOTAS_INVENTORY,
} from '../src/lib/trusted-advisor/advisor-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runTrustedAdvisorTests() {
  console.log('  🧪 Running AWS Trusted Advisor & Service Quota Tests...');

  // 1. Validate 5-Pillar Check Inventory & Health Scoring
  const enterpriseSummary = getTrustedAdvisorSummary('business_enterprise');
  assert(enterpriseSummary.totalChecksEvaluated === 15, 'Expected 15 comprehensive Trusted Advisor checks');
  assert(enterpriseSummary.checksError >= 3, 'Must detect at least 3 critical action items');
  assert(enterpriseSummary.checksWarning >= 8, 'Must detect at least 8 warning checks');
  assert(enterpriseSummary.checksPassed >= 2, 'Must have at least 2 passing checks');
  assert(enterpriseSummary.overallScore >= 60 && enterpriseSummary.overallScore <= 95, 'Health score must be between 60 and 95');

  // Verify Recoverable Cost Savings ($412 + $184 + $14.40 + $128 = $738.40/mo)
  assert(Math.abs(enterpriseSummary.totalPotentialSavingsUsd - 738.4) < 0.01, 'Total potential savings must equal $738.40/mo');
  console.log('    ✓ 5-pillar check inventory, health score, and recoverable cost math verified');

  // 2. Validate Pillar Distribution
  const pillars = enterpriseSummary.pillars;
  assert(pillars.cost_optimizing.total === 4, 'Cost optimization pillar must have 4 checks');
  assert(pillars.security.total === 4, 'Security pillar must have 4 checks');
  assert(pillars.fault_tolerance.total === 3, 'Fault tolerance pillar must have 3 checks');
  assert(pillars.performance.total === 2, 'Performance pillar must have 2 checks');
  assert(pillars.service_limits.total === 2, 'Service limits pillar must have 2 checks');
  console.log('    ✓ 5-pillar category distributions and pass/warning/error ratios verified');

  // 3. Validate Specific High-Impact Security & Reliability Checks
  const openPortCheck = enterpriseSummary.checks.find((c) => c.id === 'ta-sec-sg-open-ports');
  assert(!!openPortCheck, 'Unrestricted security group check must exist');
  assert(openPortCheck!.status === 'error', 'Open port 22/5432 must be flagged as error');
  assert(openPortCheck!.flaggedResources.length === 2, 'Must flag 2 security groups');

  const multiAzCheck = enterpriseSummary.checks.find((c) => c.id === 'ta-ft-rds-multi-az');
  assert(!!multiAzCheck, 'RDS Multi-AZ check must exist');
  assert(multiAzCheck!.status === 'error', 'Single-AZ production DB must be flagged as error');

  const s3PublicCheck = enterpriseSummary.checks.find((c) => c.id === 'ta-sec-s3-public-bucket');
  assert(!!s3PublicCheck && s3PublicCheck!.status === 'error', 'Public S3 bucket must be flagged as error');
  console.log('    ✓ Security group port 22, RDS Single-AZ, and public S3 bucket alerts verified');

  // 4. Validate Support-Tier Detection & Graceful Fallback (PRD §6 & §8)
  assert(enterpriseSummary.supportTier.tier === 'business_enterprise', 'Must report business_enterprise tier');
  assert(enterpriseSummary.supportTier.fullChecksAvailable === true, 'Enterprise tier must have full checks');

  const basicSummary = getTrustedAdvisorSummary('basic_developer');
  assert(basicSummary.supportTier.tier === 'basic_developer', 'Must report basic_developer tier');
  assert(basicSummary.supportTier.fullChecksAvailable === false, 'Basic tier must restrict advanced checks');
  assert(basicSummary.supportTier.note.includes('Basic/Developer Support'), 'Must explain support tier limitation');
  console.log('    ✓ Support-tier detection (Enterprise vs Basic) & graceful fallback verified');

  // 5. Validate Service Quota Exhaustion Radar
  assert(enterpriseSummary.serviceQuotas.length === 5, 'Must monitor 5 critical AWS service quotas');
  assert(enterpriseSummary.quotasAtRiskCount >= 2, 'Must flag at least 2 quotas approaching limits');

  const ec2Quota = enterpriseSummary.serviceQuotas.find((q) => q.quotaCode === 'L-1216C47A');
  assert(!!ec2Quota, 'EC2 Standard vCPU quota must exist');
  assert(ec2Quota!.currentValue === 58 && ec2Quota!.limitValue === 64, 'vCPU usage must be 58/64');
  assert(ec2Quota!.utilizationPercent === 90.6, 'vCPU utilization must be 90.6%');
  assert(ec2Quota!.status === 'critical', 'vCPU quota > 90% must be flagged as critical');
  assert(ec2Quota!.cliIncreaseCommand.includes('request-service-quota-increase'), 'Must provide increase CLI command');

  const eipQuota = enterpriseSummary.serviceQuotas.find((q) => q.quotaCode === 'L-0263D0A3');
  assert(!!eipQuota && eipQuota!.status === 'approaching_limit', 'EIP quota at 80% must be approaching limit');
  console.log('    ✓ Service Quota utilization radar and automated increase commands verified');

  // 6. Validate Check Filtering and CLI Remediation Playbooks
  const costOnly = filterAdvisorChecks({ category: 'cost_optimizing' });
  assert(costOnly.length === 4, 'Cost category filter must return 4 checks');

  const errorsOnly = filterAdvisorChecks({ status: 'error' });
  assert(errorsOnly.length >= 3, 'Status error filter must return error checks');
  for (const c of errorsOnly) {
    assert(c.status === 'error', 'All filtered checks must be error status');
    assert(!!c.remediationPlaybook.cliSnippet, `Check ${c.id} must provide CLI remediation playbook`);
  }
  console.log('    ✓ Dynamic check filtering and 1-click CLI remediation playbooks verified');

  console.log('  ✅ AWS Trusted Advisor & Service Quota tests passed successfully!\n');
}
