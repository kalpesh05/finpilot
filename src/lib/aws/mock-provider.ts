import { db } from '../db';
import { generateDevOpsInsights } from './devops-engine';
import { encryptString, hashExternalId } from '../crypto';

/**
 * Seeds a comprehensive, realistic mock AWS environment representing
 * a mid-market SaaS company spending ~$14,350 / month across 15 core AWS services.
 */
export async function seedDemoDataset(tenantId: string) {
  // Clear old data for tenant
  await db.costDailySnapshot.deleteMany({ where: { tenantId } });
  await db.costForecast.deleteMany({ where: { tenantId } });
  await db.computeRecommendation.deleteMany({ where: { tenantId } });
  await db.budgetCache.deleteMany({ where: { tenantId } });

  // 1. Generate 30 days of daily cost data for top 15 AWS services
  const services = [
    { name: 'Amazon Elastic Compute Cloud - Compute', baseDaily: 145 },
    { name: 'Amazon Relational Database Service', baseDaily: 88 },
    { name: 'Amazon Simple Storage Service', baseDaily: 42 },
    { name: 'EC2 - Other (EBS & Data Transfer)', baseDaily: 65 },
    { name: 'Amazon Elastic Load Balancing', baseDaily: 28 },
    { name: 'Amazon Virtual Private Cloud (NAT Gateway)', baseDaily: 34 },
    { name: 'Amazon ElastiCache', baseDaily: 22 },
    { name: 'Amazon DynamoDB', baseDaily: 18 },
    { name: 'Amazon CloudFront', baseDaily: 16 },
    { name: 'AWS Lambda', baseDaily: 11 },
    { name: 'AmazonCloudWatch', baseDaily: 9 },
    { name: 'Amazon Elastic Kubernetes Service', baseDaily: 14 },
    { name: 'Amazon Route 53', baseDaily: 2.5 },
    { name: 'AWS Backup', baseDaily: 4.8 },
    { name: 'AWS Key Management Service', baseDaily: 1.8 },
    { name: 'Amazon EventBridge', baseDaily: 3.4 },
  ];

  const now = new Date();
  const costRecords = [];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    for (const s of services) {
      // Small realistic random variance (+/- 12%)
      const variance = 1 + (Math.sin(i * 0.4 + s.name.length) * 0.12);
      const amount = Math.round(s.baseDaily * variance * 100) / 100;

      costRecords.push({
        tenantId,
        usageDate: dateStr,
        serviceName: s.name,
        amountUsd: amount,
        unblendedCost: amount,
        currency: 'USD',
      });
    }
  }

  // Insert daily snapshots
  for (const record of costRecords) {
    await db.costDailySnapshot.create({
      data: record,
    });
  }

  // 2. Insert Month-End Cost Forecast
  await db.costForecast.create({
    data: {
      tenantId,
      forecastMonth: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
      meanValue: 14820.5,
      predictionIntervalLower: 14200.0,
      predictionIntervalUpper: 15450.0,
    },
  });

  // 3. Generate Multi-Pillar DevOps Insights across full AWS Service Origin
  const devopsInsights = generateDevOpsInsights({
    gp2Volumes: [
      { volumeId: 'vol-0a7c4f91b82e1d03c', sizeGb: 500, iops: 1500, region: 'us-east-1' },
      { volumeId: 'vol-0f3b89e1a27c4491d', sizeGb: 250, iops: 750, region: 'us-east-1' },
      { volumeId: 'vol-0d8e2a149c57b3201', sizeGb: 1000, iops: 3000, region: 'us-west-2' },
    ],
    unattachedVolumes: [
      { volumeId: 'vol-0e428c9b10a24f8d2', sizeGb: 400, region: 'us-east-1' },
      { volumeId: 'vol-091a7c5b33d82f10a', sizeGb: 150, region: 'us-east-1' },
    ],
    idleEips: [
      { allocationId: 'eipalloc-03c89b7a42f10e', publicIp: '54.210.88.19', region: 'us-east-1' },
      { allocationId: 'eipalloc-07a12d89b33e44', publicIp: '3.92.144.201', region: 'us-east-1' },
    ],
    rdsInstances: [
      {
        dbInstanceIdentifier: 'prod-postgres-main',
        instanceClass: 'db.r6g.xlarge',
        engine: 'aurora-postgresql',
        storageType: 'gp3',
        allocatedStorageGb: 500,
        multiAz: false, // Flagged for High Availability hardening
        backupRetentionDays: 1, // Flagged for PITR backup window
        region: 'us-east-1',
        environment: 'production',
      },
    ],
    natGateways: [
      {
        natGatewayId: 'nat-04a89c2e11f019b8',
        vpcId: 'vpc-0a8b9c1d2e3f',
        region: 'us-east-1',
        monthlyDataTransferGb: 6100,
        s3EgressGb: 4800,
      },
    ],
    idleLoadBalancers: [
      {
        loadBalancerArn: 'arn:aws:elasticloadbalancing:us-east-1:123456789012:loadbalancer/app/staging-pr-402-preview-alb/50dc6c495c0c9188',
        name: 'staging-pr-402-preview-alb',
        type: 'application',
        region: 'us-east-1',
        targetCount: 0,
      },
    ],
    ec2Instances: [
      {
        instanceId: 'i-0c841b9e28f3a9d10',
        instanceName: 'prod-api-worker-01',
        instanceType: 'c5.2xlarge',
        region: 'us-east-1',
        cpuAvgPct: 12.0,
        memAvgPct: 32.0,
        isMultiAz: true,
        asgName: 'prod-api-asg',
        imdsV1Enabled: false,
        environment: 'production',
      },
      {
        instanceId: 'i-077d8a9b44c1209e1',
        instanceName: 'prod-bastion-host',
        instanceType: 't3.medium',
        region: 'us-east-1',
        cpuAvgPct: 3.5,
        memAvgPct: 18.0,
        isMultiAz: false,
        imdsV1Enabled: true, // Flagged for IMDSv2 enforcement
        environment: 'production',
      },
    ],
    securityGroupsWithOpenPorts: [
      {
        groupId: 'sg-01a2b3c4d5e6f7g8',
        groupName: 'allow-admin-ssh-legacy',
        openPort: 22,
        protocol: 'tcp',
        vpcId: 'vpc-0a8b9c1d2e3f',
      },
    ],
    cloudWatchLogGroupsNeverExpire: [
      {
        logGroupName: '/aws/containerinsights/prod-cluster/application',
        storedBytesGb: 160.0,
        region: 'us-east-1',
      },
    ],
    s3BucketsWithoutLifecycle: [
      {
        bucketName: 'saas-prod-customer-uploads',
        sizeGb: 2950,
        region: 'us-east-1',
        incompleteMultipartGb: 420,
      },
    ],
    lambdaFunctions: [
      {
        functionName: 'invoice-pdf-generator',
        memoryMb: 1024,
        maxMemoryUsedMb: 182,
        architecture: 'x86_64',
        region: 'us-east-1',
      },
    ],
    autoScalingGroups: [
      {
        asgName: 'prod-api-asg',
        minSize: 4,
        maxSize: 4,
        desiredCapacity: 4,
        region: 'us-east-1',
        hasDynamicScalingPolicy: false,
        instanceType: 'c5.2xlarge',
        instanceCount: 4,
        monthlySpendUsd: 992.0,
        environment: 'production',
        mixedInstancesPolicyEnabled: false,
      },
    ],
  });

  for (const ins of devopsInsights) {
    const resourcePrefix = ins.resourceType === 'EBS' ? 'volume' : ins.resourceType === 'EC2' ? 'instance' : ins.resourceType === 'RDS' ? 'db' : 'resource';
    await db.computeRecommendation.create({
      data: {
        tenantId,
        resourceType: ins.resourceType,
        resourceArn: `arn:aws:${ins.service.toLowerCase().includes('rds') ? 'rds' : 'ec2'}:us-east-1:123456789012:${resourcePrefix}/${ins.resourceId}`,
        resourceId: ins.resourceId,
        category: ins.category,
        riskLevel: ins.riskLevel,
        currentSpec: JSON.stringify({ resourceId: ins.resourceId, type: ins.resourceType, pillar: ins.pillar }),
        recommendedSpec: JSON.stringify({ action: ins.title, impact: ins.performanceImpact, blastRadius: ins.blastRadius }),
        estimatedMonthlySavingsUsd: ins.estimatedMonthlySavingsUsd,
        findingReason: ins.findingReason,
        cliPlaybook: ins.cliPlaybook,
        terraformPlaybook: ins.terraformPlaybook,
        consolePlaybook: ins.consolePlaybook,
        isActive: true,
      },
    });
  }

  // 4. Ingest Compute Optimizer Recommendations (EC2, Lambda)
  const computeOptimizerItems = [
    {
      resourceType: 'EC2',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:instance/i-0c841b9e28f3a9d10',
      resourceId: 'i-0c841b9e28f3a9d10',
      category: 'rightsizing',
      riskLevel: 'low',
      currentSpec: { instanceType: 'c5.2xlarge', vCpu: 8, ramGb: 16, finding: 'OVER_PROVISIONED' },
      recommendedSpec: { instanceType: 'c6g.xlarge (Graviton)', vCpu: 4, ramGb: 8, performanceScore: 'Identical Throughput' },
      estimatedMonthlySavingsUsd: 146.40,
      findingReason: 'CPU utilization averages < 14% over 30 days. Migrate to AWS Graviton3 (c6g.xlarge) to save 48% with higher single-threaded efficiency.',
      cliPlaybook: `aws ec2 stop-instances --instance-ids i-0c841b9e28f3a9d10\naws ec2 modify-instance-attribute --instance-id i-0c841b9e28f3a9d10 --instance-type "{\\"Value\\": \\"c6g.xlarge\\"}"\naws ec2 start-instances --instance-ids i-0c841b9e28f3a9d10`,
      terraformPlaybook: `resource "aws_instance" "web_worker" {\n  # Rightsized from c5.2xlarge to Graviton c6g.xlarge\n  instance_type = "c6g.xlarge"\n}`,
      consolePlaybook: `1. Open EC2 Console > Instances.\n2. Select i-0c841b9e28f3a9d10 > Stop Instance.\n3. Actions > Instance Settings > Change Instance Type > Select c6g.xlarge.\n4. Start Instance.`,
    },
    {
      resourceType: 'EC2',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:instance/i-091a44e82b7c012ff',
      resourceId: 'i-091a44e82b7c012ff',
      category: 'rightsizing',
      riskLevel: 'low',
      currentSpec: { instanceType: 'r5.xlarge', vCpu: 4, ramGb: 32, finding: 'OVER_PROVISIONED' },
      recommendedSpec: { instanceType: 'r6g.large', vCpu: 2, ramGb: 16, performanceScore: 'No Throttling' },
      estimatedMonthlySavingsUsd: 92.80,
      findingReason: 'Memory consumption never exceeded 42% of 32GB threshold. Downsizing to r6g.large safely absorbs peak loads.',
      cliPlaybook: `aws ec2 stop-instances --instance-ids i-091a44e82b7c012ff\naws ec2 modify-instance-attribute --instance-id i-091a44e82b7c012ff --instance-type "{\\"Value\\": \\"r6g.large\\"}"\naws ec2 start-instances --instance-ids i-091a44e82b7c012ff`,
      terraformPlaybook: `resource "aws_instance" "cache_node" {\n  instance_type = "r6g.large"\n}`,
      consolePlaybook: `1. Open EC2 Console > Instances.\n2. Select i-091a44e82b7c012ff > Actions > Change Instance Type to r6g.large.`,
    },
    {
      resourceType: 'Lambda',
      resourceArn: 'arn:aws:lambda:us-east-1:123456789012:function:invoice-pdf-generator',
      resourceId: 'invoice-pdf-generator',
      category: 'rightsizing',
      riskLevel: 'none',
      currentSpec: { memoryMb: 1024, architecture: 'x86_64' },
      recommendedSpec: { memoryMb: 384, architecture: 'arm64' },
      estimatedMonthlySavingsUsd: 44.50,
      findingReason: 'Max execution memory is 192MB out of 1024MB allocated. Reducing memory and switching to arm64 eliminates billing waste.',
      cliPlaybook: `aws lambda update-function-configuration \\\n  --function-name invoice-pdf-generator \\\n  --memory-size 384 \\\n  --architectures arm64`,
      terraformPlaybook: `resource "aws_lambda_function" "invoice_pdf" {\n  memory_size   = 384\n  architectures = ["arm64"]\n}`,
      consolePlaybook: `1. Open Lambda Console > invoice-pdf-generator.\n2. Configuration > General Configuration > Edit memory to 384MB.\n3. Runtime Architecture > Select arm64 (Graviton) > Save.`,
    },
    {
      resourceType: 'NAT_GATEWAY',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:natgateway/nat-04a89c2e11f019b8',
      resourceId: 'nat-04a89c2e11f019b8',
      category: 'architecture',
      riskLevel: 'none',
      currentSpec: { type: 'NAT Gateway Data Processing', gbPerMonth: 4800 },
      recommendedSpec: { type: 'VPC Gateway Endpoint for S3 & DynamoDB', cost: '$0.00' },
      estimatedMonthlySavingsUsd: 216.00,
      findingReason: 'Over 4.8 TB/month routed through NAT Gateway is internal traffic to Amazon S3. Creating a FREE Gateway VPC Endpoint bypasses NAT processing fees ($0.045/GB).',
      cliPlaybook: `aws ec2 create-vpc-endpoint \\\n  --vpc-id vpc-0a8b9c1d2e3f \\\n  --service-name com.amazonaws.us-east-1.s3 \\\n  --route-table-ids rtb-0123456789abcdef0`,
      terraformPlaybook: `resource "aws_vpc_endpoint" "s3" {\n  vpc_id       = aws_vpc.main.id\n  service_name = "com.amazonaws.us-east-1.s3"\n  route_table_ids = [aws_route_table.private.id]\n}`,
      consolePlaybook: `1. Open VPC Console > Endpoints > Create endpoint.\n2. Service category: AWS services > Select "com.amazonaws.us-east-1.s3" (Type: Gateway).\n3. Select your VPC and private route tables > Create endpoint. (100% Free).`,
    },
  ];

  for (const item of computeOptimizerItems) {
    await db.computeRecommendation.create({
      data: {
        tenantId,
        resourceType: item.resourceType,
        resourceArn: item.resourceArn,
        resourceId: item.resourceId,
        category: item.category,
        riskLevel: item.riskLevel,
        currentSpec: JSON.stringify(item.currentSpec),
        recommendedSpec: JSON.stringify(item.recommendedSpec),
        estimatedMonthlySavingsUsd: item.estimatedMonthlySavingsUsd,
        findingReason: item.findingReason,
        cliPlaybook: item.cliPlaybook,
        terraformPlaybook: item.terraformPlaybook,
        consolePlaybook: item.consolePlaybook,
        isActive: true,
      },
    });
  }

  // 5. Ingest Budgets
  await db.budgetCache.createMany({
    data: [
      {
        tenantId,
        budgetName: 'Monthly Production Total Budget',
        budgetLimit: 15000.0,
        actualSpend: 13980.2,
        forecastedSpend: 14820.5,
        thresholdPercent: 93.2,
        status: 'OK',
      },
      {
        tenantId,
        budgetName: 'NAT Gateway & Data Transfer Cap',
        budgetLimit: 1200.0,
        actualSpend: 1245.0,
        forecastedSpend: 1310.0,
        thresholdPercent: 103.75,
        status: 'ALARM',
      },
    ],
  });

  // Update AWS connection record to active
  const demoExtId = 'ext-demo-tenant-id';
  const extHash = hashExternalId(demoExtId);

  const existingDemo = await db.awsConnection.findFirst({
    where: { tenantId },
  });

  if (existingDemo) {
    await db.awsConnection.update({
      where: { id: existingDemo.id },
      data: {
        connectionStatus: 'active',
        supportTier: 'business_enterprise',
        isDemoMode: true,
        lastVerifiedAt: new Date(),
        lastSyncAt: new Date(),
      },
    });
  } else {
    await db.awsConnection.create({
      data: {
        tenantId,
        accountName: 'Demo AWS Environment',
        awsAccountId: '123456789012',
        roleArn: 'arn:aws:iam::123456789012:role/AwsCostAnalyzerCrossAccountRole',
        externalIdEncrypted: encryptString(demoExtId),
        externalIdHash: extHash,
        connectionStatus: 'active',
        supportTier: 'business_enterprise',
        isDemoMode: true,
        lastVerifiedAt: new Date(),
        lastSyncAt: new Date(),
      },
    });
  }

  // Log demo activation
  await db.platformAuditLog.create({
    data: {
      tenantId,
      action: 'demo_dataset_seeded',
      status: 'success',
      apiEndpoint: 'local:seedDemoDataset',
      initiatedBy: 'user_action',
    },
  });
}
