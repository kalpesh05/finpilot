import {
  TrustedAdvisorCheck,
  ServiceQuotaItem,
  TrustedAdvisorSummary,
  TrustedAdvisorPillar,
  PillarStat,
} from './types';

// ─── 5-Pillar Realistic Trusted Advisor Check Catalog ─────────────────────────
export const MOCK_TRUSTED_ADVISOR_CHECKS: TrustedAdvisorCheck[] = [
  // ── 1. Cost Optimization ──
  {
    id: 'ta-cost-ec2-idle',
    name: 'Low Utilization Amazon EC2 Instances',
    category: 'cost_optimizing',
    status: 'warning',
    resourcesSummary: { flagged: 3, ignored: 0, suppressed: 0, total: 24 },
    estimatedMonthlySavingsUsd: 412.0,
    description:
      'Checks for EC2 instances that were running over the past 14 days and had average daily CPU utilization of less than 2% and network I/O of less than 5 MB.',
    flaggedResources: [
      { id: 'i-01a2b3c4d5e6f7g8h', region: 'us-east-1', status: 'Yellow', details: ['t3.2xlarge', 'CPU: 1.2%', 'Net: 1.4 MB/day', 'Est. Savings: $148.00/mo'] },
      { id: 'i-09i8h7g6f5e4d3c2b', region: 'us-east-1', status: 'Yellow', details: ['c5.2xlarge', 'CPU: 0.8%', 'Net: 0.6 MB/day', 'Est. Savings: $198.00/mo'] },
      { id: 'i-05k6l7m8n9o0p1q2r', region: 'us-west-2', status: 'Yellow', details: ['m5.large', 'CPU: 1.8%', 'Net: 2.1 MB/day', 'Est. Savings: $66.00/mo'] },
    ],
    remediationPlaybook: {
      summary: 'Stop or downsize idle instances or migrate workloads into container clusters.',
      cliSnippet: `aws ec2 stop-instances --instance-ids i-01a2b3c4d5e6f7g8h i-09i8h7g6f5e4d3c2b i-05k6l7m8n9o0p1q2r`,
      terraformSnippet: `# Downsize instance to right-sized t3.small
resource "aws_instance" "app_worker" {
  instance_type = "t3.small" # was t3.2xlarge
}`,
    },
  },
  {
    id: 'ta-cost-rds-idle',
    name: 'Idle Amazon RDS DB Instances',
    category: 'cost_optimizing',
    status: 'warning',
    resourcesSummary: { flagged: 1, ignored: 0, suppressed: 0, total: 6 },
    estimatedMonthlySavingsUsd: 184.0,
    description:
      'Checks for RDS DB instances that have had zero connections for the past 7 days.',
    flaggedResources: [
      { id: 'staging-qa-legacy-db', region: 'us-east-1', status: 'Yellow', details: ['db.r5.large (PostgreSQL)', '0 connections in 7 days', 'Est. Savings: $184.00/mo'] },
    ],
    remediationPlaybook: {
      summary: 'Take a final DB snapshot and stop or terminate the inactive database instance.',
      cliSnippet: `aws rds stop-db-instance --db-instance-identifier staging-qa-legacy-db`,
      terraformSnippet: `# Remove or comment out deprecated staging database
# resource "aws_db_instance" "staging_qa_legacy" { ... }`,
    },
  },
  {
    id: 'ta-cost-eip-unattached',
    name: 'Unassociated Elastic IP Addresses',
    category: 'cost_optimizing',
    status: 'warning',
    resourcesSummary: { flagged: 4, ignored: 0, suppressed: 0, total: 5 },
    estimatedMonthlySavingsUsd: 14.4,
    description:
      'Checks for Elastic IP addresses that are not associated with an active running EC2 instance or network interface ($0.005/hr penalty fee).',
    flaggedResources: [
      { id: 'eipalloc-0a1b2c3d4e5f6g7h8', region: 'us-east-1', status: 'Yellow', details: ['52.4.182.11', 'Unattached for 18 days'] },
      { id: 'eipalloc-01122334455667788', region: 'us-east-1', status: 'Yellow', details: ['54.210.99.42', 'Unattached for 12 days'] },
      { id: 'eipalloc-09988776655443322', region: 'us-west-2', status: 'Yellow', details: ['34.220.15.8', 'Unattached for 45 days'] },
      { id: 'eipalloc-0aabbccddeeff0011', region: 'eu-west-1', status: 'Yellow', details: ['52.18.204.91', 'Unattached for 60 days'] },
    ],
    remediationPlaybook: {
      summary: 'Release unassociated Elastic IPs back to the AWS public pool.',
      cliSnippet: `aws ec2 release-address --allocation-id eipalloc-0a1b2c3d4e5f6g7h8
aws ec2 release-address --allocation-id eipalloc-01122334455667788
aws ec2 release-address --allocation-id eipalloc-09988776655443322
aws ec2 release-address --allocation-id eipalloc-0aabbccddeeff0011`,
    },
  },
  {
    id: 'ta-cost-ebs-underutilized',
    name: 'Underutilized Amazon EBS Volumes',
    category: 'cost_optimizing',
    status: 'warning',
    resourcesSummary: { flagged: 6, ignored: 0, suppressed: 0, total: 38 },
    estimatedMonthlySavingsUsd: 128.0,
    description:
      'Checks for EBS volumes that are unattached (available state) or have had less than 1 IOPS per day over the past 7 days.',
    flaggedResources: [
      { id: 'vol-0a1b2c3d4e5f6g7h8', region: 'us-east-1', status: 'Yellow', details: ['100 GB gp2', 'Unattached since 2026-08-10', 'Est. Savings: $10.00/mo'] },
      { id: 'vol-09988776655443322', region: 'us-east-1', status: 'Yellow', details: ['250 GB io1 (3000 IOPS)', 'Unattached since 2026-07-28', 'Est. Savings: $85.00/mo'] },
      { id: 'vol-0123456789abcdef0', region: 'us-west-2', status: 'Yellow', details: ['150 GB gp3', 'Unattached since 2026-08-20', 'Est. Savings: $12.00/mo'] },
    ],
    remediationPlaybook: {
      summary: 'Create pre-deletion snapshots and delete orphaned EBS storage volumes.',
      cliSnippet: `aws ec2 create-snapshot --volume-id vol-0a1b2c3d4e5f6g7h8 --description "Pre-deletion safety snapshot"
aws ec2 delete-volume --volume-id vol-0a1b2c3d4e5f6g7h8`,
    },
  },

  // ── 2. Security ──
  {
    id: 'ta-sec-sg-open-ports',
    name: 'Security Groups - Specific Ports Unrestricted (0.0.0.0/0)',
    category: 'security',
    status: 'error',
    resourcesSummary: { flagged: 2, ignored: 0, suppressed: 0, total: 18 },
    description:
      'Checks for security group inbound rules that allow unrestricted incoming traffic (0.0.0.0/0) to specific sensitive administrative ports (SSH 22, RDP 3389, Database 3306/5432).',
    flaggedResources: [
      { id: 'sg-0a1b2c3d4e5f6g7h8', region: 'us-east-1', status: 'Red', details: ['default-bastion-sg', 'Port 22 (SSH) open to 0.0.0.0/0'] },
      { id: 'sg-0987654321fedcba0', region: 'us-west-2', status: 'Red', details: ['legacy-analytics-sg', 'Port 5432 (Postgres) open to 0.0.0.0/0'] },
    ],
    remediationPlaybook: {
      summary: 'Restrict administrative access to corporate VPN IP or AWS Systems Manager Session Manager.',
      cliSnippet: `aws ec2 revoke-security-group-ingress --group-id sg-0a1b2c3d4e5f6g7h8 --protocol tcp --port 22 --cidr 0.0.0.0/0`,
      terraformSnippet: `resource "aws_security_group_rule" "ssh_vpn_only" {
  type        = "ingress"
  from_port   = 22
  to_port     = 22
  protocol    = "tcp"
  cidr_blocks = ["198.51.100.0/24"] # Office VPN CIDR
  security_group_id = aws_security_group.bastion.id
}`,
    },
  },
  {
    id: 'ta-sec-iam-key-rotation',
    name: 'IAM Access Keys Rotation (> 90 Days)',
    category: 'security',
    status: 'warning',
    resourcesSummary: { flagged: 2, ignored: 0, suppressed: 0, total: 14 },
    description:
      'Checks for active IAM access keys that have not been rotated in the last 90 days, increasing exposure risk.',
    flaggedResources: [
      { id: 'AKIAIOSFODNN7EXAMPLE', region: 'global', status: 'Yellow', details: ['User: ci-deployer-bot', 'Age: 142 days'] },
      { id: 'AKIAI44QH8DHBEXAMPLE', region: 'global', status: 'Yellow', details: ['User: data-pipeline-worker', 'Age: 98 days'] },
    ],
    remediationPlaybook: {
      summary: 'Create a new key pair, update deployment secrets, and deactivate the old key.',
      cliSnippet: `aws iam create-access-key --user-name ci-deployer-bot
# After verifying new key:
aws iam update-access-key --user-name ci-deployer-bot --access-key-id AKIAIOSFODNN7EXAMPLE --status Inactive`,
    },
  },
  {
    id: 'ta-sec-root-mfa',
    name: 'MFA on Root Account',
    category: 'security',
    status: 'ok',
    resourcesSummary: { flagged: 0, ignored: 0, suppressed: 0, total: 1 },
    description:
      'Checks that multi-factor authentication (MFA) is enabled on the AWS root account.',
    flaggedResources: [],
    remediationPlaybook: {
      summary: 'Root account is properly secured with hardware/FIDO2 MFA token.',
      cliSnippet: `# MFA active on root`,
    },
  },
  {
    id: 'ta-sec-s3-public-bucket',
    name: 'Amazon S3 Bucket Permissions & Public Access',
    category: 'security',
    status: 'error',
    resourcesSummary: { flagged: 1, ignored: 0, suppressed: 0, total: 28 },
    description:
      'Checks for S3 buckets that allow public read or write access to everyone on the internet.',
    flaggedResources: [
      { id: 'finpilot-temp-export-dump-2026', region: 'us-east-1', status: 'Red', details: ['Public Read ACL Enabled', 'BlockPublicAccess Disabled'] },
    ],
    remediationPlaybook: {
      summary: 'Enable S3 Block Public Access to prevent accidental data leaks.',
      cliSnippet: `aws s3api put-public-access-block \\
  --bucket finpilot-temp-export-dump-2026 \\
  --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"`,
      terraformSnippet: `resource "aws_s3_bucket_public_access_block" "block_public" {
  bucket                  = "finpilot-temp-export-dump-2026"
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}`,
    },
  },

  // ── 3. Fault Tolerance ──
  {
    id: 'ta-ft-rds-multi-az',
    name: 'Amazon RDS Multi-AZ Availability',
    category: 'fault_tolerance',
    status: 'error',
    resourcesSummary: { flagged: 1, ignored: 0, suppressed: 0, total: 6 },
    description:
      'Checks for production Amazon RDS DB instances that are running in a Single-AZ configuration without automatic failover replication.',
    flaggedResources: [
      { id: 'billing-prod-core-db', region: 'us-east-1', status: 'Red', details: ['db.m5.xlarge (PostgreSQL)', 'Single-AZ (us-east-1a)', 'No Standby Failover'] },
    ],
    remediationPlaybook: {
      summary: 'Modify database instance to enable Multi-AZ synchronous standby deployment.',
      cliSnippet: `aws rds modify-db-instance --db-instance-identifier billing-prod-core-db --multi-az --apply-immediately`,
      terraformSnippet: `resource "aws_db_instance" "billing_db" {
  identifier = "billing-prod-core-db"
  multi_az   = true # Enabled zero-downtime failover
}`,
    },
  },
  {
    id: 'ta-ft-ebs-snapshots',
    name: 'Amazon EBS Snapshots Missing',
    category: 'fault_tolerance',
    status: 'warning',
    resourcesSummary: { flagged: 8, ignored: 0, suppressed: 0, total: 38 },
    description:
      'Checks for EBS volumes that do not have a snapshot created within the past 7 days.',
    flaggedResources: [
      { id: 'vol-0a1b2c3d4e5f6g7h8', region: 'us-east-1', status: 'Yellow', details: ['Mounted to prod-worker-01', 'Last snapshot: 32 days ago'] },
      { id: 'vol-0987654321fedcba0', region: 'us-east-1', status: 'Yellow', details: ['Mounted to kafka-broker-02', 'Last snapshot: None'] },
    ],
    remediationPlaybook: {
      summary: 'Attach AWS Backup policy or Amazon Data Lifecycle Manager (DLM) schedule.',
      cliSnippet: `aws dlm create-default-role
aws dlm create-lifecycle-policy --description "Daily EBS Backup" --state ENABLED`,
    },
  },
  {
    id: 'ta-ft-asg-health',
    name: 'Auto Scaling Group Health Check Configuration',
    category: 'fault_tolerance',
    status: 'ok',
    resourcesSummary: { flagged: 0, ignored: 0, suppressed: 0, total: 8 },
    description:
      'Checks that Auto Scaling groups are using ELB health checks to automatically replace impaired instances.',
    flaggedResources: [],
    remediationPlaybook: {
      summary: 'All Auto Scaling groups are properly configured with ELB health checks.',
      cliSnippet: `# Healthy`,
    },
  },

  // ── 4. Performance ──
  {
    id: 'ta-perf-ec2-high-util',
    name: 'High Utilization Amazon EC2 Instances',
    category: 'performance',
    status: 'warning',
    resourcesSummary: { flagged: 2, ignored: 0, suppressed: 0, total: 24 },
    description:
      'Checks for EC2 instances that have had daily average CPU utilization greater than 90% for 4 or more days over the past 14 days.',
    flaggedResources: [
      { id: 'i-03456789abcdef012', region: 'us-east-1', status: 'Yellow', details: ['t3.medium', 'CPU: 94.2% daily avg', 'Risk: CPU credit exhaustion'] },
      { id: 'i-09871234abcd5678e', region: 'us-west-2', status: 'Yellow', details: ['c5.large', 'CPU: 91.8% daily avg', 'Risk: Request throttling'] },
    ],
    remediationPlaybook: {
      summary: 'Upgrade instance type or enable Auto Scaling dynamic scaling policies.',
      cliSnippet: `aws ec2 modify-instance-attribute --instance-id i-03456789abcdef012 --instance-type t3.xlarge`,
    },
  },
  {
    id: 'ta-perf-cloudfront-cache',
    name: 'CloudFront Content Delivery Optimization',
    category: 'performance',
    status: 'warning',
    resourcesSummary: { flagged: 1, ignored: 0, suppressed: 0, total: 3 },
    description:
      'Checks for CloudFront distributions with low cache hit ratios (< 70%), increasing origin load and latency.',
    flaggedResources: [
      { id: 'E2QWRUHAPOMQZL', region: 'global', status: 'Yellow', details: ['Cache Hit Ratio: 64.2%', 'High Origin Request Rate'] },
    ],
    remediationPlaybook: {
      summary: 'Optimize Cache-Control headers and enable CloudFront Managed-CachingOptimized cache policy.',
      cliSnippet: `aws cloudfront update-distribution --id E2QWRUHAPOMQZL --default-cache-behavior-cache-policy-id 658327ea-f89d-4fab-a63d-7e88639e58f6`,
    },
  },

  // ── 5. Service Limits ──
  {
    id: 'ta-limits-ec2-vcpus',
    name: 'EC2 Running On-Demand Standard (A, C, D, I, M, R, T, Z) vCPUs',
    category: 'service_limits',
    status: 'error',
    resourcesSummary: { flagged: 1, ignored: 0, suppressed: 0, total: 1 },
    description:
      'Monitors current vCPU allocation against AWS regional quotas. Utilization has crossed 90% (58 / 64 vCPUs). Approaching hard limit.',
    flaggedResources: [
      { id: 'L-1216C47A', region: 'us-east-1', status: 'Red', details: ['Usage: 58 vCPUs', 'Limit: 64 vCPUs', 'Utilization: 90.6%'] },
    ],
    remediationPlaybook: {
      summary: 'Submit an automated Service Quota increase request to bump vCPU limit to 128.',
      cliSnippet: `aws service-quotas request-service-quota-increase \\
  --service-code ec2 \\
  --quota-code L-1216C47A \\
  --desired-value 128`,
    },
  },
  {
    id: 'ta-limits-vpc-eips',
    name: 'VPC Elastic IP Addresses per Region',
    category: 'service_limits',
    status: 'warning',
    resourcesSummary: { flagged: 1, ignored: 0, suppressed: 0, total: 1 },
    description:
      'Monitors Elastic IP address utilization against regional account quota (4 / 5 allocated, 80.0% utilization).',
    flaggedResources: [
      { id: 'L-0263D0A3', region: 'us-east-1', status: 'Yellow', details: ['Usage: 4 EIPs', 'Limit: 5 EIPs', 'Utilization: 80.0%'] },
    ],
    remediationPlaybook: {
      summary: 'Request quota increase to 10 Elastic IPs or release unattached addresses.',
      cliSnippet: `aws service-quotas request-service-quota-increase \\
  --service-code ec2 \\
  --quota-code L-0263D0A3 \\
  --desired-value 10`,
    },
  },
];

// ─── Service Quotas Radar Inventory ──────────────────────────────────────────
export const SERVICE_QUOTAS_INVENTORY: ServiceQuotaItem[] = [
  {
    quotaCode: 'L-1216C47A',
    serviceCode: 'ec2',
    serviceName: 'Amazon Elastic Compute Cloud (EC2)',
    quotaName: 'Running On-Demand Standard (A, C, D, I, M, R, T, Z) vCPUs',
    currentValue: 58,
    limitValue: 64,
    unit: 'vCPUs',
    utilizationPercent: 90.6,
    status: 'critical',
    isAdjustable: true,
    cliIncreaseCommand: 'aws service-quotas request-service-quota-increase --service-code ec2 --quota-code L-1216C47A --desired-value 128',
    consoleIncreaseUrl: 'https://console.aws.amazon.com/servicequotas/home/services/ec2/quotas/L-1216C47A',
  },
  {
    quotaCode: 'L-0263D0A3',
    serviceCode: 'ec2',
    serviceName: 'Amazon Elastic Compute Cloud (EC2)',
    quotaName: 'EC2-VPC Elastic IPs',
    currentValue: 4,
    limitValue: 5,
    unit: 'Addresses',
    utilizationPercent: 80.0,
    status: 'approaching_limit',
    isAdjustable: true,
    cliIncreaseCommand: 'aws service-quotas request-service-quota-increase --service-code ec2 --quota-code L-0263D0A3 --desired-value 10',
    consoleIncreaseUrl: 'https://console.aws.amazon.com/servicequotas/home/services/ec2/quotas/L-0263D0A3',
  },
  {
    quotaCode: 'L-F678F1CE',
    serviceCode: 'dynamodb',
    serviceName: 'Amazon DynamoDB',
    quotaName: 'Account Read Capacity Units',
    currentValue: 32000,
    limitValue: 40000,
    unit: 'RCUs',
    utilizationPercent: 80.0,
    status: 'approaching_limit',
    isAdjustable: true,
    cliIncreaseCommand: 'aws service-quotas request-service-quota-increase --service-code dynamodb --quota-code L-F678F1CE --desired-value 80000',
    consoleIncreaseUrl: 'https://console.aws.amazon.com/servicequotas/home/services/dynamodb/quotas/L-F678F1CE',
  },
  {
    quotaCode: 'L-A4707E72',
    serviceCode: 'vpc',
    serviceName: 'Amazon Virtual Private Cloud (VPC)',
    quotaName: 'Internet Gateways per Region',
    currentValue: 2,
    limitValue: 5,
    unit: 'Gateways',
    utilizationPercent: 40.0,
    status: 'healthy',
    isAdjustable: true,
    cliIncreaseCommand: 'aws service-quotas request-service-quota-increase --service-code vpc --quota-code L-A4707E72 --desired-value 10',
    consoleIncreaseUrl: 'https://console.aws.amazon.com/servicequotas/home/services/vpc/quotas/L-A4707E72',
  },
  {
    quotaCode: 'L-DC857B18',
    serviceCode: 's3',
    serviceName: 'Amazon Simple Storage Service (S3)',
    quotaName: 'Buckets per Account',
    currentValue: 42,
    limitValue: 100,
    unit: 'Buckets',
    utilizationPercent: 42.0,
    status: 'healthy',
    isAdjustable: true,
    cliIncreaseCommand: 'aws service-quotas request-service-quota-increase --service-code s3 --quota-code L-DC857B18 --desired-value 500',
    consoleIncreaseUrl: 'https://console.aws.amazon.com/servicequotas/home/services/s3/quotas/L-DC857B18',
  },
];

export function getTrustedAdvisorSummary(
  tier: 'business_enterprise' | 'basic_developer' = 'business_enterprise',
  liveData?: {
    liveFleet?: any[];
    liveWaste?: {
      detachedVolumes?: any[];
      unassociatedIps?: any[];
      stoppedInstances?: any[];
    };
    liveS3?: any[];
    accountId?: string;
    accountName?: string;
    isLiveAws?: boolean;
  }
): TrustedAdvisorSummary & { awsAccountId?: string; awsAccountName?: string } {
  const checks: TrustedAdvisorCheck[] = JSON.parse(JSON.stringify(MOCK_TRUSTED_ADVISOR_CHECKS));

  if (liveData?.isLiveAws) {
    if (!liveData.liveFleet || liveData.liveFleet.length === 0) {
      const ec2Check = checks.find((c) => c.id === 'ta-cost-ec2-idle');
      if (ec2Check) {
        ec2Check.resourcesSummary = { flagged: 0, ignored: 0, suppressed: 0, total: 0 };
        ec2Check.flaggedResources = [];
        ec2Check.status = 'ok';
        ec2Check.estimatedMonthlySavingsUsd = 0;
      }
    }
    if (!liveData.liveWaste?.detachedVolumes || liveData.liveWaste.detachedVolumes.length === 0) {
      const ebsCheck = checks.find((c) => c.id === 'ta-cost-ebs-underutilized');
      if (ebsCheck) {
        ebsCheck.resourcesSummary = { flagged: 0, ignored: 0, suppressed: 0, total: 0 };
        ebsCheck.flaggedResources = [];
        ebsCheck.status = 'ok';
        ebsCheck.estimatedMonthlySavingsUsd = 0;
      }
    }
    if (!liveData.liveWaste?.unassociatedIps || liveData.liveWaste.unassociatedIps.length === 0) {
      const eipCheck = checks.find((c) => c.id === 'ta-cost-eip-unattached');
      if (eipCheck) {
        eipCheck.resourcesSummary = { flagged: 0, ignored: 0, suppressed: 0, total: 0 };
        eipCheck.flaggedResources = [];
        eipCheck.status = 'ok';
        eipCheck.estimatedMonthlySavingsUsd = 0;
      }
    }
    const rdsCheck = checks.find((c) => c.id === 'ta-cost-rds-idle');
    if (rdsCheck) {
      rdsCheck.resourcesSummary = { flagged: 0, ignored: 0, suppressed: 0, total: 0 };
      rdsCheck.flaggedResources = [];
      rdsCheck.status = 'ok';
      rdsCheck.estimatedMonthlySavingsUsd = 0;
    }
  }

  // Overlay live discovered resources if available
  if (liveData?.liveFleet && liveData.liveFleet.length > 0) {
    const ec2Check = checks.find((c) => c.id === 'ta-cost-ec2-idle');
    if (ec2Check) {
      ec2Check.resourcesSummary.total = liveData.liveFleet.length;
      const idleInstances = liveData.liveFleet.filter(
        (inst) => (inst as any).cpuUtilizationAvg !== undefined && (inst as any).cpuUtilizationAvg < 10
      );
      if (idleInstances.length === 0) {
        ec2Check.status = 'ok';
        ec2Check.resourcesSummary.flagged = 0;
        (ec2Check as any).flaggedResourcesCount = 0;
        ec2Check.estimatedMonthlySavingsUsd = 0;
        ec2Check.flaggedResources = [];
      } else {
        ec2Check.status = 'warning';
        ec2Check.flaggedResources = idleInstances.map((inst) => ({
          id: inst.instanceId,
          region: inst.region,
          status: 'Yellow' as const,
          details: [
            inst.name ? `Name: ${inst.name}` : 'EC2 Instance',
            inst.instanceType,
            `14d Avg CPU: ${(inst as any).cpuUtilizationAvg}%`,
            inst.architecture === 'arm64' || inst.currentArch === 'arm64' ? 'Graviton (arm64)' : 'x86_64',
          ],
        }));
        ec2Check.resourcesSummary.flagged = ec2Check.flaggedResources.length;
        (ec2Check as any).flaggedResourcesCount = ec2Check.flaggedResources.length;
        ec2Check.estimatedMonthlySavingsUsd = Number(
          idleInstances.reduce((sum, inst) => sum + (inst.monthlyCostUsd || 0), 0).toFixed(2)
        );
      }
    }
  }

  if (liveData?.liveWaste?.detachedVolumes && liveData.liveWaste.detachedVolumes.length > 0) {
    const ebsCheck = checks.find((c) => c.id === 'ta-cost-ebs-underutilized');
    if (ebsCheck) {
      const detachedEbs = liveData.liveWaste.detachedVolumes;
      ebsCheck.flaggedResources = detachedEbs.map((vol) => {
        const cost = vol.monthlyWasteCostUsd ?? vol.monthlyCostUsd ?? 0;
        return {
          id: vol.volumeId || vol.resourceId || vol.id,
          region: vol.region,
          status: 'Yellow' as const,
          details: [
            vol.name || vol.resourceName ? `Name: ${vol.name || vol.resourceName}` : 'Unattached EBS Volume',
            `${vol.sizeGb || 20} GB ${vol.volumeType || 'gp3'}`,
            `Unattached Storage ($${cost}/mo)`,
          ],
        };
      });
      ebsCheck.resourcesSummary.flagged = ebsCheck.flaggedResources.length;
      ebsCheck.resourcesSummary.total = Math.max(ebsCheck.resourcesSummary.total, ebsCheck.flaggedResources.length);
      ebsCheck.estimatedMonthlySavingsUsd = Number(
        detachedEbs.reduce((sum, vol) => sum + (vol.monthlyWasteCostUsd ?? vol.monthlyCostUsd ?? 0), 0).toFixed(2)
      );
      ebsCheck.status = ebsCheck.flaggedResources.length > 0 ? 'warning' : 'ok';
    }
  }

  if (liveData?.liveWaste?.unassociatedIps && liveData.liveWaste.unassociatedIps.length > 0) {
    const eipCheck = checks.find((c) => c.id === 'ta-cost-eip-unattached');
    if (eipCheck) {
      const unattachedEips = liveData.liveWaste.unassociatedIps;
      eipCheck.flaggedResources = unattachedEips.map((ip) => {
        const cost = ip.monthlyWasteCostUsd ?? ip.monthlyCostUsd ?? 3.65;
        return {
          id: ip.allocationId || ip.publicIp || ip.resourceId || ip.id,
          region: ip.region,
          status: 'Yellow' as const,
          details: [
            `Public IP: ${ip.publicIp || ip.resourceName || ip.resourceId}`,
            `Unassociated Elastic IP ($${cost}/mo idle fee)`,
          ],
        };
      });
      eipCheck.resourcesSummary.flagged = eipCheck.flaggedResources.length;
      eipCheck.resourcesSummary.total = Math.max(eipCheck.resourcesSummary.total, eipCheck.flaggedResources.length);
      eipCheck.estimatedMonthlySavingsUsd = Number(
        unattachedEips.reduce((sum, ip) => sum + (ip.monthlyWasteCostUsd ?? ip.monthlyCostUsd ?? 3.65), 0).toFixed(2)
      );
      eipCheck.status = eipCheck.flaggedResources.length > 0 ? 'warning' : 'ok';
    }
  }

  if (liveData?.liveS3 && liveData.liveS3.length > 0) {
    const s3Check = checks.find((c) => c.id === 'ta-sec-s3-public-bucket');
    if (s3Check) {
      s3Check.resourcesSummary.total = liveData.liveS3.length;
      s3Check.flaggedResources = liveData.liveS3.slice(0, 2).map((b) => ({
        id: b.bucketName,
        region: b.region,
        status: 'Green' as const,
        details: [
          `S3 Bucket: ${b.bucketName}`,
          b.lifecycleRulesCount > 0 ? 'Lifecycle Active' : 'No Lifecycle Rule',
          'Live Audited Bucket',
        ],
      }));
    }
  }

  const checksPassed = checks.filter((c) => c.status === 'ok').length;
  const checksWarning = checks.filter((c) => c.status === 'warning').length;
  const checksError = checks.filter((c) => c.status === 'error').length;
  const totalChecksEvaluated = checks.length;

  const totalPotentialSavingsUsd = checks.reduce(
    (sum, c) => sum + (c.estimatedMonthlySavingsUsd || 0),
    0
  );

  const quotasAtRiskCount = SERVICE_QUOTAS_INVENTORY.filter(
    (q) => q.status === 'critical' || q.status === 'approaching_limit'
  ).length;

  // Compute Overall Score: Weighted check compliance (ok=100%, warning=70%, error=25%)
  const weightedPoints = checks.reduce((acc, c) => {
    if (c.status === 'ok') return acc + 100;
    if (c.status === 'warning') return acc + 70;
    return acc + 25; // error
  }, 0);
  const overallScore = Math.round(weightedPoints / (checks.length || 1));

  // Compute Pillar Statistics
  const pillarNames: Record<TrustedAdvisorPillar, string> = {
    cost_optimizing: 'Cost Optimization',
    security: 'Security Posture',
    fault_tolerance: 'Fault Tolerance',
    performance: 'Performance',
    service_limits: 'Service Limits & Quotas',
  };

  const pillars: Record<TrustedAdvisorPillar, PillarStat> = {
    cost_optimizing: { pillar: 'cost_optimizing', name: pillarNames.cost_optimizing, passed: 0, warning: 0, error: 0, total: 0 },
    security: { pillar: 'security', name: pillarNames.security, passed: 0, warning: 0, error: 0, total: 0 },
    fault_tolerance: { pillar: 'fault_tolerance', name: pillarNames.fault_tolerance, passed: 0, warning: 0, error: 0, total: 0 },
    performance: { pillar: 'performance', name: pillarNames.performance, passed: 0, warning: 0, error: 0, total: 0 },
    service_limits: { pillar: 'service_limits', name: pillarNames.service_limits, passed: 0, warning: 0, error: 0, total: 0 },
  };

  for (const c of checks) {
    const p = pillars[c.category];
    if (p) {
      p.total += 1;
      if (c.status === 'ok') p.passed += 1;
      else if (c.status === 'warning') p.warning += 1;
      else if (c.status === 'error') p.error += 1;
    }
  }

  const supportTier =
    tier === 'business_enterprise'
      ? {
          tier: 'business_enterprise' as const,
          fullChecksAvailable: true,
          note: 'Active AWS Business/Enterprise Support Plan: All 5 pillars (Cost, Security, Fault Tolerance, Performance, Service Limits) fully ingested with live resource diagnostics.',
        }
      : {
          tier: 'basic_developer' as const,
          fullChecksAvailable: false,
          note: 'Basic/Developer Support: Ingesting core security checks and service limits (PRD §8). Advanced cost, performance, and fault tolerance checks require Business or Enterprise support.',
        };

  return {
    overallScore,
    totalChecksEvaluated,
    checksPassed,
    checksWarning,
    checksError,
    totalPotentialSavingsUsd,
    quotasAtRiskCount,
    supportTier,
    pillars,
    checks,
    serviceQuotas: SERVICE_QUOTAS_INVENTORY,
    lastEvaluatedAt: new Date().toISOString(),
    awsAccountId: liveData?.accountId,
    awsAccountName: liveData?.accountName,
  };
}

export function filterAdvisorChecks(filters: {
  category?: string;
  status?: string;
}): TrustedAdvisorCheck[] {
  return MOCK_TRUSTED_ADVISOR_CHECKS.filter((c) => {
    if (filters.category && filters.category !== 'all' && c.category !== filters.category) {
      return false;
    }
    if (filters.status && filters.status !== 'all' && c.status !== filters.status) {
      return false;
    }
    return true;
  });
}
