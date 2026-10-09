import {
  TransferCategory,
  TransferFlow,
  TopTalkerResource,
  CategoryBreakdown,
  FlowLogQueryTemplate,
  DataTransferSummary,
} from './types';

// ─── Production Inventory of Data Transfer Flows ─────────────────────────────
export const MOCK_TRANSFER_FLOWS: TransferFlow[] = [
  {
    id: 'flow-nat-s3-analytics',
    sourceResource: 'eks-node-group-analytics',
    sourceType: 'EKS Worker NodePool (Private)',
    sourceVpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    sourceAvailabilityZone: 'us-east-1a',
    destination: 's3.us-east-1.amazonaws.com',
    destinationType: 's3',
    category: 'nat_gateway',
    region: 'us-east-1',
    monthlyVolumeGb: 12400,
    ratePerGb: 0.045,
    monthlyCostUsd: 558.0,
    optimizedCostUsd: 0.0,
    potentialSavingsUsd: 558.0,
    savingsPercentage: 100,
    remediationType: 's3_gateway_endpoint',
    recommendationTitle: 'Provision S3 VPC Gateway Endpoint (100% Free)',
    recommendationDetail:
      'Private subnet workloads currently send 12.4 TB/mo of S3 analytics traffic through NAT Gateway (nat-01a2b3c4d5e6f7g8h), incurring $0.045/GB in unnecessary data processing charges. Deploying an AWS Gateway Endpoint for S3 is completely free and routes S3 traffic directly over the AWS private network backbone.',
    terraformSnippet: `resource "aws_vpc_endpoint" "s3_gateway" {
  vpc_id            = "vpc-0a1b2c3d4e5f6g7h8"
  service_name      = "com.amazonaws.us-east-1.s3"
  vpc_endpoint_type = "Gateway"

  route_table_ids = [
    aws_route_table.private_a.id,
    aws_route_table.private_b.id,
  ]

  tags = {
    Name        = "vpce-s3-gateway-finpilot"
    Environment = "production"
    ManagedBy   = "Terraform"
  }
}`,
    cliRemediation:
      'aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d4e5f6g7h8 --service-name com.amazonaws.us-east-1.s3 --route-table-ids rtb-01a2b3c4d5e6 rtb-07f8e9d0a1b2',
    athenaDiagnosticQuery: `SELECT 
    srcaddr, 
    dstaddr, 
    SUM(bytes) / 1024 / 1024 / 1024 AS total_gb, 
    (SUM(bytes) / 1024 / 1024 / 1024) * 0.045 AS estimated_nat_cost_usd
FROM vpc_flow_logs
WHERE dstaddr IN (SELECT ip_prefix FROM aws_ip_ranges WHERE service = 'AMAZON' AND region = 'us-east-1')
GROUP BY srcaddr, dstaddr
ORDER BY total_gb DESC
LIMIT 15;`,
  },
  {
    id: 'flow-nat-ecr-pulls',
    sourceResource: 'eks-node-group-production',
    sourceType: 'EKS Worker NodePool (Private)',
    sourceVpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    sourceAvailabilityZone: 'us-east-1a',
    destination: 'api.ecr.us-east-1.amazonaws.com',
    destinationType: 's3',
    category: 'nat_gateway',
    region: 'us-east-1',
    monthlyVolumeGb: 6800,
    ratePerGb: 0.045,
    monthlyCostUsd: 306.0,
    optimizedCostUsd: 68.0,
    potentialSavingsUsd: 238.0,
    savingsPercentage: 77.8,
    remediationType: 'interface_endpoint',
    recommendationTitle: 'Provision ECR PrivateLink Interface Endpoints',
    recommendationDetail:
      'Container image pulls and layer downloads from Amazon ECR route through the public NAT Gateway. Deploying AWS PrivateLink Interface Endpoints for ECR reduces the processing fee from $0.045/GB to $0.01/GB.',
    terraformSnippet: `resource "aws_vpc_endpoint" "ecr_api" {
  vpc_id              = "vpc-0a1b2c3d4e5f6g7h8"
  service_name        = "com.amazonaws.us-east-1.ecr.api"
  vpc_endpoint_type   = "Interface"
  private_dns_enabled = true
  subnet_ids          = [aws_subnet.private_a.id, aws_subnet.private_b.id]
  security_group_ids  = [aws_security_group.vpce_ecr.id]
}

resource "aws_vpc_endpoint" "ecr_dkr" {
  vpc_id              = "vpc-0a1b2c3d4e5f6g7h8"
  service_name        = "com.amazonaws.us-east-1.ecr.dkr"
  vpc_endpoint_type   = "Interface"
  private_dns_enabled = true
  subnet_ids          = [aws_subnet.private_a.id, aws_subnet.private_b.id]
  security_group_ids  = [aws_security_group.vpce_ecr.id]
}`,
    cliRemediation:
      'aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d4e5f6g7h8 --service-name com.amazonaws.us-east-1.ecr.dkr --vpc-endpoint-type Interface --subnet-ids subnet-01a2 subnet-02b3 --security-group-ids sg-03c4',
    athenaDiagnosticQuery: `SELECT 
    srcaddr, 
    dstaddr, 
    SUM(bytes) / 1024 / 1024 / 1024 AS total_gb
FROM vpc_flow_logs
WHERE pkt_dstaddr LIKE '%.ecr.us-east-1.amazonaws.com'
GROUP BY srcaddr, dstaddr
ORDER BY total_gb DESC;`,
  },
  {
    id: 'flow-nat-dynamodb',
    sourceResource: 'microservices-fleet-private',
    sourceType: 'ECS Fargate Tasks',
    sourceVpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    sourceAvailabilityZone: 'us-east-1b',
    destination: 'dynamodb.us-east-1.amazonaws.com',
    destinationType: 'dynamodb',
    category: 'nat_gateway',
    region: 'us-east-1',
    monthlyVolumeGb: 3200,
    ratePerGb: 0.045,
    monthlyCostUsd: 144.0,
    optimizedCostUsd: 0.0,
    potentialSavingsUsd: 144.0,
    savingsPercentage: 100,
    remediationType: 'dynamodb_gateway_endpoint',
    recommendationTitle: 'Provision DynamoDB VPC Gateway Endpoint (100% Free)',
    recommendationDetail:
      'High-throughput DynamoDB batch queries from private ECS containers are traversing NAT Gateway at $0.045/GB. Creating a free DynamoDB Gateway Endpoint bypasses NAT Gateway entirely with zero ingress/egress surcharges.',
    terraformSnippet: `resource "aws_vpc_endpoint" "dynamodb_gateway" {
  vpc_id            = "vpc-0a1b2c3d4e5f6g7h8"
  service_name      = "com.amazonaws.us-east-1.dynamodb"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = [aws_route_table.private_a.id, aws_route_table.private_b.id]
}`,
    cliRemediation:
      'aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d4e5f6g7h8 --service-name com.amazonaws.us-east-1.dynamodb --route-table-ids rtb-01a2b3c4d5e6',
    athenaDiagnosticQuery: `SELECT 
    srcaddr, 
    COUNT(*) AS total_connections,
    SUM(bytes) / 1024 / 1024 AS mb_transferred
FROM vpc_flow_logs
WHERE dstport = 443
GROUP BY srcaddr
ORDER BY mb_transferred DESC
LIMIT 10;`,
  },
  {
    id: 'flow-cross-az-microservices',
    sourceResource: 'order-api-fleet (us-east-1a)',
    sourceType: 'EKS Pods (Zone A)',
    sourceVpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    sourceAvailabilityZone: 'us-east-1a',
    destination: 'inventory-svc (us-east-1b & 1c)',
    destinationType: 'other_az',
    category: 'cross_az',
    region: 'us-east-1',
    monthlyVolumeGb: 18500,
    ratePerGb: 0.02,
    monthlyCostUsd: 370.0,
    optimizedCostUsd: 111.0,
    potentialSavingsUsd: 259.0,
    savingsPercentage: 70.0,
    remediationType: 'k8s_topology_routing',
    recommendationTitle: 'Enable Kubernetes Topology Aware Routing',
    recommendationDetail:
      'Inter-service gRPC and REST requests between pods randomly traverse Availability Zones, incurring $0.02/GB round-trip ($0.01 in + $0.01 out). Setting topology routing instructs CoreDNS and kube-proxy to route traffic to pods located in the same Availability Zone, eliminating ~70% of inter-AZ transit.',
    terraformSnippet: `# Kubernetes Service annotation for Kubernetes 1.27+
apiVersion: v1
kind: Service
metadata:
  name: inventory-svc
  namespace: production
  annotations:
    service.kubernetes.io/topology-mode: "Auto"
spec:
  selector:
    app: inventory-svc
  ports:
    - protocol: TCP
      port: 8080
      targetPort: 8080`,
    cliRemediation:
      'kubectl annotate service inventory-svc -n production service.kubernetes.io/topology-mode=Auto --overwrite',
    athenaDiagnosticQuery: `SELECT 
    srcaddr, 
    dstaddr, 
    src_az, 
    dst_az, 
    SUM(bytes) / 1024 / 1024 / 1024 AS cross_az_gb,
    (SUM(bytes) / 1024 / 1024 / 1024) * 0.02 AS cost_usd
FROM vpc_flow_logs
WHERE src_az != dst_az
GROUP BY srcaddr, dstaddr, src_az, dst_az
ORDER BY cross_az_gb DESC
LIMIT 20;`,
  },
  {
    id: 'flow-cross-az-rds-replica',
    sourceResource: 'billing-db-primary (us-east-1a)',
    sourceType: 'RDS PostgreSQL Master',
    sourceVpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    sourceAvailabilityZone: 'us-east-1a',
    destination: 'billing-reporting-replica (us-east-1b)',
    destinationType: 'other_az',
    category: 'cross_az',
    region: 'us-east-1',
    monthlyVolumeGb: 6500,
    ratePerGb: 0.02,
    monthlyCostUsd: 130.0,
    optimizedCostUsd: 39.0,
    potentialSavingsUsd: 91.0,
    savingsPercentage: 70.0,
    remediationType: 'k8s_topology_routing',
    recommendationTitle: 'Co-locate Reporting Read Replicas in Primary Zone',
    recommendationDetail:
      'High-throughput analytical pipelines query an RDS read replica stationed in us-east-1b while the primary publisher sits in us-east-1a. Migrating heavy analytics workers or placing a replica in us-east-1a cuts cross-AZ sync traffic.',
    terraformSnippet: `resource "aws_db_instance" "reporting_replica" {
  identifier          = "billing-reporting-replica-1a"
  replicate_source_db = aws_db_instance.billing_primary.identifier
  instance_class      = "db.r6g.large"
  availability_zone   = "us-east-1a" # Align with primary AZ to eliminate $0.02/GB transfer
  skip_final_snapshot = true
}`,
    cliRemediation:
      'aws rds create-db-instance-read-replica --db-instance-identifier billing-reporting-replica-1a --source-db-instance-identifier billing-prod-master --availability-zone us-east-1a',
    athenaDiagnosticQuery: `SELECT 
    srcaddr, 
    dstaddr, 
    SUM(bytes) / 1024 / 1024 / 1024 AS gb_transferred
FROM vpc_flow_logs
WHERE srcaddr = '10.0.1.45' AND dstport = 5432
GROUP BY srcaddr, dstaddr;`,
  },
  {
    id: 'flow-internet-alb-ingress',
    sourceResource: 'alb-prod-external-ingress',
    sourceType: 'Application Load Balancer',
    sourceVpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    sourceAvailabilityZone: 'Multi-AZ',
    destination: 'Public Internet (Global Users)',
    destinationType: 'internet',
    category: 'internet_egress',
    region: 'us-east-1',
    monthlyVolumeGb: 9200,
    ratePerGb: 0.09,
    monthlyCostUsd: 828.0,
    optimizedCostUsd: 331.2,
    potentialSavingsUsd: 496.8,
    savingsPercentage: 60.0,
    remediationType: 'cloudfront_cdn',
    recommendationTitle: 'Front Public ALB with Amazon CloudFront CDN',
    recommendationDetail:
      'API and static response payloads are served directly from the ALB to the public internet at standard EC2 egress rates ($0.09/GB). Placing CloudFront in front with edge caching (TTL 300s) and Brotli compression offloads ~60% of origin traffic and qualifies for cheaper CloudFront data out pricing.',
    terraformSnippet: `resource "aws_cloudfront_distribution" "alb_cdn" {
  origin {
    domain_name = aws_lb.prod_external.dns_name
    origin_id   = "ALB-Origin"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  enabled         = true
  is_ipv6_enabled = true
  comment         = "FinPilot CDN Shield for Public ALB"

  default_cache_behavior {
    target_origin_id       = "ALB-Origin"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true # Enables gzip and brotli compression
  }
}`,
    cliRemediation:
      'aws cloudfront create-distribution --origin-domain-name prod-alb-123456.us-east-1.elb.amazonaws.com --default-root-object index.html',
    athenaDiagnosticQuery: `SELECT 
    SUM(bytes_sent) / 1024 / 1024 / 1024 AS total_egress_gb,
    client_ip, 
    request_url
FROM alb_access_logs
WHERE status >= 200 AND status < 400
GROUP BY client_ip, request_url
ORDER BY total_egress_gb DESC
LIMIT 10;`,
  },
  {
    id: 'flow-internet-s3-media',
    sourceResource: 'finpilot-public-media-assets',
    sourceType: 'Amazon S3 Bucket',
    sourceVpcId: 'N/A (Global Service)',
    sourceAvailabilityZone: 'Global',
    destination: 'Public Internet (Web Assets & Images)',
    destinationType: 'internet',
    category: 'internet_egress',
    region: 'us-east-1',
    monthlyVolumeGb: 4500,
    ratePerGb: 0.09,
    monthlyCostUsd: 405.0,
    optimizedCostUsd: 141.75,
    potentialSavingsUsd: 263.25,
    savingsPercentage: 65.0,
    remediationType: 'cloudfront_cdn',
    recommendationTitle: 'Route S3 Static Downloads Through CloudFront OAC',
    recommendationDetail:
      'Direct downloads from S3 incur $0.09/GB public data transfer. Deploying CloudFront with Origin Access Control (OAC) makes S3-to-CloudFront data transfer completely $0.00/GB, and edge caching prevents redundant origin pulls.',
    terraformSnippet: `resource "aws_cloudfront_origin_access_control" "s3_oac" {
  name                              = "s3-media-oac"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "s3_cdn" {
  origin {
    domain_name              = aws_s3_bucket.media.bucket_regional_domain_name
    origin_id                = "S3-Media-Bucket"
    origin_access_control_id = aws_cloudfront_origin_access_control.s3_oac.id
  }
  enabled = true
}`,
    cliRemediation:
      'aws cloudfront create-origin-access-control --origin-access-control-config Name=s3-oac,OriginAccessControlOriginType=s3,SigningBehavior=always,SigningProtocol=sigv4',
    athenaDiagnosticQuery: `SELECT 
    bucket_name, 
    key, 
    SUM(bytessent) / 1024 / 1024 / 1024 AS gb_downloaded
FROM s3_access_logs
GROUP BY bucket_name, key
ORDER BY gb_downloaded DESC
LIMIT 15;`,
  },
  {
    id: 'flow-cross-region-dr-replication',
    sourceResource: 'finpilot-db-backups-vault (us-east-1)',
    sourceType: 'Amazon S3 Bucket CRR',
    sourceVpcId: 'N/A (S3 Direct)',
    sourceAvailabilityZone: 'us-east-1',
    destination: 'finpilot-dr-vault-replica (us-west-2)',
    destinationType: 'other_region',
    category: 'cross_region',
    region: 'us-east-1',
    monthlyVolumeGb: 5200,
    ratePerGb: 0.02,
    monthlyCostUsd: 104.0,
    optimizedCostUsd: 62.4,
    potentialSavingsUsd: 41.6,
    savingsPercentage: 40.0,
    remediationType: 'vpc_peering',
    recommendationTitle: 'Enable S3 Batch Delta Sync & Compression for CRR',
    recommendationDetail:
      'Cross-Region S3 replication pushes uncompressed transaction logs and snapshots from us-east-1 to us-west-2 at $0.02/GB. Enabling gzip/zstd archive compression prior to upload reduces cross-region transfer payload by 40%.',
    terraformSnippet: `resource "aws_s3_bucket_replication_configuration" "replication" {
  role   = aws_iam_role.replication.arn
  bucket = aws_s3_bucket.primary_vault.id

  rule {
    id     = "CompressAndReplicateDR"
    status = "Enabled"

    filter {
      prefix = "compressed-backups/" # Filter only pre-compressed archive bundles
    }

    destination {
      bucket        = aws_s3_bucket.dr_replica.arn
      storage_class = "STANDARD_IA"
    }
  }
}`,
    cliRemediation:
      'aws s3api put-bucket-replication --bucket finpilot-db-backups-vault --replication-configuration file://replication.json',
    athenaDiagnosticQuery: `SELECT 
    request_datetime, 
    bytes_sent, 
    operation
FROM s3_access_logs
WHERE operation = 'REST.COPY.OBJECT'
ORDER BY bytes_sent DESC;`,
  },
  {
    id: 'flow-transit-gateway-intervpc',
    sourceResource: 'shared-services-vpc (vpc-09876543)',
    sourceType: 'AWS Transit Gateway Attachment',
    sourceVpcId: 'vpc-0987654321fedcba0',
    sourceAvailabilityZone: 'Multi-AZ',
    destination: 'production-workloads-vpc (vpc-0a1b2c3d)',
    destinationType: 'peered_vpc',
    category: 'transit_gateway',
    region: 'us-east-1',
    monthlyVolumeGb: 7800,
    ratePerGb: 0.02,
    monthlyCostUsd: 156.0,
    optimizedCostUsd: 78.0,
    potentialSavingsUsd: 78.0,
    savingsPercentage: 50.0,
    remediationType: 'vpc_peering',
    recommendationTitle: 'Replace TGW with Direct VPC Peering for High-Throughput Pair',
    recommendationDetail:
      'Heavy East-West data pipelines between Shared Services and Production traverse Transit Gateway (TGW), incurring a $0.02/GB data processing charge on top of the attachment fee. Replacing TGW with a direct VPC Peering connection eliminates the $0.02/GB processing charge entirely.',
    terraformSnippet: `resource "aws_vpc_peering_connection" "shared_to_prod" {
  peer_vpc_id = aws_vpc.production.id
  vpc_id      = aws_vpc.shared_services.id
  auto_accept = true

  tags = {
    Name = "peer-shared-services-to-prod"
  }
}

# Update route table to point direct CIDR to peering connection
resource "aws_route" "route_to_prod" {
  route_table_id            = aws_route_table.shared_private.id
  destination_cidr_block    = "10.100.0.0/16"
  vpc_peering_connection_id = aws_vpc_peering_connection.shared_to_prod.id
}`,
    cliRemediation:
      'aws ec2 create-vpc-peering-connection --vpc-id vpc-0987654321fedcba0 --peer-vpc-id vpc-0a1b2c3d4e5f6g7h8 --auto-accept-validation',
    athenaDiagnosticQuery: `SELECT 
    srcaddr, 
    dstaddr, 
    SUM(bytes) / 1024 / 1024 / 1024 AS tgw_gb_transferred,
    (SUM(bytes) / 1024 / 1024 / 1024) * 0.02 AS tgw_fee_usd
FROM vpc_flow_logs
WHERE interface_id IN ('eni-tgw-01', 'eni-tgw-02')
GROUP BY srcaddr, dstaddr
ORDER BY tgw_gb_transferred DESC;`,
  },
];

// ─── Top Talker Infrastructure Resources ─────────────────────────────────────
export const MOCK_TOP_TALKERS: TopTalkerResource[] = [
  {
    resourceId: 'nat-01a2b3c4d5e6f7g8h',
    resourceName: 'Primary NAT Gateway (us-east-1a)',
    resourceType: 'AWS NAT Gateway',
    vpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    availabilityZone: 'us-east-1a',
    monthlyBytesGb: 22400,
    monthlyCostUsd: 1008.0,
    primaryDestination: 'S3, ECR & DynamoDB Public Endpoints',
    riskLevel: 'high',
  },
  {
    resourceId: 'alb-prod-external-ingress',
    resourceName: 'Production Public ALB Ingress',
    resourceType: 'Application Load Balancer',
    vpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    availabilityZone: 'Multi-AZ',
    monthlyBytesGb: 9200,
    monthlyCostUsd: 828.0,
    primaryDestination: 'Public Internet (Direct Egress)',
    riskLevel: 'high',
  },
  {
    resourceId: 'eks-node-group-analytics',
    resourceName: 'EKS Analytics Worker Pool',
    resourceType: 'EC2 NodePool',
    vpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    availabilityZone: 'us-east-1a',
    monthlyBytesGb: 12400,
    monthlyCostUsd: 558.0,
    primaryDestination: 's3.us-east-1.amazonaws.com via NAT',
    riskLevel: 'high',
  },
  {
    resourceId: 'finpilot-public-media-assets',
    resourceName: 'S3 Public Assets Bucket',
    resourceType: 'Amazon S3 Bucket',
    vpcId: 'N/A',
    availabilityZone: 'Global',
    monthlyBytesGb: 4500,
    monthlyCostUsd: 405.0,
    primaryDestination: 'Public Internet Client Downloads',
    riskLevel: 'medium',
  },
  {
    resourceId: 'order-api-fleet',
    resourceName: 'Order Processing Service (EKS)',
    resourceType: 'Kubernetes Pods',
    vpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    availabilityZone: 'us-east-1a',
    monthlyBytesGb: 18500,
    monthlyCostUsd: 370.0,
    primaryDestination: 'Inventory Service (Zone 1b & 1c)',
    riskLevel: 'medium',
  },
  {
    resourceId: 'tgw-09a8b7c6d5e4f3a2b',
    resourceName: 'Core Transit Gateway Attachment',
    resourceType: 'Transit Gateway',
    vpcId: 'vpc-0987654321fedcba0',
    availabilityZone: 'Multi-AZ',
    monthlyBytesGb: 7800,
    monthlyCostUsd: 156.0,
    primaryDestination: 'Production Workloads VPC',
    riskLevel: 'low',
  },
  {
    resourceId: 'billing-reporting-replica',
    resourceName: 'RDS PostgreSQL Analytics Replica',
    resourceType: 'RDS Read Replica',
    vpcId: 'vpc-0a1b2c3d4e5f6g7h8',
    availabilityZone: 'us-east-1b',
    monthlyBytesGb: 6500,
    monthlyCostUsd: 130.0,
    primaryDestination: 'Primary Master Sync (us-east-1a)',
    riskLevel: 'low',
  },
];

// ─── Flow Log Diagnostic Queries ─────────────────────────────────────────────
export const FLOW_LOG_DIAGNOSTIC_QUERIES: FlowLogQueryTemplate[] = [
  {
    title: 'Top 10 IP Pairs by Bandwidth (Athena)',
    description: 'Pinpoint which private IP addresses are transferring the largest byte payloads across the VPC.',
    engine: 'athena',
    query: `SELECT 
    srcaddr AS source_ip, 
    dstaddr AS destination_ip, 
    COUNT(*) AS connection_count,
    ROUND(SUM(bytes) / 1024.0 / 1024.0 / 1024.0, 2) AS total_gb,
    ROUND((SUM(bytes) / 1024.0 / 1024.0 / 1024.0) * 0.045, 2) AS potential_nat_cost_usd
FROM vpc_flow_logs
WHERE action = 'ACCEPT'
GROUP BY srcaddr, dstaddr
ORDER BY total_gb DESC
LIMIT 10;`,
  },
  {
    title: 'NAT Gateway Top Egress Destinations (CloudWatch Insights)',
    description: 'Filter CloudWatch VPC Flow Logs attached to the NAT Gateway Elastic Network Interface (ENI).',
    engine: 'cloudwatch_insights',
    query: `fields @timestamp, srcAddr, dstAddr, bytes
| filter interfaceId = 'eni-01a2b3c4d5e6f7g8h'
| stats sum(bytes) / 1024 / 1024 / 1024 as total_gb by dstAddr
| sort total_gb desc
| limit 20`,
  },
  {
    title: 'Cross-AZ Traffic Volume & Surcharge Matrix (Athena)',
    description: 'Measure exact gigabytes traversing availability zone boundaries to detect missing AZ-affinity.',
    engine: 'athena',
    query: `SELECT 
    src_az, 
    dst_az, 
    COUNT(DISTINCT srcaddr) AS source_hosts,
    ROUND(SUM(bytes) / 1024.0 / 1024.0 / 1024.0, 2) AS gigabytes_transferred,
    ROUND((SUM(bytes) / 1024.0 / 1024.0 / 1024.0) * 0.02, 2) AS inter_az_cost_usd
FROM vpc_flow_logs
WHERE src_az != dst_az AND action = 'ACCEPT'
GROUP BY src_az, dst_az
ORDER BY gigabytes_transferred DESC;`,
  },
  {
    title: 'Dropped & Rejected Packets by Security Groups (CloudWatch Insights)',
    description: 'Identify blocked connection attempts that may indicate security scanner spikes or misconfigurations.',
    engine: 'cloudwatch_insights',
    query: `fields @timestamp, srcAddr, dstAddr, dstPort, protocol
| filter action = 'REJECT'
| stats count(*) as rejected_count by srcAddr, dstPort
| sort rejected_count desc
| limit 25`,
  },
];

export function getDataTransferSummary(accountContext?: {
  accountId?: string;
  accountName?: string;
  customFlows?: TransferFlow[];
  customTopTalkers?: TopTalkerResource[];
}): DataTransferSummary {
  const flows = accountContext?.customFlows !== undefined ? accountContext.customFlows : MOCK_TRANSFER_FLOWS;
  const topTalkers = accountContext?.customTopTalkers !== undefined ? accountContext.customTopTalkers : MOCK_TOP_TALKERS;

  const totalVolumeGb = flows.reduce((sum, f) => sum + f.monthlyVolumeGb, 0);
  const totalVolumeTb = Number((totalVolumeGb / 1024).toFixed(2));
  const totalSpendUsd = Number(flows.reduce((sum, f) => sum + f.monthlyCostUsd, 0).toFixed(2));
  const totalPotentialSavingsUsd = Number(
    flows.reduce((sum, f) => sum + f.potentialSavingsUsd, 0).toFixed(2)
  );
  const savingsPercentage = Number(
    ((totalPotentialSavingsUsd / (totalSpendUsd || 1)) * 100).toFixed(1)
  );

  // Filter high-fee NAT processing specifically
  const natFlows = flows.filter((f) => f.category === 'nat_gateway');
  const highFeeNatVolumeGb = natFlows.reduce((sum, f) => sum + f.monthlyVolumeGb, 0);
  const highFeeNatSpendUsd = Number(
    natFlows.reduce((sum, f) => sum + f.monthlyCostUsd, 0).toFixed(2)
  );

  const categoryMeta: Record<
    TransferCategory,
    { name: string; rateDescription: string; primaryRemediation: string }
  > = {
    nat_gateway: {
      name: 'NAT Gateway Data Processing',
      rateDescription: '$0.045 / GB processed + $0.045/hr instance fee',
      primaryRemediation: 'AWS S3 & DynamoDB VPC Gateway Endpoints (100% Free)',
    },
    cross_az: {
      name: 'Cross-AZ (Inter-Availability Zone)',
      rateDescription: '$0.01 / GB in + $0.01 / GB out ($0.02 / GB round-trip)',
      primaryRemediation: 'Kubernetes Topology Aware Routing (Auto)',
    },
    internet_egress: {
      name: 'Public Internet Egress',
      rateDescription: '$0.09 / GB (standard data out to internet)',
      primaryRemediation: 'Amazon CloudFront CDN with Brotli compression',
    },
    cross_region: {
      name: 'Cross-Region Transfer (Inter-Region)',
      rateDescription: '$0.02 / GB (e.g. us-east-1 to us-west-2)',
      primaryRemediation: 'Pre-transfer archive compression & delta sync',
    },
    transit_gateway: {
      name: 'Transit Gateway (TGW) Data Processing',
      rateDescription: '$0.02 / GB processed + $0.05/hr attachment fee',
      primaryRemediation: 'Direct VPC Peering connection (0$/GB processing fee)',
    },
  };

  const categories: Record<TransferCategory, CategoryBreakdown> = {
    nat_gateway: {
      category: 'nat_gateway',
      name: categoryMeta.nat_gateway.name,
      totalVolumeGb: 0,
      totalCostUsd: 0,
      percentageOfSpend: 0,
      potentialSavingsUsd: 0,
      rateDescription: categoryMeta.nat_gateway.rateDescription,
      flowCount: 0,
      primaryRemediation: categoryMeta.nat_gateway.primaryRemediation,
    },
    cross_az: {
      category: 'cross_az',
      name: categoryMeta.cross_az.name,
      totalVolumeGb: 0,
      totalCostUsd: 0,
      percentageOfSpend: 0,
      potentialSavingsUsd: 0,
      rateDescription: categoryMeta.cross_az.rateDescription,
      flowCount: 0,
      primaryRemediation: categoryMeta.cross_az.primaryRemediation,
    },
    internet_egress: {
      category: 'internet_egress',
      name: categoryMeta.internet_egress.name,
      totalVolumeGb: 0,
      totalCostUsd: 0,
      percentageOfSpend: 0,
      potentialSavingsUsd: 0,
      rateDescription: categoryMeta.internet_egress.rateDescription,
      flowCount: 0,
      primaryRemediation: categoryMeta.internet_egress.primaryRemediation,
    },
    cross_region: {
      category: 'cross_region',
      name: categoryMeta.cross_region.name,
      totalVolumeGb: 0,
      totalCostUsd: 0,
      percentageOfSpend: 0,
      potentialSavingsUsd: 0,
      rateDescription: categoryMeta.cross_region.rateDescription,
      flowCount: 0,
      primaryRemediation: categoryMeta.cross_region.primaryRemediation,
    },
    transit_gateway: {
      category: 'transit_gateway',
      name: categoryMeta.transit_gateway.name,
      totalVolumeGb: 0,
      totalCostUsd: 0,
      percentageOfSpend: 0,
      potentialSavingsUsd: 0,
      rateDescription: categoryMeta.transit_gateway.rateDescription,
      flowCount: 0,
      primaryRemediation: categoryMeta.transit_gateway.primaryRemediation,
    },
  };

  for (const f of flows) {
    const cat = categories[f.category];
    if (cat) {
      cat.totalVolumeGb += f.monthlyVolumeGb;
      cat.totalCostUsd += f.monthlyCostUsd;
      cat.potentialSavingsUsd += f.potentialSavingsUsd;
      cat.flowCount += 1;
    }
  }

  // Calculate percentage of spend for each category
  for (const key of Object.keys(categories) as TransferCategory[]) {
    const c = categories[key];
    c.totalCostUsd = Number(c.totalCostUsd.toFixed(2));
    c.potentialSavingsUsd = Number(c.potentialSavingsUsd.toFixed(2));
    c.percentageOfSpend = Number(((c.totalCostUsd / (totalSpendUsd || 1)) * 100).toFixed(1));
  }

  return {
    totalVolumeGb,
    totalVolumeTb,
    totalSpendUsd,
    totalPotentialSavingsUsd,
    savingsPercentage,
    highFeeNatVolumeGb,
    highFeeNatSpendUsd,
    categories,
    flows,
    topTalkers,
    diagnosticQueries: FLOW_LOG_DIAGNOSTIC_QUERIES,
    awsAccountId: accountContext?.accountId,
    awsAccountName: accountContext?.accountName,
  };
}

export function filterTransferFlows(
  category?: TransferCategory | 'all',
  search?: string,
  minCost?: number
): TransferFlow[] {
  return MOCK_TRANSFER_FLOWS.filter((flow) => {
    if (category && category !== 'all' && flow.category !== category) {
      return false;
    }
    if (minCost !== undefined && flow.monthlyCostUsd < minCost) {
      return false;
    }
    if (search && search.trim()) {
      const q = search.toLowerCase();
      const match =
        flow.sourceResource.toLowerCase().includes(q) ||
        flow.destination.toLowerCase().includes(q) ||
        flow.sourceVpcId.toLowerCase().includes(q) ||
        flow.recommendationTitle.toLowerCase().includes(q) ||
        flow.category.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
}
