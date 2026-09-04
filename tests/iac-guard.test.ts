import { analyzeIacPlan, parseIacInput, evaluateFinOpsPolicies } from '../src/lib/devops/iac-analyzer';
import { auditCloudDrift } from '../src/lib/devops/drift-detector';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runIacGuardTests() {
  console.log('  🧪 Running IaC Cost Guard & Drift Radar Tests...');

  // 1. Test Terraform Plan Parsing & Cost Estimation
  const mockPlan = JSON.stringify({
    format_version: '1.2',
    terraform_version: '1.7.5',
    resource_changes: [
      {
        address: 'aws_lb.app_alb',
        type: 'aws_lb',
        name: 'app_alb',
        change: {
          actions: ['create'],
          after: { load_balancer_type: 'application', tags: { Environment: 'production', Project: 'API', Owner: 'DevOps' } },
        },
      },
      {
        address: 'aws_instance.worker_1',
        type: 'aws_instance',
        name: 'worker_1',
        change: {
          actions: ['create'],
          after: {
            instance_type: 't3.medium',
            root_block_device: { volume_size: 30, volume_type: 'gp3' },
            tags: { Environment: 'production', Project: 'API', Owner: 'DevOps' },
          },
        },
      },
      {
        address: 'aws_db_instance.main_db',
        type: 'aws_db_instance',
        name: 'main_db',
        change: {
          actions: ['create'],
          after: {
            instance_class: 'db.t3.medium',
            multi_az: true,
            allocated_storage: 40,
            tags: { Environment: 'production', Project: 'API', Owner: 'DevOps' },
          },
        },
      },
    ],
  });

  const analysis = analyzeIacPlan(mockPlan, 'API Gateway PR #55');
  assert(analysis.toolType === 'terraform', 'Tool type should be terraform');
  assert(analysis.counts.created === 3, `Expected 3 created resources, got ${analysis.counts.created}`);
  assert(analysis.monthlyCostDelta > 100, `Expected monthlyCostDelta > 100, got ${analysis.monthlyCostDelta}`);
  assert(analysis.status === 'passed', `Expected passed status when all tags and specs are valid, got ${analysis.status}`);
  assert(analysis.markdownPrComment.includes('PASSED'), 'PR comment must contain PASSED badge');

  // 2. Test Policy Guard: Legacy GP2 and Missing Tags
  const policyViolatingPlan = JSON.stringify({
    format_version: '1.2',
    resource_changes: [
      {
        address: 'aws_ebs_volume.bad_disk',
        type: 'aws_ebs_volume',
        name: 'bad_disk',
        change: {
          actions: ['create'],
          after: {
            size: 100,
            type: 'gp2', // Triggers FINOPS-001
            tags: {},    // Triggers TAG-001
          },
        },
      },
    ],
  });

  const policyAnalysis = analyzeIacPlan(policyViolatingPlan, 'Faulty Storage PR');
  const gp2Violation = policyAnalysis.violations.find((v) => v.ruleId === 'FINOPS-001');
  const tagViolation = policyAnalysis.violations.find((v) => v.ruleId === 'TAG-001');
  assert(!!gp2Violation, 'Expected FINOPS-001 violation for gp2 storage');
  assert(gp2Violation?.severity === 'critical', 'FINOPS-001 must be critical severity');
  assert(!!tagViolation, 'Expected TAG-001 violation for missing tags');
  assert(policyAnalysis.status === 'blocked', 'Expected blocked status due to critical gp2 violation');

  // 3. Test High-Cost Unapproved Instance Guard (FINOPS-002)
  const runawayGpuPlan = JSON.stringify({
    format_version: '1.2',
    resource_changes: [
      {
        address: 'aws_instance.gpu_monster',
        type: 'aws_instance',
        name: 'gpu_monster',
        change: {
          actions: ['create'],
          after: {
            instance_type: 'p3.2xlarge', // $2,233/mo
            tags: { Environment: 'dev' },
          },
        },
      },
    ],
  });

  const runawayAnalysis = analyzeIacPlan(runawayGpuPlan, 'Unbudgeted ML Cluster');
  const runawayViolation = runawayAnalysis.violations.find((v) => v.ruleId === 'FINOPS-002');
  assert(!!runawayViolation, 'Expected FINOPS-002 violation for runaway instance');
  assert(runawayAnalysis.status === 'blocked', 'Expected blocked status for unapproved $2k+/mo instance');

  // 4. Test Cloud Drift Audit
  const tenant = await getOrCreateDefaultTenant();
  const driftAudit = await auditCloudDrift(tenant.id);
  assert(driftAudit.totalDriftCount > 0, 'Expected at least 1 drift incident detected');
  assert(driftAudit.totalMonthlyLeakageUsd > 0, 'Expected unbudgeted financial leakage > 0');
  
  const incidentWithImport = driftAudit.incidents.find((i) => i.terraformImportCmd.includes('terraform import'));
  assert(!!incidentWithImport, 'Expected valid terraform import command generated');
  assert(!!incidentWithImport?.suggestedHcl, 'Expected valid suggested HCL block');

  console.log('  ✅ IaC Cost Guard & Drift Radar Tests Passed!');
}

if (require.main === module) {
  runIacGuardTests().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
