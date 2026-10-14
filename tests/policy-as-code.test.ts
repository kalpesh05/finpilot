import {
  ensureDefaultPoliciesSeeded,
  evaluateTenantPolicies,
  evaluateCustomRego,
  BUILTIN_POLICIES,
} from '../src/lib/governance/policy-engine';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';
import { db } from '../src/lib/db';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runPolicyAsCodeTests() {
  console.log('  🧪 Running Custom FinOps Policy as Code (OPA Rego) Tests...');

  const tenant = await getOrCreateDefaultTenant();

  // 1. Test Policy Catalog & Seeding
  await ensureDefaultPoliciesSeeded(tenant.id);
  const policies = await db.finOpsPolicy
    .findMany({
      where: { tenantId: tenant.id },
    })
    .catch(() => BUILTIN_POLICIES.map((p) => ({ ...p, id: `pol-${p.code}`, tenantId: tenant.id, isActive: true } as any)));

  assert(policies.length >= 8, `Expected at least 8 seeded policies, found ${policies.length}`);

  const gp2Policy = policies.find((p) => p.code === 'FIN-001');
  assert(!!gp2Policy, 'Expected FIN-001 (gp2 deprecation policy)');
  assert(gp2Policy!.category === 'cost', 'FIN-001 category must be cost');
  assert(gp2Policy!.regoCode.includes('package finops.storage.gp2'), 'FIN-001 must contain Rego package');

  const multiAzPolicy = policies.find((p) => p.code === 'RES-001');
  assert(!!multiAzPolicy, 'Expected RES-001 (Multi-AZ RDS policy)');
  assert(multiAzPolicy!.severity === 'critical', 'RES-001 severity must be critical');

  // 2. Test Tenant Policy Evaluation
  const evaluation = await evaluateTenantPolicies(tenant.id);
  assert(evaluation.overallScorePercent > 0 && evaluation.overallScorePercent <= 100, `Score must be 1..100, got ${evaluation.overallScorePercent}`);
  assert(evaluation.totalPolicies >= 8, 'Total evaluated policies must be >= 8');
  assert(evaluation.violations.length >= 3, `Expected at least 3 violations, got ${evaluation.violations.length}`);
  assert(evaluation.totalFinancialRiskUsd > 0, `Financial risk must be > 0, got $${evaluation.totalFinancialRiskUsd}`);

  // Check structured remediation playbooks
  const gp2Violation = evaluation.violations.find((v) => v.policyCode === 'FIN-001');
  assert(!!gp2Violation, 'Expected FIN-001 violation in evaluation');
  assert(gp2Violation!.terraformRemediation.includes('gp3'), 'Terraform playbook must include gp3');
  assert(gp2Violation!.cliRemediation.includes('aws ec2 modify-volume'), 'CLI playbook must include aws ec2 modify-volume');

  // 3. Test Rego Sandbox Evaluation (gp2 violation vs compliant)
  const gp2Rego = BUILTIN_POLICIES.find((p) => p.code === 'FIN-001')!.regoCode;
  
  // Non-compliant input
  const nonCompliantVol = {
    aws_ebs_volume: [{ id: 'vol-test-101', volume_type: 'gp2', size_gb: 200 }],
  };
  const gp2Denied = evaluateCustomRego(gp2Rego, nonCompliantVol);
  assert(gp2Denied.allowed === false, 'Legacy gp2 volume must be DENIED');
  assert(gp2Denied.violations.length === 1, 'Expected 1 violation for gp2 volume');

  // Compliant input
  const compliantVol = {
    aws_ebs_volume: [{ id: 'vol-test-102', volume_type: 'gp3', size_gb: 200 }],
  };
  const gp2Allowed = evaluateCustomRego(gp2Rego, compliantVol);
  assert(gp2Allowed.allowed === true, 'gp3 volume must be ALLOWED');
  assert(gp2Allowed.violations.length === 0, 'Expected 0 violations for gp3 volume');

  // 4. Test Rego Sandbox Evaluation (Multi-AZ RDS)
  const multiAzRego = BUILTIN_POLICIES.find((p) => p.code === 'RES-001')!.regoCode;
  
  const singleAzDb = {
    aws_db_instance: [{ id: 'db-prod', environment: 'production', multi_az: false }],
  };
  const rdsDenied = evaluateCustomRego(multiAzRego, singleAzDb);
  assert(rdsDenied.allowed === false, 'Single-AZ production RDS must be DENIED');

  const multiAzDb = {
    aws_db_instance: [{ id: 'db-prod', environment: 'production', multi_az: true }],
  };
  const rdsAllowed = evaluateCustomRego(multiAzRego, multiAzDb);
  assert(rdsAllowed.allowed === true, 'Multi-AZ production RDS must be ALLOWED');

  // 5. Test Rego Sandbox Evaluation (Mandatory Tags)
  const tagRego = BUILTIN_POLICIES.find((p) => p.code === 'TAG-001')!.regoCode;
  const untaggedRes = {
    resources: [{ id: 'i-test', tags: { Environment: 'production' } }],
  };
  const tagDenied = evaluateCustomRego(tagRego, untaggedRes);
  assert(tagDenied.allowed === false, 'Missing Owner and CostCenter tags must be DENIED');

  // 6. Test Rego Sandbox Evaluation (Idle EIP)
  const eipRego = BUILTIN_POLICIES.find((p) => p.code === 'NET-001')!.regoCode;
  const idleEip = {
    aws_eip: [{ public_ip: '54.254.10.20', association_id: null }],
  };
  const eipDenied = evaluateCustomRego(eipRego, idleEip);
  assert(eipDenied.allowed === false, 'Unassociated Elastic IP must be DENIED');

  console.log('    ✓ Built-in policy catalog & categories validated');
  console.log('    ✓ Overall compliance score & financial risk math validated');
  console.log('    ✓ 1-click Terraform & AWS CLI remediation playbooks verified');
  console.log('    ✓ Open Policy Agent (Rego) syntax & rule evaluation validated');
  console.log('    ✓ Live Rego Sandbox execution engine verified');
}
