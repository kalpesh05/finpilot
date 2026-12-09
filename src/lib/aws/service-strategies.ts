export interface ServiceStrategyDefinition {
  serviceKey: string;
  serviceName: string;
  category: string;
  iconName: string;
  description: string;
  commonCostDrivers: {
    usageType: string;
    description: string;
    impact: 'high' | 'medium' | 'low';
  }[];
  strategies: {
    tier: 'immediate' | 'architecture' | 'governance';
    title: string;
    description: string;
    savingsPotential: string;
    risk: 'Zero Downtime' | 'Low Risk' | 'Requires Planning';
    cliCommand?: string;
    terraformCode?: string;
    consoleGuide?: string;
  }[];
}

export const SERVICE_STRATEGIES: Record<string, ServiceStrategyDefinition> = {
  cloudfront: {
    serviceKey: 'cloudfront',
    serviceName: 'Amazon CloudFront',
    category: 'Edge & CDN',
    iconName: 'Globe',
    description: 'Content delivery network distributing static assets, media, and dynamic API endpoints globally.',
    commonCostDrivers: [
      { usageType: 'DataTransfer-Out-Bytes', description: 'Bandwidth egress to internet per geographic edge location.', impact: 'high' },
      { usageType: 'Requests-Tier1 / Tier2', description: 'HTTP and HTTPS requests handled by edge caches.', impact: 'medium' },
      { usageType: 'OriginShield-DataOut', description: 'Centralized caching layer between regional caches and origin.', impact: 'low' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Switch Distribution Price Class to PriceClass_100 or PriceClass_200',
        description: 'Default distributions use PriceClass_All (routing via expensive edge locations in Australia, South America, and Africa). If your user base is primarily in North America, Europe, and Asia, switching to PriceClass_100 or PriceClass_200 instantly reduces CDN bandwidth fees by 30-50% with zero downtime.',
        savingsPotential: '30% - 50% on Data Transfer Out',
        risk: 'Zero Downtime',
        cliCommand: `aws cloudfront get-distribution-config --id <DISTRIBUTION_ID> > config.json\n# Edit config.json to set "PriceClass": "PriceClass_100"\naws cloudfront update-distribution --id <DISTRIBUTION_ID> --if-match <ETAG> --distribution-config file://config.json`,
        terraformCode: `resource "aws_cloudfront_distribution" "cdn" {\n  # PriceClass_100 = US, Canada, Europe\n  # PriceClass_200 = Adds Asia, Middle East\n  price_class = "PriceClass_200"\n}`,
        consoleGuide: `1. Open AWS CloudFront Console > Select Distribution.\n2. General Tab > Edit Settings.\n3. Under "Price class", select "Use North America, Europe, Asia, Middle East, and Africa (PriceClass 200)" or "Use only North America and Europe (PriceClass 100)".\n4. Click Save changes.`,
      },
      {
        tier: 'architecture',
        title: 'Optimize Cache-Control Headers to Elevate Cache Hit Ratio',
        description: 'Every cache miss results in origin fetch data transfer fees. Implementing immutable asset caching (e.g. Cache-Control: max-age=31536000, immutable for hashed assets) and MinTTL=86400 on static files keeps traffic on CloudFront free tier/edge, eliminating origin bandwidth bills.',
        savingsPotential: '40% - 70% reduction in origin transfer fees',
        risk: 'Low Risk',
        cliCommand: `# Invalidate old cache once updated headers are deployed\naws cloudfront create-invalidation --distribution-id <DISTRIBUTION_ID> --paths "/*"`,
        terraformCode: `resource "aws_cloudfront_distribution" "cdn" {\n  default_cache_behavior {\n    min_ttl     = 86400\n    default_ttl = 604800\n    max_ttl     = 31536000\n    compress    = true # Gzip / Brotli auto-compression reduces bytes out by ~70%\n  }\n}`,
        consoleGuide: `1. Open CloudFront > Behaviors tab > Edit default behavior.\n2. Enable "Compress objects automatically" (Brotli/Gzip).\n3. Set Cache Policy to "CachingOptimized" (Managed-CachingOptimized).\n4. Save changes.`,
      },
      {
        tier: 'governance',
        title: 'Enable CloudFront Security Savings Bundle',
        description: 'If monthly CloudFront spend exceeds $100, subscribing to the CloudFront Security Savings Bundle provides an automatic 30% discount on data transfer in exchange for a 1-year monthly usage commitment, plus free AWS WAF credits.',
        savingsPotential: '30% recurring discount',
        risk: 'Requires Planning',
        consoleGuide: `1. Open AWS CloudFront Console > Savings Bundle tab.\n2. Review your estimated monthly baseline.\n3. Commit to 70-80% of your current baseline to safely capture the 30% discount without risk of over-commitment.`,
      },
    ],
  },

  route53: {
    serviceKey: 'route53',
    serviceName: 'Amazon Route 53',
    category: 'Networking & DNS',
    iconName: 'Network',
    description: 'Highly available and scalable cloud Domain Name System (DNS) and health-checking service.',
    commonCostDrivers: [
      { usageType: 'HostedZone', description: '$0.50 per hosted zone per month (first 25 zones).', impact: 'medium' },
      { usageType: 'DNS-Queries', description: '$0.40 per million queries (standard), $0.70 for latency/geo.', impact: 'medium' },
      { usageType: 'HealthCheck-AWS / NonAWS', description: '$0.50 - $2.00 per health check monitor per month.', impact: 'low' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Prune Abandoned and Unused Hosted Zones',
        description: 'Route 53 charges $0.50/month for every hosted zone created, regardless of traffic. Ephemeral test domains, deleted sub-projects, and decommissioned staging zones quietly accumulate recurring fees.',
        savingsPotential: '$6.00 - $120.00 /year per orphaned zone',
        risk: 'Zero Downtime',
        cliCommand: `aws route53 list-hosted-zones --query "HostedZones[*].[Id,Name]" --output table\n# Delete verified unused zone\naws route53 delete-hosted-zone --id <HOSTED_ZONE_ID>`,
        consoleGuide: `1. Open Route 53 Console > Hosted zones.\n2. Review zones created for defunct environments or old domains.\n3. Verify records inside > Delete hosted zone.`,
      },
      {
        tier: 'architecture',
        title: 'Optimize DNS Record TTLs to Suppress Query Volume',
        description: 'Setting record TTLs too low (e.g. 60 seconds on static records) forces client resolvers to query Route 53 millions of times repeatedly. Increasing stable records (apex, MX, SPF, CDNs) to 300 - 86400 seconds drastically cuts billed query counts.',
        savingsPotential: '50% - 80% reduction in query volume',
        risk: 'Zero Downtime',
        terraformCode: `resource "aws_route53_record" "www" {\n  zone_id = aws_route53_zone.primary.zone_id\n  name    = "www.example.com"\n  type    = "CNAME"\n  ttl     = 3600 # 1 hour instead of 60s prevents repeated billing\n  records = [aws_cloudfront_distribution.cdn.domain_name]\n}`,
        consoleGuide: `1. Open Route 53 > Select Hosted Zone.\n2. Edit record sets for static endpoints (API, CDN, mail).\n3. Set TTL to 3600 (1 hour) or 86400 (1 day).\n4. Save record set.`,
      },
      {
        tier: 'governance',
        title: 'Audit and Consolidate Health Checks',
        description: 'Route 53 health checks configured with 10-second intervals or checking endpoints outside AWS incur higher rates ($2.00/mo). Consolidate multiple health checks into single synthetic monitors.',
        savingsPotential: 'Up to $24/year per check',
        risk: 'Low Risk',
        cliCommand: `aws route53 list-health-checks --query "HealthChecks[*].[Id,HealthCheckConfig.IPAddress,HealthCheckConfig.FullyQualifiedDomainName]"`,
      },
    ],
  },

  s3: {
    serviceKey: 's3',
    serviceName: 'Amazon Simple Storage Service (S3)',
    category: 'Storage',
    iconName: 'Database',
    description: 'Object storage built to retrieve any amount of data from anywhere.',
    commonCostDrivers: [
      { usageType: 'TimedStorage-ByteHrs', description: 'Storage volume (Standard is $0.023/GB vs Glacier $0.004/GB).', impact: 'high' },
      { usageType: 'DataTransfer-Out-Bytes', description: 'Egress traffic downloaded from S3 buckets to internet.', impact: 'high' },
      { usageType: 'Requests-Tier1 (PUT/COPY/POST)', description: 'API calls to upload or modify objects ($0.005 per 1,000).', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Configure Lifecycle Transition Rules to Glacier Instant Retrieval',
        description: 'Objects older than 30-90 days that are rarely accessed can be transitioned automatically to Glacier Instant Retrieval ($0.004/GB) saving 82% over S3 Standard with sub-second retrieval times.',
        savingsPotential: '68% - 82% on aged data storage',
        risk: 'Zero Downtime',
        cliCommand: `aws s3api put-bucket-lifecycle-configuration \\\n  --bucket <BUCKET_NAME> \\\n  --lifecycle-configuration file://lifecycle-glacier.json`,
        terraformCode: `resource "aws_s3_bucket_lifecycle_configuration" "bucket_lifecycle" {\n  bucket = aws_s3_bucket.data.id\n  rule {\n    id     = "archive-old-objects"\n    status = "Enabled"\n    transition {\n      days          = 90\n      storage_class = "GLACIER_IR" # Instant retrieval\n    }\n  }\n}`,
        consoleGuide: `1. Open Amazon S3 Console > Select your bucket.\n2. Management tab > Create lifecycle rule.\n3. Rule name: "Archive-Old-Data".\n4. Select "Move current versions of objects between storage classes".\n5. Transition to Glacier Instant Retrieval after 90 days.\n6. Save rule.`,
      },
      {
        tier: 'immediate',
        title: 'Abort Incomplete Multipart Uploads (Ghost Storage Fix)',
        description: 'Failed or interrupted multipart uploads leave orphan chunks stored in S3 forever. Adding a 7-day abort lifecycle rule automatically purges abandoned upload parts, recovering wasted capacity.',
        savingsPotential: 'Eliminates ghost storage waste',
        risk: 'Zero Downtime',
        terraformCode: `resource "aws_s3_bucket_lifecycle_configuration" "abort_incomplete" {\n  bucket = aws_s3_bucket.data.id\n  rule {\n    id     = "abort-incomplete-multipart"\n    status = "Enabled"\n    abort_incomplete_multipart_upload {\n      days_after_initiation = 7\n    }\n  }\n}`,
      },
      {
        tier: 'architecture',
        title: 'Enable S3 Intelligent-Tiering for Dynamic Workloads',
        description: 'For buckets with unknown or unpredictable access patterns, Intelligent-Tiering automatically moves objects between frequent, infrequent, and archive access tiers without operational overhead or retrieval fees.',
        savingsPotential: '30% - 60% automatic savings',
        risk: 'Zero Downtime',
      },
    ],
  },

  ec2: {
    serviceKey: 'ec2',
    serviceName: 'Amazon Elastic Compute Cloud (EC2)',
    category: 'Compute',
    iconName: 'Server',
    description: 'Secure, resizable compute capacity in the cloud.',
    commonCostDrivers: [
      { usageType: 'BoxUsage (On-Demand Instances)', description: 'Hourly running costs for instance types (e.g. t3, c5, m5).', impact: 'high' },
      { usageType: 'DataTransfer-Regional-Bytes', description: 'Inter-AZ data transfer traffic ($0.01/GB).', impact: 'medium' },
      { usageType: 'EBS:VolumeUsage', description: 'Block storage volumes attached or unattached.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'In-Place Switch to AMD EPYC (t3a / c5a / m5a)',
        description: 'Migrate Intel instances (t3, c5, m5) to AMD-based equivalents (t3a, c5a, m5a). Because both share the x86_64 architecture, AWS allows modify-instance-attribute in-place, preserving your EBS root volume, IP address, and binaries with an instant ~10% cost reduction.',
        savingsPotential: '10% instant price reduction with zero code changes',
        risk: 'Zero Downtime',
        cliCommand: `aws ec2 stop-instances --instance-ids <INSTANCE_ID>\naws ec2 wait instance-stopped --instance-ids <INSTANCE_ID>\naws ec2 modify-instance-attribute --instance-id <INSTANCE_ID> --instance-type "{\\"Value\\": \\"t3a.large\\"}"\naws ec2 start-instances --instance-ids <INSTANCE_ID>`,
        terraformCode: `resource "aws_instance" "app" {\n  # Modernized to AMD (10% lower cost, identical x86_64 binaries)\n  instance_type = "t3a.large"\n}`,
      },
      {
        tier: 'architecture',
        title: 'Modernize x86 Instances to AWS Graviton (t4g / c7g / m7g)',
        description: 'AWS Graviton (ARM64) delivers up to 20% lower cost and 40% better price-performance. Because x86 and ARM64 use different instruction sets, cross-architecture migration requires spinning up a new ARM64 instance, replicating workload dependencies via SSM, and performing zero-downtime cutover via Route 53 or ALB target groups.',
        savingsPotential: '20% direct price reduction + 40% performance gain',
        risk: 'Low Risk',
        cliCommand: `# 1. Spin up new ARM64 Graviton instance with Ubuntu 22.04 ARM64 AMI\naws ec2 run-instances --image-id <ARM64_AMI_ID> --instance-type t4g.large --subnet-id <SUBNET_ID> --security-group-ids <SG_ID>\n# 2. Replicate packages & services via SSM\n# 3. Cutover ALB target group or Route 53 DNS record`,
        terraformCode: `resource "aws_instance" "graviton_app" {\n  # Migrated to ARM64 Graviton3\n  ami           = data.aws_ami.ubuntu_arm64.id\n  instance_type = "t4g.large"\n}`,
      },
      {
        tier: 'architecture',
        title: 'Utilize EC2 Spot Instances for Stateless & Worker Fleets',
        description: 'Run asynchronous queue workers, CI/CD runners, and batch processing nodes on EC2 Spot Instances for up to 90% discount compared to On-Demand rates.',
        savingsPotential: '60% - 90% savings on worker capacity',
        risk: 'Low Risk',
      },
      {
        tier: 'governance',
        title: 'Implement Auto-Stop for Development Environments',
        description: 'Non-production EC2 instances running 24/7 waste 65% of their billing hours during nights and weekends. Scheduling automatic stop at 8 PM and start at 8 AM cuts non-prod bills in half.',
        savingsPotential: '50% - 65% on dev/staging compute',
        risk: 'Zero Downtime',
      },
    ],
  },

  rds: {
    serviceKey: 'rds',
    serviceName: 'Amazon Relational Database Service (RDS)',
    category: 'Database',
    iconName: 'HardDrive',
    description: 'Managed relational database service for PostgreSQL, MySQL, MariaDB, and Aurora.',
    commonCostDrivers: [
      { usageType: 'InstanceUsage (Multi-AZ vs Single-AZ)', description: 'Database instance runtime hours (Multi-AZ doubles the cost).', impact: 'high' },
      { usageType: 'ProvisionedIOPS', description: 'Dedicated IOPS allocation on io1/io2 storage volumes.', impact: 'high' },
      { usageType: 'StorageUsage & BackupUsage', description: 'Allocated storage capacity and retention backups.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Convert Non-Production Databases from Multi-AZ to Single-AZ',
        description: 'Multi-AZ doubles instance and storage costs for standby failover. Development and staging databases do not require 99.99% high availability and can run on Single-AZ with automated snapshots.',
        savingsPotential: '50% reduction on non-prod database costs',
        risk: 'Low Risk',
        cliCommand: `aws rds modify-db-instance \\\n  --db-instance-identifier <DEV_DB_IDENTIFIER> \\\n  --no-multi-az \\\n  --apply-immediately`,
        terraformCode: `resource "aws_db_instance" "staging" {\n  multi_az = false # Save 50% on non-production database\n}`,
      },
      {
        tier: 'architecture',
        title: 'Switch Storage to General Purpose gp3 with Provisioned Baselines',
        description: 'Older RDS instances on gp2 or io1 can be modernized to gp3 to reduce baseline storage costs by 20% while independently provisioning storage capacity and IOPS.',
        savingsPotential: '20% storage cost reduction',
        risk: 'Zero Downtime',
      },
      {
        tier: 'governance',
        title: 'Set Storage Auto-Scaling Upper Thresholds',
        description: 'Storage auto-scaling prevents database downtime but never scales down. Setting explicit maximum limits prevents runaway log files or temporary tables from permanently inflating storage tiers.',
        savingsPotential: 'Prevents unintended permanent cost lock-in',
        risk: 'Zero Downtime',
      },
    ],
  },

  vpc: {
    serviceKey: 'vpc',
    serviceName: 'Amazon VPC & Networking',
    category: 'Networking',
    iconName: 'Globe',
    description: 'Isolated cloud network, NAT Gateways, Transit Gateways, and inter-region peering.',
    commonCostDrivers: [
      { usageType: 'NatGateway-Bytes', description: 'Data processing through NAT Gateway ($0.045 per GB).', impact: 'high' },
      { usageType: 'NatGateway-Hours', description: 'Hourly uptime per deployed NAT Gateway ($0.045/hr = $32.40/mo).', impact: 'medium' },
      { usageType: 'Inter-AZ-DataTransfer', description: 'Network traffic between different Availability Zones ($0.01/GB).', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Deploy Free Gateway VPC Endpoints for Amazon S3 and DynamoDB',
        description: 'Private subnets communicating with S3 or DynamoDB through a NAT Gateway pay $0.045/GB data processing fees. Gateway VPC Endpoints are 100% FREE and route internal traffic directly over AWS private networks, completely bypassing the NAT Gateway.',
        savingsPotential: '100% elimination of S3/DynamoDB NAT processing fees',
        risk: 'Zero Downtime',
        cliCommand: `aws ec2 create-vpc-endpoint \\\n  --vpc-id <VPC_ID> \\\n  --service-name com.amazonaws.<REGION>.s3 \\\n  --route-table-ids <PRIVATE_ROUTE_TABLE_ID>`,
        terraformCode: `resource "aws_vpc_endpoint" "s3" {\n  vpc_id       = aws_vpc.main.id\n  service_name = "com.amazonaws.\${var.region}.s3"\n  route_table_ids = [aws_route_table.private.id]\n}`,
      },
      {
        tier: 'architecture',
        title: 'Consolidate Redundant NAT Gateways in Non-Production VPCs',
        description: 'Development VPCs often deploy 3 NAT Gateways (one per AZ) incurring ~$100/mo in pure idle runtime fees. Non-prod VPCs can safely route through a single centralized NAT Gateway.',
        savingsPotential: '$65.00/month per eliminated NAT Gateway',
        risk: 'Low Risk',
      },
    ],
  },

  cloudwatch: {
    serviceKey: 'cloudwatch',
    serviceName: 'Amazon CloudWatch',
    category: 'Monitoring & Logs',
    iconName: 'Sliders',
    description: 'Observability service for metrics, log retention, alarms, and container insights.',
    commonCostDrivers: [
      { usageType: 'DataScanned-Bytes (Logs)', description: 'Log ingestion volume ($0.50 per GB).', impact: 'high' },
      { usageType: 'TimedStorage-ByteHrs (Log Archive)', description: 'Perpetual log storage ($0.03 per GB-month).', impact: 'high' },
      { usageType: 'MetricMonitorUsage', description: 'Custom metrics ($0.30 per metric/month).', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Enforce 30-Day or 90-Day Retention on Log Groups (Fix "Never Expire")',
        description: 'AWS defaults CloudWatch log group retention to "Never expire". Over months and years, old debug logs accumulate indefinitely. Setting retention to 30 or 90 days caps storage costs forever.',
        savingsPotential: '50% - 90% reduction in log storage accumulation',
        risk: 'Zero Downtime',
        cliCommand: `aws logs put-retention-policy \\\n  --log-group-name <LOG_GROUP_NAME> \\\n  --retention-in-days 30`,
        terraformCode: `resource "aws_cloudwatch_log_group" "app_logs" {\n  name              = "/aws/app/prod"\n  retention_in_days = 30 # Default was Never Expire\n}`,
      },
      {
        tier: 'architecture',
        title: 'Tune Application Log Levels from DEBUG to INFO in Production',
        description: 'Ingestion fees are $0.50/GB. Verbose debug logs from high-throughput microservices generate dozens of gigabytes of repetitive ingestion noise. Lowering log level to INFO or WARN cuts ingestion bills dramatically.',
        savingsPotential: '40% - 80% ingestion fee reduction',
        risk: 'Zero Downtime',
      },
    ],
  },

  lambda: {
    serviceKey: 'lambda',
    serviceName: 'AWS Lambda',
    category: 'Serverless Compute',
    iconName: 'Zap',
    description: 'Serverless compute service that runs code in response to events.',
    commonCostDrivers: [
      { usageType: 'Duration (GB-Seconds)', description: 'Execution duration multiplied by configured memory.', impact: 'high' },
      { usageType: 'RequestCount', description: 'Number of function invocations ($0.20 per 1M).', impact: 'medium' },
      { usageType: 'ProvisionedConcurrency', description: 'Pre-warmed runtime capacity for low-latency endpoints.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Migrate Function Runtime Architecture to ARM64 (Graviton)',
        description: 'AWS Lambda on ARM64 Graviton executes code with identical or faster performance while charging 20% less per GB-second.',
        savingsPotential: '20% direct execution cost reduction',
        risk: 'Zero Downtime',
        cliCommand: `aws lambda update-function-configuration \\\n  --function-name <FUNCTION_NAME> \\\n  --architectures arm64`,
        terraformCode: `resource "aws_lambda_function" "api" {\n  architectures = ["arm64"]\n}`,
      },
      {
        tier: 'architecture',
        title: 'Rightsize Memory Allocation Using Power Tuning',
        description: 'Allocating too much memory inflates the GB-second rate; allocating too little throttles CPU and increases duration. Running the open-source AWS Lambda Power Tuning state machine pinpoints the exact sweet spot for cost-optimal execution.',
        savingsPotential: '15% - 40% reduction in GB-seconds',
        risk: 'Low Risk',
      },
    ],
  },

  dynamodb: {
    serviceKey: 'dynamodb',
    serviceName: 'Amazon DynamoDB',
    category: 'NoSQL Database',
    iconName: 'Layers',
    description: 'Fast, flexible NoSQL database service for single-digit millisecond latency.',
    commonCostDrivers: [
      { usageType: 'PayPerRequestThroughput', description: 'On-Demand read/write request units ($1.25 per 1M writes).', impact: 'high' },
      { usageType: 'TimedStorage-ByteHrs', description: 'Table data and index storage ($0.25/GB-month).', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Enable Time to Live (TTL) on Ephemeral Sessions and Event Tables',
        description: 'Temporary sessions, request tokens, and activity events stored indefinitely waste table storage. Enabling native TTL deletes expired items automatically at zero cost.',
        savingsPotential: '25% - 50% table storage reduction',
        risk: 'Zero Downtime',
        cliCommand: `aws dynamodb update-time-to-live \\\n  --table-name <TABLE_NAME> \\\n  --time-to-live-specification "Enabled=true, AttributeName=expiresAt"`,
      },
      {
        tier: 'architecture',
        title: 'Switch Predictable Workloads from On-Demand to Provisioned + Auto Scaling',
        description: 'On-Demand capacity is 5-7x more expensive per request than Provisioned capacity. For steady production workloads, switching to Provisioned capacity with target tracking auto-scaling delivers massive savings.',
        savingsPotential: 'Up to 70% reduction in read/write costs',
        risk: 'Low Risk',
      },
    ],
  },

  ebs: {
    serviceKey: 'ebs',
    serviceName: 'Amazon Elastic Block Store (EBS)',
    category: 'Storage',
    iconName: 'HardDrive',
    description: 'High-performance block storage volumes for EC2 instances.',
    commonCostDrivers: [
      { usageType: 'VolumeUsage.gp2', description: 'Legacy general purpose storage ($0.10/GB-month).', impact: 'high' },
      { usageType: 'UnattachedVolumes', description: 'Volumes left detached while continuing to incur hourly charges.', impact: 'medium' },
      { usageType: 'SnapshotUsage', description: 'Cumulative historical backups stored in S3 tier.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Upgrade All gp2 Volumes to Modern gp3 Storage',
        description: 'gp3 costs 20% less than gp2 ($0.08 vs $0.10/GB) and provides a baseline 3,000 IOPS and 125 MB/s throughput regardless of size with zero downtime.',
        savingsPotential: '20% direct storage reduction + 3,000 IOPS free',
        risk: 'Zero Downtime',
        cliCommand: `aws ec2 modify-volume --volume-id <VOLUME_ID> --volume-type gp3`,
        terraformCode: `resource "aws_ebs_volume" "disk" {\n  type = "gp3"\n}`,
      },
    ],
  },

  elasticache: {
    serviceKey: 'elasticache',
    serviceName: 'Amazon ElastiCache (Redis & Memcached)',
    category: 'Database & In-Memory',
    iconName: 'Server',
    description: 'In-memory data store and cache service providing sub-millisecond response times.',
    commonCostDrivers: [
      { usageType: 'NodeUsage (Redis/Memcached)', description: 'Hourly rates for cache node types (r5, m5, r7g).', impact: 'high' },
      { usageType: 'Multi-AZ Replication', description: 'Redundant replica nodes in secondary Availability Zones.', impact: 'medium' },
      { usageType: 'Data Tiering Memory', description: 'High memory cache nodes storing cold keys without NVMe tiering.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Upgrade Cache Nodes to AWS Graviton3 (cache.r7g / cache.m7g)',
        description: 'Migrate legacy Intel/AMD nodes to ARM64 Graviton3. Delivers a direct 20% price cut and up to 30% higher throughput with managed online modification.',
        savingsPotential: '20% direct price reduction + 30% throughput',
        risk: 'Zero Downtime',
        cliCommand: `aws elasticache modify-replication-group --replication-group-id <CLUSTER_ID> --cache-node-type cache.r7g.large --apply-immediately`,
        terraformCode: `resource "aws_elasticache_replication_group" "cache" {\n  node_type = "cache.r7g.large" # Graviton3\n}`,
      },
      {
        tier: 'architecture',
        title: 'Enable ElastiCache Data Tiering on Large Redis Datasets (r7gd NVMe)',
        description: 'For clusters with >50GB RAM, Data Tiering automatically keeps hot keys in memory while storing colder keys on NVMe SSDs, slashing memory costs by up to 60%.',
        savingsPotential: '45% to 60% reduction in cluster memory spend',
        risk: 'Requires Planning',
        cliCommand: `aws elasticache modify-replication-group --replication-group-id <CLUSTER_ID> --cache-node-type cache.r7gd.xlarge --data-tiering-enabled --apply-immediately`,
        terraformCode: `resource "aws_elasticache_replication_group" "cache" {\n  node_type            = "cache.r7gd.xlarge"\n  data_tiering_enabled = true\n}`,
      },
      {
        tier: 'governance',
        title: 'De-provision Multi-AZ Standbys on Non-Production Clusters',
        description: 'Development and staging Redis clusters do not require high availability failover replicas. Removing redundant replica nodes cuts non-prod cache bills in half.',
        savingsPotential: '50% cut on non-prod cache nodes',
        risk: 'Zero Downtime',
      },
    ],
  },

  ecs: {
    serviceKey: 'ecs',
    serviceName: 'Amazon Elastic Container Service (ECS & Fargate)',
    category: 'Compute & Containers',
    iconName: 'Boxes',
    description: 'Fully managed container orchestration service running Docker containers on AWS Fargate or EC2.',
    commonCostDrivers: [
      { usageType: 'Fargate:vCPU-Hours', description: 'Compute allocated per container task.', impact: 'high' },
      { usageType: 'Fargate:GB-Hours', description: 'Memory allocated per container task.', impact: 'high' },
      { usageType: 'DataTransfer-Regional-Bytes', description: 'Inter-AZ traffic between tasks and databases.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Adopt Fargate Spot for Stateless & Scalable Tasks',
        description: 'Configure a mixed capacity provider strategy (base = 2 on On-Demand, weight = 4 on Fargate Spot) to capture up to 70% discounts on container burst capacity.',
        savingsPotential: '50% - 70% on burst task capacity',
        risk: 'Low Risk',
        cliCommand: `aws ecs update-service --cluster <CLUSTER> --service <SERVICE> --capacity-provider-strategy "capacityProvider=FARGATE,weight=1,base=2" "capacityProvider=FARGATE_SPOT,weight=4"`,
        terraformCode: `resource "aws_ecs_service" "app" {\n  capacity_provider_strategy {\n    capacity_provider = "FARGATE"\n    weight            = 1\n    base              = 2\n  }\n  capacity_provider_strategy {\n    capacity_provider = "FARGATE_SPOT"\n    weight            = 4\n  }\n}`,
      },
      {
        tier: 'architecture',
        title: 'Modernize Container Task Definitions to ARM64 Graviton',
        description: 'Setting runtime_platform cpu_architecture to ARM64 delivers a direct 20% discount on Fargate vCPU and memory rates.',
        savingsPotential: '20% direct reduction on compute & memory',
        risk: 'Zero Downtime',
        terraformCode: `resource "aws_ecs_task_definition" "app" {\n  runtime_platform {\n    operating_system_family = "LINUX"\n    cpu_architecture        = "ARM64"\n  }\n}`,
      },
      {
        tier: 'governance',
        title: 'Rightsize Over-Allocated Task vCPU and Memory Limits',
        description: 'Audit CloudWatch task telemetry to eliminate over-provisioned tasks requesting 4 vCPU / 8GB RAM when actual peak consumption is under 500MB.',
        savingsPotential: '40% - 75% on rightsized services',
        risk: 'Low Risk',
      },
    ],
  },

  opensearch: {
    serviceKey: 'opensearch',
    serviceName: 'Amazon OpenSearch Service',
    category: 'Analytics & Search',
    iconName: 'Search',
    description: 'Managed search, observability, and log analytics engine powered by OpenSearch and Elasticsearch.',
    commonCostDrivers: [
      { usageType: 'DataNodes (r5/r7g)', description: 'Hourly compute for indexing and real-time search queries.', impact: 'high' },
      { usageType: 'EBS Storage (gp3/io1)', description: 'Hot block storage attached to data nodes ($0.122/GB-mo).', impact: 'high' },
      { usageType: 'Dedicated Master Nodes', description: '3x master nodes managing cluster state and shard coordination.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Enable UltraWarm Storage Tiering with ISM Policies',
        description: 'Migrating historical indices (>7 days) from hot SSDs to S3-backed UltraWarm nodes cuts storage costs by up to 80% with zero downtime.',
        savingsPotential: '50% - 80% cut on historical log storage',
        risk: 'Zero Downtime',
        cliCommand: `aws opensearch update-domain-config --domain-name <DOMAIN> --warm-enabled --warm-type ultrawarm1.medium.search --warm-count 2`,
        terraformCode: `resource "aws_opensearch_domain" "search" {\n  cluster_config {\n    warm_enabled = true\n    warm_type    = "ultrawarm1.medium.search"\n    warm_count   = 2\n  }\n}`,
      },
      {
        tier: 'architecture',
        title: 'Upgrade Data and Master Nodes to Graviton3 (r7g.search)',
        description: 'Modernizing Intel nodes to ARM64 Graviton3 provides an automatic 20% price cut and up to 25% higher indexing throughput.',
        savingsPotential: '20% direct price reduction',
        risk: 'Zero Downtime',
        cliCommand: `aws opensearch update-domain-config --domain-name <DOMAIN> --cluster-config "InstanceType=r7g.large.search"`,
        terraformCode: `resource "aws_opensearch_domain" "search" {\n  cluster_config {\n    instance_type = "r7g.large.search"\n  }\n}`,
      },
      {
        tier: 'governance',
        title: 'Enable Cold Storage for Long-Term Audit Logs',
        description: 'Cold storage detaches compute from older logs while keeping them searchable on demand, saving up to 93% compared to hot storage.',
        savingsPotential: '90%+ reduction for compliance archives',
        risk: 'Zero Downtime',
      },
    ],
  },

  apigateway: {
    serviceKey: 'apigateway',
    serviceName: 'Amazon API Gateway',
    category: 'Application Integration & Ingress',
    iconName: 'Globe',
    description: 'Managed API ingress service for REST, HTTP, and WebSocket APIs.',
    commonCostDrivers: [
      { usageType: 'RestApi-Requests', description: 'Legacy v1 REST API requests ($3.50 per 1M).', impact: 'high' },
      { usageType: 'HttpApi-Requests', description: 'Modern v2 HTTP API requests ($1.00 per 1M).', impact: 'medium' },
      { usageType: 'DataTransfer-Out-Bytes', description: 'Egress payload transfer to Internet clients.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Migrate REST APIs to HTTP APIs (71% Cost Reduction)',
        description: 'HTTP APIs cost $1.00/M vs $3.50/M for REST APIs with lower latency and native OIDC authorization.',
        savingsPotential: '71% cut on API Gateway request charges',
        risk: 'Low Risk',
        cliCommand: `aws apigatewayv2 create-api --name <API_NAME>-v2 --protocol-type HTTP`,
        terraformCode: `resource "aws_apigatewayv2_api" "http" {\n  name          = "api-v2"\n  protocol_type = "HTTP"\n}`,
      },
    ],
  },

  eventbridge: {
    serviceKey: 'eventbridge',
    serviceName: 'Amazon EventBridge',
    category: 'Application Integration & Event-Driven',
    iconName: 'Workflow',
    description: 'Serverless event bus that connects applications using real-time data from SaaS apps, AWS services, and custom microservices.',
    commonCostDrivers: [
      { usageType: 'Custom-Events-Ingested', description: 'Events published to custom or partner event buses ($1.00 per 1M).', impact: 'high' },
      { usageType: 'Cross-Region-Events', description: 'Cross-region and cross-account event routing and data egress.', impact: 'medium' },
      { usageType: 'EventBridge-Pipes-Requests', description: 'Point-to-point event filtering, transformation, and enrichment ($0.40 per 1M).', impact: 'low' },
      { usageType: 'Event-Archives & Replays', description: 'Stored event payload archive storage ($0.10/GB/mo) and replay requests.', impact: 'low' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Add Content-Based Filtering on Rules to Prevent Downstream Waste',
        description: 'Unfiltered event rules invoke downstream targets (such as Lambda functions or Step Functions) on every single event, multiplying compute costs. EventBridge provides native JSON pattern filtering at $0.00 cost. Adding pattern filters at the bus level prevents 70%+ of unnecessary downstream Lambda executions.',
        savingsPotential: '50% - 80% on Downstream Lambda & Step Functions spend',
        risk: 'Zero Downtime',
        cliCommand: `aws events put-rule \\\n  --name "filter-order-events" \\\n  --event-bus-name "custom-app-bus" \\\n  --event-pattern '{"detail": {"status": ["completed", "refunded"]}}'`,
        terraformCode: `resource "aws_cloudwatch_event_rule" "filtered" {\n  name           = "filter-order-events"\n  event_bus_name = "custom-app-bus"\n\n  event_pattern = jsonencode({\n    detail = {\n      status = ["completed", "refunded"]\n    }\n  })\n}`,
        consoleGuide: `1. Open AWS EventBridge Console > Rules > Select your rule.\n2. In Event Pattern, select Custom pattern (JSON editor).\n3. Add specific field filters (e.g. {"detail": {"status": ["completed"]}}) so only relevant events trigger targets.\n4. Save changes.`,
      },
      {
        tier: 'immediate',
        title: 'Use EventBridge Scheduler Universal SDK Targets (Eliminate Lambda Wrappers)',
        description: 'Legacy architectures deploy custom Lambda functions merely to make AWS API calls (e.g. starting/stopping RDS clusters, rebooting EC2, starting ECS tasks). EventBridge Scheduler can invoke over 270 AWS services directly via "arn:aws:scheduler:::aws-sdk:<service>:<action>". Migrating scheduled tasks to direct SDK targets eliminates Lambda cold starts, execution charges, and maintenance overhead.',
        savingsPotential: '100% elimination of Lambda execution fees for cron jobs',
        risk: 'Zero Downtime',
        cliCommand: `aws scheduler create-schedule \\\n  --name "start-rds-morning" \\\n  --schedule-expression "cron(0 10 ? * MON-FRI *)" \\\n  --flexible-time-window '{"Mode": "OFF"}' \\\n  --target '{\n    "Arn": "arn:aws:scheduler:::aws-sdk:rds:startDBCluster",\n    "RoleArn": "arn:aws:iam::<ACCOUNT_ID>:role/SchedulerRole",\n    "Input": "{\\"DbClusterIdentifier\\": \\"<CLUSTER_ID>\\"}"\n  }'`,
        terraformCode: `resource "aws_scheduler_schedule" "direct_sdk" {\n  name       = "start-rds-morning"\n  group_name = "default"\n\n  flexible_time_window {\n    mode = "OFF"\n  }\n\n  schedule_expression = "cron(0 10 ? * MON-FRI *)"\n\n  target {\n    arn      = "arn:aws:scheduler:::aws-sdk:rds:startDBCluster"\n    role_arn = aws_iam_role.scheduler.arn\n    input    = jsonencode({ DbClusterIdentifier = "<CLUSTER_ID>" })\n  }\n}`,
        consoleGuide: `1. Open EventBridge Console > Schedules > Create schedule.\n2. Set your cron expression and timezone.\n3. Under Target, select "All APIs" (Universal SDK target) > Choose your AWS service and action.\n4. Attach an IAM execution role with permissions for that action > Click Create.`,
      },
      {
        tier: 'architecture',
        title: 'Enforce Event Archive Retention Periods & Dead-Letter Queues (DLQs)',
        description: 'EventBridge event archives default to indefinite retention, continuously accumulating storage fees at $0.10/GB/month. Setting a 14-to-30-day retention policy purges obsolete payloads automatically. Furthermore, attaching SQS Dead-Letter Queues (DLQs) to event rules catches failed event deliveries before automated retries cascade into billing spikes.',
        savingsPotential: '30% - 60% on EventBridge Storage & retry costs',
        risk: 'Low Risk',
        cliCommand: `aws events update-archive \\\n  --archive-name "app-events-archive" \\\n  --retention-days 14`,
        terraformCode: `resource "aws_cloudwatch_event_archive" "bounded" {\n  name             = "app-events-archive"\n  event_source_arn = aws_cloudwatch_event_bus.app.arn\n  retention_days   = 14\n}`,
        consoleGuide: `1. Open EventBridge Console > Event buses > Archives.\n2. Select your archive > Edit Archive.\n3. In Retention period, change from "Indefinite" to 14 or 30 days.\n4. Attach an SQS DLQ to all rule targets to capture failed deliveries.`,
      },
    ],
  },

  bedrock: {
    serviceKey: 'bedrock',
    serviceName: 'Amazon Bedrock',
    category: 'AI & Machine Learning',
    iconName: 'Bot',
    description: 'Fully managed foundation model inference, prompt caching, batch inference, and guardrails.',
    commonCostDrivers: [
      { usageType: 'InputTokenCount / OutputTokenCount', description: 'Per-token charges that vary up to 200x between frontier and economy models.', impact: 'high' },
      { usageType: 'ProvisionedModelThroughput', description: 'Hourly Model Unit commitments billed regardless of actual token utilization.', impact: 'high' },
      { usageType: 'Guardrails / KnowledgeBases', description: 'Per-text-unit guardrail evaluation and vector retrieval charges.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Set CloudWatch Token-Velocity Alarms Before Monthly Overspend',
        description: 'Cost Explorer lags by up to 24 hours. Monitoring AWS/Bedrock InputTokenCount and OutputTokenCount on 5-minute CloudWatch intervals catches runaway agent loops and prompt-injection floods before they burn thousands of dollars.',
        savingsPotential: 'Caps runaway token bills within 5 minutes',
        risk: 'Zero Downtime',
        cliCommand: `aws cloudwatch put-metric-alarm --alarm-name "bedrock-input-token-spike" --namespace "AWS/Bedrock" --metric-name "InputTokenCount" --statistic Sum --period 300 --threshold 2000000 --comparison-operator GreaterThanThreshold --evaluation-periods 1`,
        terraformCode: `resource "aws_cloudwatch_metric_alarm" "bedrock_tokens" {\n  alarm_name          = "bedrock-input-token-spike"\n  comparison_operator = "GreaterThanThreshold"\n  evaluation_periods  = 1\n  metric_name         = "InputTokenCount"\n  namespace           = "AWS/Bedrock"\n  period              = 300\n  statistic           = "Sum"\n  threshold           = 2000000\n}`,
        consoleGuide: `1. Open CloudWatch Console > Alarms > Create alarm.\n2. Select Metric > AWS/Bedrock > InputTokenCount.\n3. Set Period to 5 minutes and Statistic to Sum.\n4. Attach SNS topic for Slack/PagerDuty alerts.`,
      },
      {
        tier: 'architecture',
        title: 'Route Classification & Extraction to Haiku / Nova Lite and Enable Prompt Caching',
        description: 'Routing simple classification, extraction, and short Q&A traffic from frontier models (Opus/Sonnet) to Claude 3.5 Haiku or Amazon Nova Lite reduces token spend by 70-95%. Combining with Prompt Caching cuts repeated system-prompt input fees by up to 90%.',
        savingsPotential: '50% - 90% on Bedrock token spend',
        risk: 'Low Risk',
        consoleGuide: `1. Evaluate candidate models on sample production prompts in FinPilot AI Monitor.\n2. Route low-complexity intents to Haiku/Nova Lite.\n3. Add cachePoint blocks to shared system prompts and RAG prefixes.`,
      },
      {
        tier: 'governance',
        title: 'Shift Async Workloads to Bedrock Batch Inference',
        description: 'Bedrock Batch Inference processes S3 JSONL prompt batches at a 50% discount compared to real-time InvokeModel/Converse calls.',
        savingsPotential: '50% discount on async workloads',
        risk: 'Low Risk',
        cliCommand: `aws bedrock create-model-invocation-job --job-name "nightly-eval-batch" --role-arn <ROLE_ARN> --model-id anthropic.claude-3-5-sonnet-20241022-v2:0 --input-data-config '{"s3InputDataConfig":{"s3Uri":"s3://<BUCKET>/in.jsonl"}}' --output-data-config '{"s3OutputDataConfig":{"s3Uri":"s3://<BUCKET>/out/"}}'`,
      },
    ],
  },

  sagemaker: {
    serviceKey: 'sagemaker',
    serviceName: 'Amazon SageMaker',
    category: 'AI & Machine Learning',
    iconName: 'Cpu',
    description: 'Managed ML training, real-time GPU inference endpoints, and serverless inference.',
    commonCostDrivers: [
      { usageType: 'ml.g5 / ml.p4d Endpoint Hours', description: '24/7 GPU instance charges even when Invocations = 0.', impact: 'high' },
      { usageType: 'Studio / Notebook Instances', description: 'Forgotten dev GPU notebooks left running overnight.', impact: 'medium' },
    ],
    strategies: [
      {
        tier: 'immediate',
        title: 'Delete or Scale-to-Zero Idle SageMaker GPU Endpoints',
        description: 'Real-time SageMaker GPU endpoints (e.g., ml.g5.12xlarge at $7.09/hr) bill continuously even with zero traffic. Delete unused dev endpoints or configure Application Auto Scaling with min-capacity 0.',
        savingsPotential: '80% - 100% on idle GPU endpoints',
        risk: 'Low Risk',
        cliCommand: `aws sagemaker delete-endpoint --endpoint-name <ENDPOINT_NAME>`,
      },
      {
        tier: 'architecture',
        title: 'Migrate Spiky Endpoints to SageMaker Serverless Inference',
        description: 'For intermittent inference traffic with cold-start tolerance, SageMaker Serverless Inference bills strictly per millisecond of compute + memory instead of 24/7 GPU instances.',
        savingsPotential: '60% - 85% for low-duty-cycle models',
        risk: 'Requires Planning',
      },
    ],
  },
};

/**
 * Helper to match an AWS service name to its canonical strategy key.
 */
export function getServiceStrategyKey(rawServiceName: string): string {
  const lower = rawServiceName.toLowerCase();
  if (lower.includes('bedrock')) return 'bedrock';
  if (lower.includes('sagemaker')) return 'sagemaker';
  if (lower.includes('eventbridge') || lower.includes('cloudwatch events') || lower.includes('events')) return 'eventbridge';
  if (lower.includes('cloudfront')) return 'cloudfront';
  if (lower.includes('route 53') || lower.includes('route53')) return 'route53';
  if (lower.includes('simple storage service') || lower.includes('s3')) return 's3';
  if (lower.includes('elastic compute cloud') || lower.includes('ec2')) return 'ec2';
  if (lower.includes('relational database') || lower.includes('rds')) return 'rds';
  if (lower.includes('virtual private cloud') || lower.includes('vpc') || lower.includes('nat gateway')) return 'vpc';
  if (lower.includes('lambda')) return 'lambda';
  if (lower.includes('api gateway') || lower.includes('apigateway')) return 'apigateway';
  if (lower.includes('cloudwatch')) return 'cloudwatch';
  if (lower.includes('dynamodb')) return 'dynamodb';
  if (lower.includes('elastic block store') || lower.includes('ebs')) return 'ebs';
  if (lower.includes('elasticache') || lower.includes('redis') || lower.includes('memcached')) return 'elasticache';
  if (lower.includes('elastic container') || lower.includes('ecs') || lower.includes('fargate')) return 'ecs';
  if (lower.includes('opensearch') || lower.includes('elasticsearch')) return 'opensearch';
  return 'other';
}

