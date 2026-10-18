process.env.NODE_ENV = 'test';

import assert from 'assert';
import { 
  createEbsGp3Patch, 
  createVpcGatewayEndpointPatch, 
  createGravitonModernizerPatch, 
  createDynamoDbOnDemandPatch,
  generateUnifiedDiff 
} from '../src/lib/gitops/hcl-patcher';
import { 
  getGitOpsSummary, 
  generateGitOpsPullRequestCandidates, 
  dispatchPullRequestToGit 
} from '../src/lib/gitops/pr-orchestrator';

export async function runGitOpsPrEngineTests() {
  console.log('\n--- Running Autonomous GitOps Pull Request Engine Tests ---');

  // Test 1: Unified Diff Generator
  console.log('  Testing unified diff generation format...');
  {
    const orig = 'line1\nline2\nline3';
    const mod = 'line1\nmodified2\nline3';
    const diff = generateUnifiedDiff('main.tf', orig, mod);
    assert(diff.includes('--- a/main.tf'), 'Diff must contain a/ header');
    assert(diff.includes('+++ b/main.tf'), 'Diff must contain b/ header');
    assert(diff.includes('-line2'), 'Diff must contain removed line');
    assert(diff.includes('+modified2'), 'Diff must contain added line');
  }

  // Test 2: EBS gp2 -> gp3 HCL Patcher
  console.log('  Testing EBS gp2 -> gp3 HCL Patcher...');
  {
    const patch = createEbsGp3Patch('terraform/storage.tf');
    assert.strictEqual(patch.action, 'modify');
    assert(patch.modifiedCode.includes('type       = "gp3"'), 'Must set type = gp3');
    assert(patch.modifiedCode.includes('throughput = 125'), 'Must add baseline throughput');
    assert(patch.modifiedCode.includes('iops       = 3000'), 'Must add baseline IOPS');
    assert(patch.linesAdded >= 2, 'Must record added lines');
  }

  // Test 3: S3 VPC Gateway Endpoint Patcher
  console.log('  Testing S3 VPC Gateway Endpoint Patcher...');
  {
    const patch = createVpcGatewayEndpointPatch('terraform/vpc.tf');
    assert(patch.modifiedCode.includes('aws_vpc_endpoint'), 'Must declare aws_vpc_endpoint');
    assert(patch.modifiedCode.includes('com.amazonaws.us-east-1.s3'), 'Must point to S3 service name');
    assert(patch.modifiedCode.includes('aws_route_table.private.id'), 'Must associate with private route table');
  }

  // Test 4: Graviton ARM64 Modernizer Patcher
  console.log('  Testing Graviton ARM64 Modernizer Patcher...');
  {
    const sampleHcl = `resource "aws_instance" "app" {\n  instance_type = "t3.large"\n  ami = "ami-old"\n}`;
    const patch = createGravitonModernizerPatch('terraform/ec2.tf', sampleHcl);
    assert(patch.modifiedCode.includes('instance_type = "t4g.large"'), 'Must map t3.large to t4g.large');
    assert(patch.modifiedCode.includes('ami-0c7217cdde317cfec'), 'Must inject official Ubuntu ARM64 AMI');
  }

  // Test 5: DynamoDB On-Demand Patcher
  console.log('  Testing DynamoDB On-Demand Patcher...');
  {
    const patch = createDynamoDbOnDemandPatch('terraform/dynamo.tf');
    assert(patch.modifiedCode.includes('billing_mode   = "PAY_PER_REQUEST"'), 'Must switch to PAY_PER_REQUEST');
    assert(!patch.modifiedCode.includes('read_capacity'), 'Must remove fixed read_capacity');
    assert(!patch.modifiedCode.includes('write_capacity'), 'Must remove fixed write_capacity');
  }

  // Test 6: GitOps PR Orchestrator & Candidate Generation
  console.log('  Testing GitOps Candidate PR Generation...');
  {
    const candidates = await generateGitOpsPullRequestCandidates('tenant-demo-1');
    assert(candidates.length >= 4, `Expected at least 4 candidate PRs, found ${candidates.length}`);
    
    const ebsPr = candidates.find((c) => c.service.includes('EBS'));
    assert(ebsPr, 'EBS candidate PR must exist');
    assert(ebsPr!.monthlySavingsUsd > 100, 'EBS PR must record savings');
    assert.strictEqual(ebsPr!.safetyTier, 'Zero Downtime', 'EBS PR must be Zero Downtime tier');
    assert(ebsPr!.prBodyMarkdown.includes('FinPilot-SafetyHold'), 'PR body must cite pre-flight snapshot hold');

    const vpcPr = candidates.find((c) => c.service.includes('VPC'));
    assert(vpcPr, 'VPC endpoint candidate PR must exist');
    assert(vpcPr!.files[0].unifiedDiff.includes('aws_vpc_endpoint'), 'VPC PR must contain unified diff');
  }

  // Test 7: Dispatching PR to Git Provider
  console.log('  Testing Dispatching PR to Git Provider...');
  {
    const result = await dispatchPullRequestToGit('pr-cand-ebs-gp3-01', 'tenant-demo-1');
    assert.strictEqual(result.success, true, 'Dispatch must return success');
    assert(result.prUrl.includes('/pull/'), 'Dispatch must return a valid PR URL');
    assert.strictEqual(result.branchName, 'finpilot/modernize-ebs-gp3', 'Branch name must match candidate');
    assert.strictEqual(result.commitSha.length, 40, 'Commit SHA must be 40 hex characters');
  }

  console.log('✅ ALL GitOps Pull Request Engine Tests PASSED cleanly!\n');
}

if (process.argv[1]?.includes('gitops-pr-engine')) {
  runGitOpsPrEngineTests().catch((err) => {
    console.error('❌ GitOps PR test failure:', err);
    process.exit(1);
  });
}
