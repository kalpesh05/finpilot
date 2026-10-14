import { generateDevOpsInsights, DevOpsEvaluationInput } from '../src/lib/aws/devops-engine';

export async function runDevOpsEngineTests() {
  console.log('  🧪 Running Multi-Pillar DevOps Engine & Inventory Tests...');

  const input: DevOpsEvaluationInput = {
    gp2Volumes: [
      { volumeId: 'vol-test-gp2-1', sizeGb: 500, iops: 1500, region: 'us-east-1' },
    ],
    unattachedVolumes: [
      { volumeId: 'vol-orphan-1', sizeGb: 200, region: 'us-east-1' },
    ],
    idleEips: [
      { allocationId: 'eipalloc-123', publicIp: '54.210.1.1', region: 'us-east-1' },
    ],
    rdsInstances: [
      {
        dbInstanceIdentifier: 'prod-main-db',
        instanceClass: 'db.r6g.xlarge',
        engine: 'aurora-postgresql',
        storageType: 'gp3',
        allocatedStorageGb: 500,
        multiAz: false,
        backupRetentionDays: 1,
        region: 'us-east-1',
        environment: 'production',
      },
    ],
    natGateways: [
      {
        natGatewayId: 'nat-999',
        vpcId: 'vpc-main',
        region: 'us-east-1',
        monthlyDataTransferGb: 5000,
        s3EgressGb: 4200,
      },
    ],
    idleLoadBalancers: [
      {
        loadBalancerArn: 'arn:aws:elasticloadbalancing:us-east-1:123:loadbalancer/app/idle-alb/abc',
        name: 'idle-alb',
        type: 'application',
        region: 'us-east-1',
        targetCount: 0,
      },
    ],
    ec2Instances: [
      {
        instanceId: 'i-intel-1',
        instanceName: 'api-server',
        instanceType: 'c5.2xlarge',
        region: 'us-east-1',
        cpuAvgPct: 10,
        memAvgPct: 25,
        isMultiAz: false,
        imdsV1Enabled: true,
        environment: 'production',
      },
    ],
    securityGroupsWithOpenPorts: [
      {
        groupId: 'sg-open-ssh',
        groupName: 'wide-open-admin',
        openPort: 22,
        protocol: 'tcp',
        vpcId: 'vpc-main',
      },
    ],
    cloudWatchLogGroupsNeverExpire: [
      {
        logGroupName: '/aws/eks/prod/cluster',
        storedBytesGb: 150,
        region: 'us-east-1',
      },
    ],
    s3BucketsWithoutLifecycle: [
      {
        bucketName: 'customer-data-lake',
        sizeGb: 2000,
        region: 'us-east-1',
        incompleteMultipartGb: 350,
      },
    ],
    lambdaFunctions: [
      {
        functionName: 'report-builder',
        memoryMb: 1024,
        maxMemoryUsedMb: 150,
        architecture: 'x86_64',
        region: 'us-east-1',
      },
    ],
  };

  const insights = generateDevOpsInsights(input);

  // Assertions
  if (insights.length < 8) {
    throw new Error(`Expected at least 8 DevOps insights across pillars, got ${insights.length}`);
  }

  // 1. Verify High Availability (Single-AZ production RDS)
  const haInsight = insights.find(i => i.pillar === 'ha_dr' && i.resourceId === 'prod-main-db');
  if (!haInsight) throw new Error('Missing High Availability Multi-AZ insight for prod-main-db');
  if (!haInsight.cliPlaybook.includes('--multi-az')) throw new Error('CLI playbook should contain --multi-az');
  if (!haInsight.terraformPlaybook.includes('multi_az   = true')) throw new Error('Terraform playbook should contain multi_az = true');

  // 2. Verify Security Guardrails (IMDSv2 enforcement)
  const imdsInsight = insights.find(i => i.pillar === 'security_guardrails' && i.resourceId === 'i-intel-1');
  if (!imdsInsight) throw new Error('Missing IMDSv2 security guardrail insight');
  if (!imdsInsight.cliPlaybook.includes('--http-tokens required')) throw new Error('IMDS CLI playbook should enforce http-tokens required');

  // 3. Verify Security Group 0.0.0.0/0 Revocation
  const sgInsight = insights.find(i => i.pillar === 'security_guardrails' && i.resourceId === 'sg-open-ssh');
  if (!sgInsight) throw new Error('Missing Open SSH Security Group insight');
  if (!sgInsight.cliPlaybook.includes('revoke-security-group-ingress')) throw new Error('SG playbook should invoke revoke-security-group-ingress');

  // 4. Verify Networking & Egress (Free S3 VPC Gateway Endpoint)
  const vpcInsight = insights.find(i => i.pillar === 'networking_egress' && i.resourceId === 'nat-999');
  if (!vpcInsight) throw new Error('Missing Free S3 VPC Gateway Endpoint insight');
  if (vpcInsight.estimatedMonthlySavingsUsd <= 0) throw new Error('NAT Gateway S3 bypass should have positive cost savings');

  // 5. Verify Compute Modernization (Graviton3 ARM64 migration)
  const gravitonInsight = insights.find(i => i.pillar === 'compute_modernization' && i.resourceId === 'i-intel-1');
  if (!gravitonInsight) throw new Error('Missing Graviton modernization insight for c5.2xlarge');
  if (!gravitonInsight.terraformPlaybook.includes('c7g.2xlarge')) throw new Error('Terraform should recommend c7g.2xlarge');

  // 6. Verify Observability (CloudWatch 30-day retention)
  const cwInsight = insights.find(i => i.pillar === 'observability');
  if (!cwInsight) throw new Error('Missing CloudWatch log group retention insight');

  // 7. Verify IPv4-to-IPv6 Dual-Stack insight with Procedure, Pros, Performance & 4 Caveats
  const ipv6Insight = insights.find(i => i.resourceType === 'VPC_DUALSTACK_IPV6');
  if (!ipv6Insight) throw new Error('Missing IPv4-to-IPv6 Dual-Stack insight');
  if (!ipv6Insight.procedureSteps || ipv6Insight.procedureSteps.length < 4) {
    throw new Error('IPv6 insight should include step-by-step Dual-Stack procedure');
  }
  if (!ipv6Insight.pros || ipv6Insight.pros.length < 3) {
    throw new Error('IPv6 insight should include pros & performance gains');
  }
  if (!ipv6Insight.consAndCaveats || ipv6Insight.consAndCaveats.length < 4) {
    throw new Error('IPv6 insight should include all 4 production caveats (Dual-Stack, SG/NACLs, public endpoints, BYOIP)');
  }
  if (!ipv6Insight.referenceLinks?.some(r => r.url.includes('opslyft.com/blog/elastic-ip-charges'))) {
    throw new Error('IPv6 insight should include OpsLyft reference citation');
  }
  if (!ipv6Insight.referenceLinks?.some(r => r.url.includes('labs.ripe.net/author/dan-fidler/aws-introduces-charges-for-public-ipv4-use'))) {
    throw new Error('IPv6 insight should include RIPE Labs reference citation');
  }

  // 8. Verify Every insight has playbooks, senior DevOps engineer rationale, pros, and cons/caveats
  for (const ins of insights) {
    if (!ins.cliPlaybook) throw new Error(`Insight ${ins.id} missing cliPlaybook`);
    if (!ins.terraformPlaybook) throw new Error(`Insight ${ins.id} missing terraformPlaybook`);
    if (!ins.consolePlaybook) throw new Error(`Insight ${ins.id} missing consolePlaybook`);
    if (!ins.devopsRationale) throw new Error(`Insight ${ins.id} missing devopsRationale`);
    if (!ins.pros || ins.pros.length === 0) throw new Error(`Insight ${ins.id} missing pros`);
    if (!ins.consAndCaveats || ins.consAndCaveats.length === 0) throw new Error(`Insight ${ins.id} missing consAndCaveats`);
  }

  console.log(`  ✅ Successfully evaluated ${insights.length} comprehensive DevOps suggestions across 6 pillars (including IPv4-to-IPv6 Dual-Stack with procedure, pros & caveats)!`);
}

if (require.main === module) {
  runDevOpsEngineTests().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
