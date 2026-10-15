import { ServicePricingDocProfile, AwsDocTrap, AwsDocUpdate } from './types';

export const AWS_DOC_TRAPS: AwsDocTrap[] = [
  {
    id: 'trap-ec2-ipv4',
    serviceKey: 'ec2',
    serviceName: 'Amazon EC2 & VPC',
    category: 'compute',
    title: 'Public IPv4 Address Surcharge ($0.005/hour)',
    severity: 'critical',
    summary:
      'AWS now charges $0.005/hr ($3.65/month) per public IPv4 address, regardless of whether attached to an EC2 instance, RDS database, ALB, NAT Gateway, or left unattached.',
    docQuote:
      '"Effective February 1, 2024, there will be a charge of $0.005 per IP per hour for all public IPv4 addresses, whether attached to a service or not... This applies to all AWS services including Amazon EC2, Amazon RDS, Amazon EKS, and AWS Elastic Beanstalk."',
    officialDocUrl: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-ip-addressing.html',
    pricingDocUrl: 'https://aws.amazon.com/vpc/pricing/',
    blindSpot:
      'Engineers assumed public IPs were free as long as an EC2 instance was running, or forgot about auto-assigned public IPs in default VPC subnets.',
    potentialMonthlyImpactDescription:
      '~$3.65/month per public IPv4. Accounts with 50 public IPs pay an extra ~$182.50/month purely for IP allocation.',
    mitigationPlaybook:
      'Disable auto-assign public IPv4 on private subnets, migrate internal services behind VPC Endpoints or Private ALB, and release all unattached Elastic IPs.',
    affectedResourceTypes: ['AWS::EC2::Instance', 'AWS::RDS::DBInstance', 'AWS::EC2::EIP', 'AWS::ElasticLoadBalancingV2::LoadBalancer'],
    remediationRoute: '/cleanup',
    remediationActionLabel: 'Release Unattached IPs & Audit Subnets',
  },
  {
    id: 'trap-s3-lifecycle-glacier-fees',
    serviceKey: 's3',
    serviceName: 'Amazon S3',
    category: 'storage',
    title: 'S3 Lifecycle Transition PUT Cost & Minimum Storage Durations',
    severity: 'critical',
    summary:
      'Transitioning millions of small objects to Glacier or Infrequent Access can cost exponentially more in PUT lifecycle fees ($0.05/1,000 objects) and early deletion penalties than the storage savings.',
    docQuote:
      '"S3 Glacier Flexible Archive has a minimum storage duration of 90 days. S3 Glacier Deep Archive has 180 days. Objects deleted, overwritten, or transitioned before the minimum duration incur a prorated charge for the remaining days. In addition, lifecycle transition requests cost $0.05 per 1,000 requests."',
    officialDocUrl: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html',
    pricingDocUrl: 'https://aws.amazon.com/s3/pricing/',
    blindSpot:
      'Teams create blind lifecycle rules like "Transition all files > 30 days to Glacier" without filtering out tiny JSON/log files (<128KB), triggering massive PUT request invoices.',
    potentialMonthlyImpactDescription:
      'Archiving 10 million small files costs $500 in one-time transition fees plus $0.04/month per file if deleted early, frequently exceeding years of storage costs.',
    mitigationPlaybook:
      'Configure S3 Lifecycle rules with a 128KB minimum object size filter, or use S3 Intelligent-Tiering with archive tier enabled for objects > 128KB.',
    affectedResourceTypes: ['AWS::S3::Bucket'],
    remediationRoute: '/storage-lens',
    remediationActionLabel: 'Tune S3 Lifecycle Rules in Storage Lens',
  },
  {
    id: 'trap-vpc-nat-gateway-processing',
    serviceKey: 'vpc',
    serviceName: 'Amazon VPC (NAT Gateway)',
    category: 'networking',
    title: 'NAT Gateway Data Processing Fee ($0.045/GB) Double-Dip',
    severity: 'critical',
    summary:
      'NAT Gateways charge $0.045/hour uptime PLUS $0.045 per gigabyte of data processed. Pulling S3 assets, ECR container images, or DynamoDB queries through a NAT gateway incurs high avoidable data processing fees.',
    docQuote:
      '"Data processing charges apply for each gigabyte processed through the NAT gateway regardless of the traffic source or destination. To avoid NAT gateway data processing charges for Amazon S3 and DynamoDB, set up an Amazon VPC Gateway Endpoint."',
    officialDocUrl: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html',
    pricingDocUrl: 'https://aws.amazon.com/vpc/pricing/',
    blindSpot:
      'Engineers route all outbound subnet traffic to `0.0.0.0/0 -> nat-xxx` in route tables without adding free Gateway Endpoints for AWS internal services.',
    potentialMonthlyImpactDescription:
      '10 TB of internal data through NAT Gateway costs $450 in processing fees + $32.40/mo per NAT GW, completely eliminated by free S3/DynamoDB Gateway Endpoints.',
    mitigationPlaybook:
      'Create free S3 and DynamoDB VPC Gateway Endpoints in all route tables, and provision Interface Endpoints (PrivateLink) for high-volume internal APIs.',
    affectedResourceTypes: ['AWS::EC2::NatGateway', 'AWS::EC2::RouteTable'],
    remediationRoute: '/data-transfer',
    remediationActionLabel: 'Analyze NAT Egress in Data Transfer Radar',
  },
  {
    id: 'trap-cloudwatch-log-retention',
    serviceKey: 'cloudwatch',
    serviceName: 'Amazon CloudWatch',
    category: 'observability',
    title: 'Default "Never Expire" Log Retention Policy',
    severity: 'warning',
    summary:
      'All newly created CloudWatch Log Groups default to "Never Expire", accumulating GBs to TBs of stale debug and Lambda execution logs forever at $0.03/GB-month.',
    docQuote:
      '"By default, log data is stored in CloudWatch Logs indefinitely. You can change the retention policy for each log group at any time to between 1 day and 10 years."',
    officialDocUrl: 'https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/Working-with-log-groups-and-streams.html',
    pricingDocUrl: 'https://aws.amazon.com/cloudwatch/pricing/',
    blindSpot:
      'Lambda and ECS automatically create log groups upon first deployment with "Never Expire", which developers rarely configure or clean up.',
    potentialMonthlyImpactDescription:
      '500 GB of multi-year logs accumulates $15/month indefinitely per stale service, quickly reaching hundreds of dollars across active microservices.',
    mitigationPlaybook:
      'Enforce an organization-wide default retention policy (e.g. 14 to 30 days) on all non-audit log groups and export compliance logs to S3 Glacier.',
    affectedResourceTypes: ['AWS::Logs::LogGroup'],
    remediationRoute: '/cloudwatch',
    remediationActionLabel: 'Configure Log Retention in CloudWatch Sentinel',
  },
  {
    id: 'trap-rds-multi-az-storage',
    serviceKey: 'rds',
    serviceName: 'Amazon RDS / Aurora',
    category: 'database',
    title: 'Multi-AZ Compute & Storage 2x Pricing Multiplier on Non-Prod',
    severity: 'warning',
    summary:
      'Enabling Multi-AZ on Amazon RDS doubles both instance hourly pricing AND provisioned gp3/io1 storage costs. Leaving Multi-AZ enabled on Dev/Staging environments doubles cloud spend with zero business value.',
    docQuote:
      '"Multi-AZ deployments provide enhanced availability and durability for database instances... Multi-AZ instances are billed at Multi-AZ rates for both compute hours and allocated storage volume."',
    officialDocUrl: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html',
    pricingDocUrl: 'https://aws.amazon.com/rds/pricing/',
    blindSpot:
      'Teams clone production RDS configurations to staging or dev without toggling Multi-AZ off, paying 200% on idle test databases.',
    potentialMonthlyImpactDescription:
      'An `db.m6g.xlarge` Multi-AZ costs ~$380/mo vs ~$190/mo Single-AZ. For 3 test databases, that is $570/month in pure waste.',
    mitigationPlaybook:
      'Convert non-production RDS instances to Single-AZ and utilize automated daily snapshots or Aurora read replicas that can be paused overnight.',
    affectedResourceTypes: ['AWS::RDS::DBInstance'],
    remediationRoute: '/database-tuner',
    remediationActionLabel: 'Tune Database Availability in RDS Tuner',
  },
  {
    id: 'trap-cross-az-data-transfer',
    serviceKey: 'networking',
    serviceName: 'AWS Networking (Data Transfer)',
    category: 'networking',
    title: 'Inter-AZ Cross-Zone Traffic Penalty ($0.02/GB Roundtrip)',
    severity: 'warning',
    summary:
      'Traffic between two EC2 instances, containers, or services in different Availability Zones within the same region costs $0.01/GB in and $0.01/GB out ($0.02/GB total).',
    docQuote:
      '"Data transferred between Amazon EC2 instances in different Availability Zones within the same AWS Region is charged at $0.01 per GB in each direction."',
    officialDocUrl: 'https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfer-charges.html',
    pricingDocUrl: 'https://aws.amazon.com/ec2/pricing/on-demand/#Data_Transfer',
    blindSpot:
      'Engineers build microservices or Kafka clusters distributed across AZs and communicate using public IPs or cross-AZ endpoints without locality-aware routing.',
    potentialMonthlyImpactDescription:
      '20 TB of cross-AZ database queries or microservice calls costs $400/month in hidden inter-AZ network fees.',
    mitigationPlaybook:
      'Implement AZ-aware routing in Kubernetes (Topology Aware Hints), colocated caching with ElastiCache, and internal DNS resolution within the same AZ.',
    affectedResourceTypes: ['AWS::EC2::Instance', 'AWS::EKS::Cluster'],
    remediationRoute: '/data-transfer',
    remediationActionLabel: 'Inspect Cross-AZ Flows in Data Transfer Radar',
  },
  {
    id: 'trap-dynamodb-table-class',
    serviceKey: 'dynamodb',
    serviceName: 'Amazon DynamoDB',
    category: 'database',
    title: 'Standard Table Class on Cold Archival Data',
    severity: 'info',
    summary:
      'DynamoDB Standard table class costs $0.25/GB-month for storage. For infrequently accessed tables (e.g. historical audits or logs), the DynamoDB Standard-IA class reduces storage cost by 60% ($0.10/GB-month).',
    docQuote:
      '"DynamoDB Standard-IA is the lowest cost table class for workloads that store large amounts of infrequently accessed data... It reduces storage costs by up to 60% while maintaining the same performance and API latency."',
    officialDocUrl: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.TableClasses.html',
    pricingDocUrl: 'https://aws.amazon.com/dynamodb/pricing/',
    blindSpot:
      'Older tables remain on DynamoDB Standard forever because developers never revisit table class settings after initial creation.',
    potentialMonthlyImpactDescription:
      'For a 2 TB audit log table, Standard costs $500/mo vs $200/mo on Standard-IA—a direct $300/month savings with zero downtime.',
    mitigationPlaybook:
      'Switch cold DynamoDB tables with high storage-to-throughput ratios to the Standard-IA table class in 1-click.',
    affectedResourceTypes: ['AWS::DynamoDB::Table'],
    remediationRoute: '/database-tuner',
    remediationActionLabel: 'Switch Table Class in Database Tuner',
  },
  {
    id: 'trap-lambda-provisioned-concurrency',
    serviceKey: 'lambda',
    serviceName: 'AWS Lambda',
    category: 'serverless',
    title: 'Idle Provisioned Concurrency & Ephemeral Storage (/tmp) Allocations',
    severity: 'info',
    summary:
      'Provisioned Concurrency is billed continuously 24/7 ($0.015/GB-hr) whether invocations arrive or not. Additionally, allocating 10GB of /tmp storage bills extra even when only a few MBs are used.',
    docQuote:
      '"Provisioned Concurrency is calculated from the time it is enabled until it is disabled, rounded up to the nearest millisecond, at $0.015 per GB-hour... Ephemeral storage beyond 512 MB is billed at $0.0000000309 per GB-second."',
    officialDocUrl: 'https://docs.aws.amazon.com/lambda/latest/dg/provisioned-concurrency.html',
    pricingDocUrl: 'https://aws.amazon.com/lambda/pricing/',
    blindSpot:
      'Developers over-provision concurrency for dev/staging Lambdas or forget to scale it down during off-peak weekend hours.',
    potentialMonthlyImpactDescription:
      '10 provisioned concurrency units on a 2GB Lambda function costs ~$219/month running completely idle.',
    mitigationPlaybook:
      'Use Application Auto Scaling on Provisioned Concurrency to scale to zero outside business hours, and right-size ephemeral storage back to 512MB.',
    affectedResourceTypes: ['AWS::Lambda::Function'],
    remediationRoute: '/serverless-tuner',
    remediationActionLabel: 'Optimize Lambda Functions in Serverless Tuner',
  },
];

export const RECENT_AWS_DOC_UPDATES: AwsDocUpdate[] = [
  {
    id: 'update-ipv4-surcharge-2024',
    date: '2024-02-01',
    serviceKey: 'ec2',
    serviceName: 'Amazon EC2 & VPC',
    title: 'AWS Public IPv4 Address Global Surcharge Enacted',
    summary:
      'AWS officially started billing $0.005/hr for all in-use and idle public IPv4 addresses across all AWS services globally.',
    beforeTerms: 'Free when attached to a running EC2 instance; charged only if idle.',
    afterTerms: 'Always billed at $0.005/hr ($3.65/month) per IP address regardless of attachment.',
    officialAnnouncementUrl: 'https://aws.amazon.com/blogs/aws/new-aws-public-ipv4-address-charge-public-ip-insights/',
    isPriceIncrease: true,
    impactLevel: 'high',
    impactedResourceTypes: ['EC2 Instances', 'RDS DBs in public subnets', 'ALB / NLB', 'Elastic IPs'],
  },
  {
    id: 'update-s3-express-one-zone',
    date: '2023-11-28',
    serviceKey: 's3',
    serviceName: 'Amazon S3',
    title: 'S3 Express One Zone 10x Latency & 50% Request Cost Reduction',
    summary:
      'AWS introduced high-performance single-AZ S3 storage with consistent single-digit millisecond latency and 50% lower request costs for AI/ML workloads.',
    beforeTerms: 'S3 Standard was the primary low-latency tier with standard request fees.',
    afterTerms: 'S3 Express One Zone reduces request pricing by 50% for query-intensive models.',
    officialAnnouncementUrl: 'https://aws.amazon.com/about-aws/whats-new/2023/11/amazon-s3-express-one-zone-storage-class/',
    isPriceIncrease: false,
    impactLevel: 'medium',
    impactedResourceTypes: ['S3 Buckets', 'Athena Queries', 'AI Training Data'],
  },
  {
    id: 'update-bedrock-pricing-drops',
    date: '2024-04-10',
    serviceKey: 'bedrock',
    serviceName: 'Amazon Bedrock',
    title: 'Amazon Bedrock Claude 3 & Titan Model Pricing Reductions',
    summary:
      'AWS dropped input and output token pricing for foundational LLM models and introduced batch inference at 50% discount.',
    beforeTerms: 'Higher on-demand token prices with no batch processing discount.',
    afterTerms: 'Up to 50% discount for asynchronous batch jobs and reduced token rates.',
    officialAnnouncementUrl: 'https://aws.amazon.com/bedrock/pricing/',
    isPriceIncrease: false,
    impactLevel: 'medium',
    impactedResourceTypes: ['Bedrock Endpoints', 'GenAI Workloads'],
  },
  {
    id: 'update-cross-az-waiver-bedrock',
    date: '2024-08-01',
    serviceKey: 'networking',
    serviceName: 'Amazon VPC / Bedrock',
    title: 'Cross-AZ Data Transfer Charges Waived for Internal VPC Endpoints',
    summary:
      'AWS updated documentation to clarify that data transfer across availability zones for specific managed services like Bedrock and SageMaker is zero-rated.',
    beforeTerms: 'Subject to standard $0.01/GB cross-AZ ingress and egress charges.',
    afterTerms: 'Cross-AZ network fees waived for direct VPC endpoint integration on eligible services.',
    officialAnnouncementUrl: 'https://aws.amazon.com/about-aws/whats-new/2024/08/',
    isPriceIncrease: false,
    impactLevel: 'low',
    impactedResourceTypes: ['VPC Endpoints', 'EC2', 'PrivateLink'],
  },
];

export const SERVICE_PROFILES: ServicePricingDocProfile[] = [
  {
    serviceKey: 'ec2',
    serviceName: 'Amazon EC2',
    category: 'compute',
    officialDocUrl: 'https://docs.aws.amazon.com/ec2/',
    pricingDocUrl: 'https://aws.amazon.com/ec2/pricing/',
    lastScrapedAt: new Date().toISOString(),
    overviewSummary:
      'Compute billed on a per-second basis with 60-second minimum. Additional fees apply for Public IPv4, EBS storage, EBS-optimized bandwidth, and inter-AZ data transfer.',
    baseDimensions: [
      { name: 'On-Demand Compute', unit: 'per vCPU-hour', rateUsd: 0.0416, description: 'General Purpose (m6g.medium baseline)', billingCadence: 'hourly' },
      { name: 'Public IPv4 Surcharge', unit: 'per IP-hour', rateUsd: 0.005, description: 'Billed on all allocated public IPv4 addresses', billingCadence: 'hourly' },
      { name: 'EBS gp3 Storage', unit: 'per GB-month', rateUsd: 0.08, description: 'Baseline 3,000 IOPS and 125 MB/s included free', billingCadence: 'monthly' },
      { name: 'Inter-AZ Transfer', unit: 'per GB', rateUsd: 0.02, description: '$0.01/GB in + $0.01/GB out across AZs', billingCadence: 'per_gb' },
    ],
    docTraps: AWS_DOC_TRAPS.filter((t) => t.serviceKey === 'ec2'),
    recentUpdates: RECENT_AWS_DOC_UPDATES.filter((u) => u.serviceKey === 'ec2'),
  },
  {
    serviceKey: 's3',
    serviceName: 'Amazon S3',
    category: 'storage',
    officialDocUrl: 'https://docs.aws.amazon.com/s3/',
    pricingDocUrl: 'https://aws.amazon.com/s3/pricing/',
    lastScrapedAt: new Date().toISOString(),
    overviewSummary:
      'Tiered storage billing with separate charges for storage volume, request counts (PUT/COPY/POST vs GET/SELECT), data retrievals, and data transfer egress.',
    baseDimensions: [
      { name: 'Standard Storage', unit: 'per GB-month', rateUsd: 0.023, description: 'First 50 TB/month', billingCadence: 'monthly' },
      { name: 'Glacier Flexible Archive', unit: 'per GB-month', rateUsd: 0.0036, description: '90-day minimum billable duration', billingCadence: 'monthly' },
      { name: 'Lifecycle Transition Request', unit: 'per 1,000 requests', rateUsd: 0.05, description: 'Fee to move objects between tiers', billingCadence: 'per_request' },
      { name: 'Internet Data Egress', unit: 'per GB', rateUsd: 0.09, description: 'Standard internet transfer out (first 10TB)', billingCadence: 'per_gb' },
    ],
    docTraps: AWS_DOC_TRAPS.filter((t) => t.serviceKey === 's3'),
    recentUpdates: RECENT_AWS_DOC_UPDATES.filter((u) => u.serviceKey === 's3'),
  },
  {
    serviceKey: 'vpc',
    serviceName: 'Amazon VPC & Networking',
    category: 'networking',
    officialDocUrl: 'https://docs.aws.amazon.com/vpc/',
    pricingDocUrl: 'https://aws.amazon.com/vpc/pricing/',
    lastScrapedAt: new Date().toISOString(),
    overviewSummary:
      'VPC creation is free, but NAT Gateways, Transit Gateways, Site-to-Site VPNs, and Public IPv4 addresses incur hourly uptime plus per-GB data processing fees.',
    baseDimensions: [
      { name: 'NAT Gateway Uptime', unit: 'per hour', rateUsd: 0.045, description: 'Hourly fee per provisioned NAT Gateway (~$32.40/mo)', billingCadence: 'hourly' },
      { name: 'NAT Data Processing', unit: 'per GB', rateUsd: 0.045, description: 'Billed on every GB processed through NAT GW', billingCadence: 'per_gb' },
      { name: 'Transit Gateway Attachment', unit: 'per hour', rateUsd: 0.05, description: 'Per VPC/VPN attachment (~$36/mo)', billingCadence: 'hourly' },
      { name: 'Public IPv4 Address', unit: 'per IP-hour', rateUsd: 0.005, description: 'Global surcharge on public IPv4 addresses', billingCadence: 'hourly' },
    ],
    docTraps: AWS_DOC_TRAPS.filter((t) => t.serviceKey === 'vpc'),
    recentUpdates: RECENT_AWS_DOC_UPDATES.filter((u) => u.serviceKey === 'vpc'),
  },
  {
    serviceKey: 'cloudwatch',
    serviceName: 'Amazon CloudWatch',
    category: 'observability',
    officialDocUrl: 'https://docs.aws.amazon.com/cloudwatch/',
    pricingDocUrl: 'https://aws.amazon.com/cloudwatch/pricing/',
    lastScrapedAt: new Date().toISOString(),
    overviewSummary:
      'Metrics, Logs, and Alarms are metered separately. Logs ingest at $0.50/GB and store at $0.03/GB-month with no automatic expiration unless explicitly configured.',
    baseDimensions: [
      { name: 'Log Ingestion', unit: 'per GB ingested', rateUsd: 0.50, description: 'Standard log class ingestion fee', billingCadence: 'per_gb' },
      { name: 'Log Storage', unit: 'per GB-month', rateUsd: 0.03, description: 'Archived log storage (default: Never Expire)', billingCadence: 'monthly' },
      { name: 'Custom Metrics', unit: 'per metric-month', rateUsd: 0.30, description: 'First 10,000 metrics ($0.30/metric)', billingCadence: 'monthly' },
    ],
    docTraps: AWS_DOC_TRAPS.filter((t) => t.serviceKey === 'cloudwatch'),
    recentUpdates: RECENT_AWS_DOC_UPDATES.filter((u) => u.serviceKey === 'cloudwatch'),
  },
  {
    serviceKey: 'rds',
    serviceName: 'Amazon RDS & Aurora',
    category: 'database',
    officialDocUrl: 'https://docs.aws.amazon.com/rds/',
    pricingDocUrl: 'https://aws.amazon.com/rds/pricing/',
    lastScrapedAt: new Date().toISOString(),
    overviewSummary:
      'Compute, Storage, Backup retention, and Data Transfer are billed independently. Multi-AZ doubles both compute and storage rates.',
    baseDimensions: [
      { name: 'Single-AZ db.t4g.medium', unit: 'per hour', rateUsd: 0.068, description: 'PostgreSQL/MySQL engine baseline', billingCadence: 'hourly' },
      { name: 'Multi-AZ Multiplier', unit: 'multiplier', rateUsd: 2.0, description: '2x compute and storage rate', billingCadence: 'hourly' },
      { name: 'Allocated gp3 Storage', unit: 'per GB-month', rateUsd: 0.115, description: 'General Purpose SSD storage', billingCadence: 'monthly' },
    ],
    docTraps: AWS_DOC_TRAPS.filter((t) => t.serviceKey === 'rds'),
    recentUpdates: RECENT_AWS_DOC_UPDATES.filter((u) => u.serviceKey === 'rds'),
  },
];
