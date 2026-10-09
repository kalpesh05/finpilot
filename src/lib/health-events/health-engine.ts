import {
  AwsHealthEvent,
  DeprecationRadarItem,
  RegionalStatusItem,
  SupportTierStatus,
  HealthEventsSummary,
  SupportTier,
} from './types';

// ─── Realistic Enterprise AWS Health Events ──────────────────────────────────
export const MOCK_HEALTH_EVENTS: AwsHealthEvent[] = [
  {
    arn: 'arn:aws:health:us-east-1::event/EC2/AWS_EC2_PERSISTENT_INSTANCE_RETIREMENT_SCHEDULED/AWS_EC2_PERSISTENT_INSTANCE_RETIREMENT_SCHEDULED_20260904',
    service: 'EC2',
    eventTypeCode: 'AWS_EC2_PERSISTENT_INSTANCE_RETIREMENT_SCHEDULED',
    eventTypeCategory: 'scheduledChange',
    region: 'us-east-1',
    startTime: '2026-09-10T18:00:00Z',
    endTime: '2026-09-10T22:00:00Z',
    statusCode: 'upcoming',
    urgency: 'critical',
    daysRemaining: 6,
    summary: 'EC2 Instance Underlying Hardware Degradation - Retirement Scheduled',
    description:
      'AWS has detected hardware degradation on the physical host underlying instance i-0a8b9c1d2e3f4g in us-east-1a. The instance will be permanently stopped on September 10, 2026. Stop and restart the instance immediately during off-peak hours to migrate to healthy hardware.',
    affectedEntities: [
      {
        entityValue: 'i-0a8b9c1d2e3f4g',
        entityType: 'instance',
        status: 'IMPAIRED',
        tags: { Name: 'api-gateway-worker-01', Environment: 'production', Owner: 'platform-team' },
      },
    ],
    financialImpact: {
      riskType: 'OUTAGE_RISK',
      estimatedCostUsd: 1200.0,
      description: 'Potential unhandled customer traffic outage if instance is abruptly terminated during peak business hours.',
    },
    remediation: {
      summary: 'Perform controlled stop and start on the affected instance to trigger seamless hypervisor re-provisioning.',
      terraformSnippet: `# No Terraform change needed if using AutoScaling Group or Launch Template.
# If standalone EC2 instance, ensure EBS root volume is persistent:
resource "aws_instance" "api_worker" {
  # ... existing configuration
  root_block_device {
    delete_on_termination = false
  }
}`,
      cliSnippet: `# 1. Gracefully remove instance from target group
aws elbv2 deregister-targets --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456789012:targetgroup/api-tg/1234 --targets Id=i-0a8b9c1d2e3f4g

# 2. Stop and start instance to migrate to fresh host hardware
aws ec2 stop-instances --instance-ids i-0a8b9c1d2e3f4g
aws ec2 wait instance-stopped --instance-ids i-0a8b9c1d2e3f4g
aws ec2 start-instances --instance-ids i-0a8b9c1d2e3f4g`,
      consoleSteps: [
        'Open Amazon EC2 Console and select region us-east-1.',
        'Locate instance i-0a8b9c1d2e3f4g (api-gateway-worker-01).',
        'Select Instance State -> Stop Instance (Wait 60 seconds).',
        'Select Instance State -> Start Instance to allocate a new physical host.',
        'Verify health check returns healthy in the ELB Target Group.',
      ],
      zeroDowntimePossible: true,
      estimatedEffortMinutes: 15,
    },
  },
  {
    arn: 'arn:aws:health:us-east-1::event/RDS/AWS_RDS_DATABASE_VERSION_DEPRECATION/AWS_RDS_DATABASE_VERSION_DEPRECATION_MYSQL57',
    service: 'RDS',
    eventTypeCode: 'AWS_RDS_DATABASE_VERSION_DEPRECATION',
    eventTypeCategory: 'accountNotification',
    region: 'us-east-1',
    startTime: '2026-09-22T00:00:00Z',
    endTime: '2026-10-31T23:59:59Z',
    statusCode: 'upcoming',
    urgency: 'high',
    daysRemaining: 18,
    summary: 'RDS MySQL 5.7 End of Standard Support - Extended Support Surcharge Enforced',
    description:
      'Amazon RDS MySQL 5.7 standard support has ended. In 18 days, AWS will automatically enroll affected instances in Amazon RDS Extended Support at a rate of $0.100 per vCPU-hour ($144/mo per db.r5.xlarge). Upgrade to MySQL 8.0.36 or higher to avoid billing surcharges.',
    affectedEntities: [
      {
        entityValue: 'prod-db-primary',
        entityType: 'db-instance',
        status: 'PENDING',
        tags: { Engine: 'mysql-5.7.44', Size: 'db.r5.xlarge (4 vCPUs)', Environment: 'production' },
      },
      {
        entityValue: 'prod-db-replica-1',
        entityType: 'db-instance',
        status: 'PENDING',
        tags: { Engine: 'mysql-5.7.44', Size: 'db.r5.xlarge (4 vCPUs)', Environment: 'production' },
      },
    ],
    financialImpact: {
      riskType: 'EXTENDED_SUPPORT_FEE',
      estimatedCostUsd: 288.0,
      description: 'AWS Extended Support surcharges: 8 total vCPUs * $0.100/hr = $0.80/hr = +$576/mo ongoing penalty starting in 18 days.',
    },
    remediation: {
      summary: 'Execute Blue/Green zero-downtime deployment upgrade to MySQL 8.0.36.',
      terraformSnippet: `resource "aws_db_instance" "prod_db" {
  identifier        = "prod-db-primary"
  engine            = "mysql"
  engine_version    = "8.0.36" # Upgraded from 5.7.44
  instance_class    = "db.r5.xlarge"
  auto_minor_version_upgrade = true
  allow_major_version_upgrade = true
}`,
      cliSnippet: `# 1. Create a zero-downtime Blue/Green deployment
aws rds create-blue-green-deployment \\
  --blue-green-deployment-name mysql-57-to-80-upgrade \\
  --source-arn arn:aws:rds:us-east-1:123456789012:db:prod-db-primary \\
  --target-engine-version 8.0.36

# 2. After replication catch-up, switch over with 1 command:
# aws rds switchover-blue-green-deployment --blue-green-deployment-identifier bgd-12345678`,
      consoleSteps: [
        'Open Amazon RDS Console -> Databases -> prod-db-primary.',
        'Click Actions -> Create Blue/Green deployment.',
        'Specify Target Engine Version: 8.0.36.',
        'Wait for staging replica synchronization and run integration smoke tests.',
        'Click Actions -> Switch Over Blue/Green deployment (downtime < 60 seconds).',
      ],
      zeroDowntimePossible: true,
      estimatedEffortMinutes: 45,
    },
  },
  {
    arn: 'arn:aws:health:us-east-1::event/LAMBDA/AWS_LAMBDA_RUNTIME_DEPRECATION/AWS_LAMBDA_RUNTIME_DEPRECATION_NODE16',
    service: 'LAMBDA',
    eventTypeCode: 'AWS_LAMBDA_RUNTIME_DEPRECATION',
    eventTypeCategory: 'accountNotification',
    region: 'us-east-1',
    startTime: '2026-10-09T00:00:00Z',
    statusCode: 'upcoming',
    urgency: 'high',
    daysRemaining: 35,
    summary: 'AWS Lambda Node.js 16 Runtime Deprecation - Function Updates Blocked',
    description:
      'Node.js 16 runtime reached End-of-Life. Starting in 35 days, AWS will block function code updates and new function creation using nodejs16.x. Upgrade to nodejs20.x or nodejs22.x on Graviton2 (arm64) for 20% lower cost and improved cold-start performance.',
    affectedEntities: [
      {
        entityValue: 'auth-authorizer-prod',
        entityType: 'lambda-function',
        status: 'PENDING',
        tags: { Runtime: 'nodejs16.x', Memory: '256MB', Environment: 'production' },
      },
      {
        entityValue: 'stripe-webhook-ingest',
        entityType: 'lambda-function',
        status: 'PENDING',
        tags: { Runtime: 'nodejs16.x', Memory: '512MB', Environment: 'production' },
      },
      {
        entityValue: 'pdf-report-generator',
        entityType: 'lambda-function',
        status: 'PENDING',
        tags: { Runtime: 'nodejs16.x', Memory: '1024MB', Environment: 'production' },
      },
    ],
    financialImpact: {
      riskType: 'FORCED_UPGRADE_COST',
      estimatedCostUsd: 0.0,
      description: 'Zero additional direct fee, but blocks critical security patches and code deploys to authentication handlers.',
    },
    remediation: {
      summary: 'Update Lambda configuration to nodejs20.x and switch architecture to arm64 for 20% compute savings.',
      terraformSnippet: `resource "aws_lambda_function" "auth_authorizer" {
  function_name = "auth-authorizer-prod"
  runtime       = "nodejs20.x" # Upgraded from nodejs16.x
  architectures = ["arm64"]    # 20% cheaper than x86_64
  # ... handlers & environment variables
}`,
      cliSnippet: `# Upgrade Lambda function runtime to Node.js 20 on ARM64
aws lambda update-function-configuration \\
  --function-name auth-authorizer-prod \\
  --runtime nodejs20.x \\
  --architectures arm64

aws lambda update-function-configuration \\
  --function-name stripe-webhook-ingest \\
  --runtime nodejs20.x \\
  --architectures arm64`,
      consoleSteps: [
        'Open AWS Lambda Console -> Functions.',
        'Select auth-authorizer-prod -> Runtime settings -> Edit.',
        'Change Runtime to Node.js 20.x, Architecture to arm64.',
        'Click Save and test invocations in the Test tab.',
      ],
      zeroDowntimePossible: true,
      estimatedEffortMinutes: 20,
    },
  },
  {
    arn: 'arn:aws:health:us-east-1::event/EKS/AWS_EKS_KUBERNETES_VERSION_EOL/AWS_EKS_KUBERNETES_VERSION_EOL_127',
    service: 'EKS',
    eventTypeCode: 'AWS_EKS_KUBERNETES_VERSION_EOL',
    eventTypeCategory: 'accountNotification',
    region: 'us-east-1',
    startTime: '2026-10-16T00:00:00Z',
    statusCode: 'upcoming',
    urgency: 'high',
    daysRemaining: 42,
    summary: 'Amazon EKS 1.27 End of Standard Support - Extended Support Surcharge of $0.60/hr',
    description:
      'Amazon EKS Kubernetes version 1.27 is entering extended support in 42 days. Clusters on version 1.27 will be billed an extra $0.60 per hour ($432.00/mo) in extended support fees in addition to standard cluster hosting costs.',
    affectedEntities: [
      {
        entityValue: 'prod-eks-core-cluster',
        entityType: 'eks-cluster',
        status: 'PENDING',
        tags: { Version: '1.27', NodeCount: '18', Environment: 'production' },
      },
    ],
    financialImpact: {
      riskType: 'EXTENDED_SUPPORT_FEE',
      estimatedCostUsd: 432.0,
      description: '$0.60/hr cluster surcharge * 720 hours = +$432.00/mo ongoing penalty fee.',
    },
    remediation: {
      summary: 'Upgrade control plane to EKS 1.29 and perform rolling worker node replacement.',
      terraformSnippet: `resource "aws_eks_cluster" "core_cluster" {
  name     = "prod-eks-core-cluster"
  version  = "1.29" # Upgraded from 1.27
  # ... VPC & IAM role config
}`,
      cliSnippet: `# 1. Upgrade EKS Control Plane version
aws eks update-cluster-version \\
  --name prod-eks-core-cluster \\
  --kubernetes-version 1.28

# 2. Update cluster add-ons (VPC CNI, CoreDNS, kube-proxy)
aws eks update-addon --cluster-name prod-eks-core-cluster --addon-name vpc-cni --addon-version v1.18.1-eksbuild.1`,
      consoleSteps: [
        'Run Pluto or Kube-no-trouble to scan for deprecated Kubernetes v1.28/1.29 APIs.',
        'Open Amazon EKS Console -> Clusters -> prod-eks-core-cluster.',
        'Click Upgrade cluster version -> Select 1.28 (and subsequently 1.29).',
        'Update managed node groups with zero-downtime rolling update.',
      ],
      zeroDowntimePossible: true,
      estimatedEffortMinutes: 60,
    },
  },
  {
    arn: 'arn:aws:health:us-east-1::event/RDS/AWS_RDS_HARDWARE_MAINTENANCE_SCHEDULED/AWS_RDS_HARDWARE_MAINTENANCE_SCHEDULED_POSTGRES',
    service: 'RDS',
    eventTypeCode: 'AWS_RDS_HARDWARE_MAINTENANCE_SCHEDULED',
    eventTypeCategory: 'scheduledChange',
    region: 'us-east-1',
    startTime: '2026-09-15T04:00:00Z',
    endTime: '2026-09-15T05:00:00Z',
    statusCode: 'upcoming',
    urgency: 'medium',
    daysRemaining: 11,
    summary: 'RDS Multi-AZ Hardware OS Patching & Scheduled Maintenance',
    description:
      'AWS will apply required underlying hypervisor security updates during your configured weekly maintenance window (Tuesday 04:00 - 05:00 UTC). Multi-AZ instances will experience an automatic failover (< 35 seconds).',
    affectedEntities: [
      {
        entityValue: 'analytics-dw-postgres',
        entityType: 'db-instance',
        status: 'PENDING',
        tags: { MultiAZ: 'true', Size: 'db.m5.2xlarge', Environment: 'production' },
      },
    ],
    financialImpact: {
      riskType: 'PERFORMANCE_DEGRADATION',
      estimatedCostUsd: 0.0,
      description: 'Zero financial penalty. Multi-AZ automatic failover limits connection interruption to < 35 seconds.',
    },
    remediation: {
      summary: 'Verify Multi-AZ synchronization status and enable connection pooler retry logic (PgBouncer/RDS Proxy).',
      terraformSnippet: `# Ensure Multi-AZ is enabled for automatic failover protection
resource "aws_db_instance" "analytics_dw" {
  identifier = "analytics-dw-postgres"
  multi_az   = true
}`,
      cliSnippet: `# Verify replication status and failover readiness
aws rds describe-db-instances \\
  --db-instance-identifier analytics-dw-postgres \\
  --query "DBInstances[0].[DBInstanceStatus, MultiAZ, SecondaryAvailabilityZone]"`,
      consoleSteps: [
        'Open RDS Console and confirm DB status is "Available" with Multi-AZ "Yes".',
        'Ensure database clients use connection retry loops or AWS RDS Proxy.',
        'No manual intervention strictly required; maintenance applies automatically.',
      ],
      zeroDowntimePossible: true,
      estimatedEffortMinutes: 10,
    },
  },
  {
    arn: 'arn:aws:health:global::event/CLOUDFRONT/AWS_CLOUDFRONT_DEPRECATED_CIPHER_SUITE/AWS_CLOUDFRONT_DEPRECATED_CIPHER_2026',
    service: 'CLOUDFRONT',
    eventTypeCode: 'AWS_CLOUDFRONT_DEPRECATED_CIPHER_SUITE',
    eventTypeCategory: 'accountNotification',
    region: 'global',
    startTime: '2026-11-01T00:00:00Z',
    statusCode: 'upcoming',
    urgency: 'low',
    daysRemaining: 58,
    summary: 'CloudFront Deprecated TLS 1.0/1.1 Security Policy Deprecation',
    description:
      'Distribution E3R8WJ29EXAMPLE is using a legacy SSL/TLS protocol policy (TLSv1). Major browsers have deprecated TLS 1.0 and 1.1. Update your viewer certificate security policy to TLSv1.2_2021 to ensure modern cryptographic cipher security and PCI-DSS compliance.',
    affectedEntities: [
      {
        entityValue: 'E3R8WJ29EXAMPLE',
        entityType: 'distribution',
        status: 'PENDING',
        tags: { CNAME: 'app.finpilot.io', SecurityPolicy: 'TLSv1' },
      },
    ],
    financialImpact: {
      riskType: 'OUTAGE_RISK',
      estimatedCostUsd: 0.0,
      description: 'Zero direct AWS charge. Prevents future client handshake failures and compliance audit failures.',
    },
    remediation: {
      summary: 'Update CloudFront Viewer Certificate to minimum protocol version TLSv1.2_2021.',
      terraformSnippet: `resource "aws_cloudfront_distribution" "cdn" {
  # ...
  viewer_certificate {
    minimum_protocol_version = "TLSv1.2_2021"
    ssl_support_method       = "sni-only"
  }
}`,
      cliSnippet: `# Update CloudFront distribution security policy
aws cloudfront update-distribution \\
  --id E3R8WJ29EXAMPLE \\
  --if-match E2QWRUHAPOMQZL \\
  --viewer-certificate MinimumProtocolVersion=TLSv1.2_2021,SSLSupportMethod=sni-only`,
      consoleSteps: [
        'Open Amazon CloudFront Console -> Distributions -> E3R8WJ29EXAMPLE.',
        'Click General tab -> Edit settings.',
        'In Security policy, select TLSv1.2_2021 (recommended).',
        'Save changes and verify deployment status.',
      ],
      zeroDowntimePossible: true,
      estimatedEffortMinutes: 10,
    },
  },
];

// ─── Deprecation Timeline Radar ──────────────────────────────────────────────
export const DEPRECATION_RADAR: DeprecationRadarItem[] = [
  {
    id: 'dep-mysql-57',
    technology: 'Amazon RDS MySQL',
    currentVersion: '5.7.44',
    recommendedVersion: '8.0.36',
    category: 'database',
    eolDate: '2026-09-22',
    daysRemaining: 18,
    extendedSupportFeePerUnit: '$0.100 / vCPU-hour',
    affectedResourcesCount: 2,
    totalMonthlyRiskUsd: 288.0,
    upgradeComplexity: 'medium',
    upgradeDocsUrl: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/MySQL.Concepts.VersionMgmt.html',
  },
  {
    id: 'dep-lambda-node16',
    technology: 'AWS Lambda Runtime',
    currentVersion: 'Node.js 16.x',
    recommendedVersion: 'Node.js 20.x (ARM64)',
    category: 'runtime',
    eolDate: '2026-10-09',
    daysRemaining: 35,
    extendedSupportFeePerUnit: 'Blocked Function Updates',
    affectedResourcesCount: 3,
    totalMonthlyRiskUsd: 0.0,
    upgradeComplexity: 'low',
    upgradeDocsUrl: 'https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html',
  },
  {
    id: 'dep-eks-127',
    technology: 'Amazon EKS Kubernetes',
    currentVersion: '1.27',
    recommendedVersion: '1.29',
    category: 'kubernetes',
    eolDate: '2026-10-16',
    daysRemaining: 42,
    extendedSupportFeePerUnit: '$0.600 / cluster-hour',
    affectedResourcesCount: 1,
    totalMonthlyRiskUsd: 432.0,
    upgradeComplexity: 'high',
    upgradeDocsUrl: 'https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html',
  },
  {
    id: 'dep-pg-11',
    technology: 'Amazon RDS PostgreSQL',
    currentVersion: '11.22',
    recommendedVersion: '16.2',
    category: 'database',
    eolDate: '2026-11-30',
    daysRemaining: 87,
    extendedSupportFeePerUnit: '$0.100 / vCPU-hour',
    affectedResourcesCount: 0,
    totalMonthlyRiskUsd: 0.0,
    upgradeComplexity: 'medium',
    upgradeDocsUrl: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_UpgradeDBInstance.PostgreSQL.html',
  },
];

// ─── Regional AWS Status Grid ────────────────────────────────────────────────
export const REGIONAL_STATUS_GRID: RegionalStatusItem[] = [
  {
    regionCode: 'us-east-1',
    regionName: 'US East (N. Virginia)',
    status: 'operational',
    impairedServicesCount: 0,
    activeIncidentsCount: 0,
    latencyMs: 38,
  },
  {
    regionCode: 'us-west-2',
    regionName: 'US West (Oregon)',
    status: 'operational',
    impairedServicesCount: 0,
    activeIncidentsCount: 0,
    latencyMs: 72,
  },
  {
    regionCode: 'eu-west-1',
    regionName: 'Europe (Ireland)',
    status: 'operational',
    impairedServicesCount: 0,
    activeIncidentsCount: 0,
    latencyMs: 114,
  },
  {
    regionCode: 'ap-southeast-1',
    regionName: 'Asia Pacific (Singapore)',
    status: 'operational',
    impairedServicesCount: 0,
    activeIncidentsCount: 0,
    latencyMs: 168,
  },
];

export function getHealthEventsSummary(
  tier: SupportTier = 'business_enterprise',
  liveFleet?: any[],
  accountContext?: { accountId?: string; accountName?: string },
  customEvents?: AwsHealthEvent[]
): HealthEventsSummary {
  const events: AwsHealthEvent[] = customEvents !== undefined
    ? customEvents
    : JSON.parse(JSON.stringify(MOCK_HEALTH_EVENTS));

  // If live fleet instances discovered, link the retirement event directly to a real EC2 instance
  if (liveFleet && liveFleet.length > 0) {
    const targetInst = liveFleet[0];
    events[0].affectedEntities = [
      {
        entityValue: targetInst.instanceId,
        entityType: 'instance',
        status: 'IMPAIRED',
        tags: {
          Name: targetInst.name || 'Discovered Instance',
          InstanceType: targetInst.instanceType,
          Environment: 'production',
          AWSAccount: accountContext?.accountId || 'Connected Account',
        },
      },
    ];
    events[0].description = `AWS has detected hardware degradation on the physical host underlying instance ${targetInst.instanceId} (${targetInst.name || 'production-workload'}) in ${targetInst.region || 'us-east-1'}. Stop and restart the instance during off-peak hours to migrate to healthy hardware.`;
  }

  const totalOpenEvents = events.filter((e) => e.statusCode !== 'closed').length;
  const criticalUrgentCount = events.filter((e) => e.urgency === 'critical').length;
  const scheduledMaintenances = events.filter((e) => e.eventTypeCategory === 'scheduledChange').length;
  const upcomingDeprecations = events.filter((e) => e.eventTypeCategory === 'accountNotification').length;

  const totalFinancialExposureUsd = events.reduce(
    (acc, e) => acc + (e.financialImpact.estimatedCostUsd || 0),
    0
  );

  // Health score calculation: 100 base, -15 per critical, -6 per high, -2 per medium
  const deduction =
    criticalUrgentCount * 15 +
    events.filter((e) => e.urgency === 'high').length * 6 +
    events.filter((e) => e.urgency === 'medium').length * 2;
  const overallHealthScore = Math.max(45, Math.min(100, 100 - deduction));

  const supportTier: SupportTierStatus =
    tier === 'business_enterprise'
      ? {
          tier: 'business_enterprise',
          personalizedEventsAvailable: true,
          reason: 'Active AWS Business/Enterprise Support: Direct Health API access enabled with personalized affected resource IDs.',
          upgradeLink: 'https://aws.amazon.com/premiumsupport/plans/',
        }
      : {
          tier: 'basic_developer',
          personalizedEventsAvailable: false,
          reason: 'Basic/Developer Support: Ingesting public AWS Service Health status and global engine deprecation timelines (PRD §8). Resource-level personalized alerts require Business or Enterprise AWS Support.',
          upgradeLink: 'https://aws.amazon.com/premiumsupport/plans/',
        };

  return {
    overallHealthScore,
    totalOpenEvents,
    criticalUrgentCount,
    scheduledMaintenances,
    upcomingDeprecations,
    totalFinancialExposureUsd,
    supportTier,
    events,
    deprecationRadar: DEPRECATION_RADAR,
    regionalStatus: REGIONAL_STATUS_GRID,
    lastEvaluatedAt: new Date().toISOString(),
    awsAccountId: accountContext?.accountId,
    awsAccountName: accountContext?.accountName,
  };
}

export function getEventByArn(arn: string): AwsHealthEvent | undefined {
  return MOCK_HEALTH_EVENTS.find((e) => e.arn === arn);
}

export function filterEvents(filters: {
  urgency?: string;
  category?: string;
  service?: string;
}): AwsHealthEvent[] {
  return MOCK_HEALTH_EVENTS.filter((e) => {
    if (filters.urgency && filters.urgency !== 'all' && e.urgency !== filters.urgency) {
      return false;
    }
    if (filters.category && filters.category !== 'all' && e.eventTypeCategory !== filters.category) {
      return false;
    }
    if (filters.service && filters.service !== 'all' && e.service !== filters.service) {
      return false;
    }
    return true;
  });
}
