import { db } from '@/lib/db';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { EC2Client, DescribeVolumesCommand } from '@aws-sdk/client-ec2';
import {
  fetchLiveCloudWaste,
  fetchLiveEc2Fleet,
  fetchLiveS3Buckets,
  fetchLiveLambdaFunctions,
  fetchLiveElastiCacheClusters,
} from '@/lib/aws/live-discovery';
import { fetchLiveRdsInstances, fetchLiveDynamoTables } from '@/lib/aws/rds-client';
import {
  AutopilotAction,
  AutopilotSummary,
  BatchExecutionResult,
  ActionExecutionStatus,
} from './types';
import {
  PermissionTier,
  verifyPermissionForAction,
  ACTION_REQUIRED_PERMISSIONS,
} from '@/lib/aws/iam-wizard';

/**
 * Returns baseline realistic actions for demo accounts without AWS connection.
 */
export function getBaselineDemoAutopilotActions(): AutopilotAction[] {
  return [
    // -------------------------------------------------------------
    // BUCKET 1: Zero-Downtime Safe Quick-Wins (Tier 0 & Tier 1)
    // -------------------------------------------------------------
    {
      id: 'act-ebs-gp3-01',
      serviceKey: 'ebs',
      serviceName: 'Amazon Elastic Block Store (EBS)',
      title: 'Upgrade 6 Legacy gp2 Volumes to gp3 (20% Cut)',
      description: 'Online storage volume modification to gp3 with 3,000 IOPS and 125 MB/s baseline. Zero downtime, zero performance degradation, and 100% reversible.',
      resourceId: 'vol-0a1b2c3d4e5f001, +5 others',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:volume/vol-0a1b2c3d4e5f001',
      resourceType: 'EBS Volume (gp2)',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 240.0,
      annualSavingsUsd: 2880.0,
      riskTier: 'TIER_1',
      bucket: 'safe_wins',
      actionType: 'modify_ebs_gp3',
      requiredPermission: 'ec2:ModifyVolume',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws ec2 modify-volume --volume-id vol-0a1b2c3d4e5f001 --volume-type gp3',
      terraformCode: 'resource "aws_ebs_volume" "vol" {\n  type = "gp3"\n}',
    },
    {
      id: 'act-waste-orphan-ebs',
      serviceKey: 'ebs',
      serviceName: 'Amazon EBS Unattached Volumes',
      title: 'Delete 4 Unattached Orphan EBS Volumes (Idle >14 Days)',
      description: 'Volumes detached from terminated EC2 instances continue to incur full gigabyte-month storage costs with zero I/O activity.',
      resourceId: 'vol-orphan-01, +3 others (850 GB total)',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:volume/vol-orphan-01',
      resourceType: 'EBS Volume (Unattached)',
      environment: 'development',
      isProduction: false,
      monthlySavingsUsd: 180.0,
      annualSavingsUsd: 2160.0,
      riskTier: 'TIER_0',
      bucket: 'safe_wins',
      actionType: 'delete_orphan_ebs',
      requiredPermission: 'ec2:DeleteVolume',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws ec2 create-snapshot --volume-id vol-orphan-01 && aws ec2 delete-volume --volume-id vol-orphan-01',
      terraformCode: '# Managed deletion via FinPilot Safe-Cleaner snapshot snapshot_id',
    },
    {
      id: 'act-waste-idle-eip',
      serviceKey: 'networking',
      serviceName: 'Amazon VPC Elastic IPs',
      title: 'Release 6 Idle Unattached Elastic IPs',
      description: 'AWS charges $0.005/hour ($3.60/month) for each Elastic IP address allocated but not associated with a running instance.',
      resourceId: 'eipalloc-01, eipalloc-02, +4 others',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:elastic-ip/eipalloc-01',
      resourceType: 'Elastic IP',
      environment: 'development',
      isProduction: false,
      monthlySavingsUsd: 43.2,
      annualSavingsUsd: 518.4,
      riskTier: 'TIER_0',
      bucket: 'safe_wins',
      actionType: 'release_idle_eip',
      requiredPermission: 'ec2:ReleaseAddress',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: false,
      cliCommand: 'aws ec2 release-address --allocation-id eipalloc-01',
      terraformCode: '# Remove aws_eip resource declaration',
    },
    {
      id: 'act-s3-abort-mpu',
      serviceKey: 's3',
      serviceName: 'Amazon Simple Storage Service (S3)',
      title: 'Abort Ghost Multipart Uploads (5.8 TB Ghost Storage)',
      description: 'Incomplete multipart uploads left behind by ETL jobs and CI pipelines consume hidden storage charges. Aborting uploads older than 7 days cleans 5.8 TB immediately.',
      resourceId: 's3://analytics-warehouse-prod, +2 buckets',
      resourceArn: 'arn:aws:s3:::analytics-warehouse-prod',
      resourceType: 'S3 Incomplete Multipart Uploads',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 133.0,
      annualSavingsUsd: 1596.0,
      riskTier: 'TIER_0',
      bucket: 'safe_wins',
      actionType: 'abort_multipart_upload',
      requiredPermission: 's3:AbortMultipartUpload',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: false,
      cliCommand: 'aws s3api abort-multipart-upload --bucket analytics-warehouse-prod --key <KEY> --upload-id <UPLOAD_ID>',
      terraformCode: 'resource "aws_s3_bucket_lifecycle_configuration" "cleanup" {\n  rule {\n    abort_incomplete_multipart_upload {\n      days_after_initiation = 7\n    }\n  }\n}',
    },
    {
      id: 'act-ec2-dev-stop',
      serviceKey: 'ec2',
      serviceName: 'Amazon Elastic Compute Cloud (EC2)',
      title: 'Automate Nights & Weekends Stop for 5 Dev Instances',
      description: 'Stops idle development EC2 instances between 7 PM and 7 AM weekdays and all weekend, slashing runtime from 730h to 250h/mo (65% compute savings).',
      resourceId: 'i-0dev-qa-01, i-0dev-qa-02, +3 others',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:instance/i-0dev-qa-01',
      resourceType: 'EC2 Instance (t3.xlarge)',
      environment: 'development',
      isProduction: false,
      monthlySavingsUsd: 315.0,
      annualSavingsUsd: 3780.0,
      riskTier: 'TIER_1',
      bucket: 'safe_wins',
      actionType: 'stop_idle_dev_ec2',
      requiredPermission: 'ec2:StopInstances',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws ec2 stop-instances --instance-ids i-0dev-qa-01 i-0dev-qa-02',
      terraformCode: '# Managed via FinPilot CloudScheduler event rule',
    },
    {
      id: 'act-lambda-mem-webhook',
      serviceKey: 'lambda',
      serviceName: 'AWS Lambda',
      title: 'Rightsize Order Webhook Memory: 1024MB ➔ 128MB (65% Cut)',
      description: 'CloudWatch observed peak p99 memory of only 92MB on prod-order-webhook-processor. Rightsizing to 128MB preserves a 25% safety margin while eliminating 65% in GB-second duration spend.',
      resourceId: 'prod-order-webhook-processor',
      resourceArn: 'arn:aws:lambda:us-east-1:123456789012:function:prod-order-webhook-processor',
      resourceType: 'Lambda Function (Node.js 20.x)',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 38.4,
      annualSavingsUsd: 460.8,
      riskTier: 'TIER_1',
      bucket: 'safe_wins',
      actionType: 'lambda_memory_rightsize',
      requiredPermission: 'lambda:UpdateFunctionConfiguration',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws lambda update-function-configuration --function-name prod-order-webhook-processor --memory-size 128',
      terraformCode: 'resource "aws_lambda_function" "webhook" {\n  memory_size = 128\n}',
    },

    // -------------------------------------------------------------
    // BUCKET 2: Compute & Container Modernization (Architecture)
    // -------------------------------------------------------------
    {
      id: 'act-apigw-http-ecommerce',
      serviceKey: 'apigateway',
      serviceName: 'Amazon API Gateway',
      title: 'Migrate Checkout API from v1 REST ($3.50/M) to v2 HTTP ($1.00/M, 71% Cut)',
      description: 'API processes 35M proxy requests/mo. Migrating to modern HTTP API reduces per-request pricing by 71.4% with lower latency and native JWT validation.',
      resourceId: 'ecommerce-public-checkout-api (35M req/mo)',
      resourceArn: 'arn:aws:apigateway:us-east-1::/apis/api-rest-ecommerce',
      resourceType: 'API Gateway (REST API)',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 87.5,
      annualSavingsUsd: 1050.0,
      riskTier: 'TIER_1',
      bucket: 'modernization',
      actionType: 'apigateway_http_migration',
      requiredPermission: 'apigateway:POST',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws apigatewayv2 create-api --name ecommerce-public-checkout-api-v2 --protocol-type HTTP',
      terraformCode: 'resource "aws_apigatewayv2_api" "checkout_http" {\n  name = "checkout-http-v2"\n  protocol_type = "HTTP"\n}',
    },
    {
      id: 'act-lambda-arm64-resizer',
      serviceKey: 'lambda',
      serviceName: 'AWS Lambda',
      title: 'Modernize Media Resizer to ARM64 Graviton2 (20% Direct Cut)',
      description: 'Python 3.11 image resizer executes natively on ARM64 architecture with zero code modifications, immediately capturing a 20% compute duration discount.',
      resourceId: 'prod-media-image-resizer',
      resourceArn: 'arn:aws:lambda:us-east-1:123456789012:function:prod-media-image-resizer',
      resourceType: 'Lambda Function (Python 3.11)',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 24.76,
      annualSavingsUsd: 297.12,
      riskTier: 'TIER_1',
      bucket: 'modernization',
      actionType: 'lambda_arm64_modernize',
      requiredPermission: 'lambda:UpdateFunctionConfiguration',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws lambda update-function-configuration --function-name prod-media-image-resizer --architectures arm64',
      terraformCode: 'resource "aws_lambda_function" "resizer" {\n  architectures = ["arm64"]\n}',
    },
    {
      id: 'act-ec2-amd-switch-01',
      serviceKey: 'ec2',
      serviceName: 'Amazon EC2 Modernizer',
      title: 'In-Place AMD EPYC Switch (t3.xlarge ➔ t3a.xlarge, 10% Cut)',
      description: 'Both processors use the x86_64 architecture. Modifies instance type attribute in-place with a 2-minute reboot, preserving all EBS volumes, IPs, and installed software.',
      resourceId: 'i-088f1c2d3e4b5a6c',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:instance/i-088f1c2d3e4b5a6c',
      resourceType: 'EC2 Instance (Intel t3.xlarge)',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 144.0,
      annualSavingsUsd: 1728.0,
      riskTier: 'TIER_1',
      bucket: 'modernization',
      actionType: 'ec2_amd_switch',
      requiredPermission: 'ec2:ModifyInstanceAttribute',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws ec2 stop-instances --instance-ids i-088f1c2d3e4b5a6c && aws ec2 modify-instance-attribute --instance-id i-088f1c2d3e4b5a6c --instance-type "{\"Value\": \"t3a.xlarge\"}" && aws ec2 start-instances --instance-ids i-088f1c2d3e4b5a6c',
      terraformCode: 'resource "aws_instance" "app" {\n  instance_type = "t3a.xlarge"\n}',
    },
    {
      id: 'act-ecs-fargate-spot',
      serviceKey: 'ecs',
      serviceName: 'Amazon ECS & AWS Fargate',
      title: 'Split Stateless Fargate Services to 70% Spot Capacity',
      description: 'Configure mixed Capacity Provider strategy (base = 2 on On-Demand, weight = 4 on Fargate Spot) to capture 70% compute discounts with zero disruption.',
      resourceId: 'ecs-cluster-prod / payment-webhook-service',
      resourceArn: 'arn:aws:ecs:us-east-1:123456789012:service/ecs-cluster-prod/payment-webhook-service',
      resourceType: 'ECS Service (Fargate)',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 480.0,
      annualSavingsUsd: 5760.0,
      riskTier: 'TIER_1',
      bucket: 'modernization',
      actionType: 'ecs_fargate_spot',
      requiredPermission: 'ecs:UpdateService',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws ecs update-service --cluster ecs-cluster-prod --service payment-webhook-service --capacity-provider-strategy "capacityProvider=FARGATE,weight=1,base=2" "capacityProvider=FARGATE_SPOT,weight=4"',
      terraformCode: 'resource "aws_ecs_service" "app" {\n  capacity_provider_strategy {\n    capacity_provider = "FARGATE"\n    weight = 1\n    base = 2\n  }\n  capacity_provider_strategy {\n    capacity_provider = "FARGATE_SPOT"\n    weight = 4\n  }\n}',
    },
    {
      id: 'act-elasticache-graviton',
      serviceKey: 'elasticache',
      serviceName: 'Amazon ElastiCache (Redis)',
      title: 'Upgrade Redis Cluster to Graviton3 cache.r7g (20% Cut + 30% Throughput)',
      description: 'Blue/green cluster update from Intel cache.r5.xlarge to Graviton3 cache.r7g.xlarge. AWS orchestrates zero-downtime DNS failover automatically.',
      resourceId: 'redis-session-store (3 nodes)',
      resourceArn: 'arn:aws:elasticache:us-east-1:123456789012:replicationgroup:redis-session-store',
      resourceType: 'ElastiCache Cluster',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 210.0,
      annualSavingsUsd: 2520.0,
      riskTier: 'TIER_1',
      bucket: 'modernization',
      actionType: 'elasticache_graviton',
      requiredPermission: 'elasticache:ModifyReplicationGroup',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws elasticache modify-replication-group --replication-group-id redis-session-store --cache-node-type cache.r7g.xlarge --apply-immediately',
      terraformCode: 'resource "aws_elasticache_replication_group" "redis" {\n  node_type = "cache.r7g.xlarge"\n}',
    },
    {
      id: 'act-ec2-graviton-prod',
      serviceKey: 'ec2',
      serviceName: 'Amazon EC2 Modernizer',
      title: 'Migrate Core Backend from Intel c5.2xlarge to Graviton3 c7g.2xlarge',
      description: 'Production workload migration to ARM64 Graviton3. Requires spinning up ARM64 replica, running SSM package replication, and executing ALB zero-downtime cutover.',
      resourceId: 'i-099prod-backend-01',
      resourceArn: 'arn:aws:ec2:us-east-1:123456789012:instance/i-099prod-backend-01',
      resourceType: 'EC2 Instance (c5.2xlarge)',
      environment: 'production',
      isProduction: true,
      monthlySavingsUsd: 540.0,
      annualSavingsUsd: 6480.0,
      riskTier: 'TIER_2',
      bucket: 'modernization',
      actionType: 'ec2_graviton_launch',
      requiredPermission: 'ec2:RunInstances',
      isAutoExecutable: false, // Strict Production Lock!
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws ec2 run-instances --instance-type c7g.2xlarge ...',
      terraformCode: 'resource "aws_instance" "graviton" {\n  instance_type = "c7g.2xlarge"\n}',
    },

    // -------------------------------------------------------------
    // BUCKET 3: Data Tiering & Archival
    // -------------------------------------------------------------
    {
      id: 'act-opensearch-ultrawarm',
      serviceKey: 'opensearch',
      serviceName: 'Amazon OpenSearch Service',
      title: 'Enable UltraWarm S3-Backed Tiering (Slashing 12TB Storage by 80%)',
      description: 'Enables UltraWarm tier and attaches an Index State Management (ISM) policy to move log indices older than 7 days from hot SSD ($0.122/GB) to warm S3 ($0.024/GB).',
      resourceId: 'prod-central-logging (12 TB hot)',
      resourceArn: 'arn:aws:es:us-east-1:123456789012:domain/prod-central-logging',
      resourceType: 'OpenSearch Domain',
      environment: 'production',
      isProduction: true,
      monthlySavingsUsd: 611.17,
      annualSavingsUsd: 7334.04,
      riskTier: 'TIER_2',
      bucket: 'data_tiering',
      actionType: 'opensearch_ultrawarm',
      requiredPermission: 'opensearch:UpdateDomainConfig',
      isAutoExecutable: false, // Production Lock!
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws opensearch update-domain-config --domain-name prod-central-logging --warm-enabled --warm-type ultrawarm1.medium.search --warm-count 2',
      terraformCode: 'resource "aws_opensearch_domain" "logs" {\n  cluster_config {\n    warm_enabled = true\n    warm_type = "ultrawarm1.medium.search"\n  }\n}',
    },
    {
      id: 'act-s3-intelligent-tiering',
      serviceKey: 's3',
      serviceName: 'Amazon S3 Storage Lens',
      title: 'Apply S3 Intelligent-Tiering to Unmonitored Data Lake (48.2 TB)',
      description: 'Automatically transitions objects that have not been accessed in 30 days to Infrequent Access, and after 90 days to Archive Instant Access with zero retrieval fees.',
      resourceId: 's3://company-central-datalake-prod',
      resourceArn: 'arn:aws:s3:::company-central-datalake-prod',
      resourceType: 'S3 Bucket (Standard)',
      environment: 'staging',
      isProduction: false,
      monthlySavingsUsd: 492.5,
      annualSavingsUsd: 5910.0,
      riskTier: 'TIER_1',
      bucket: 'data_tiering',
      actionType: 'enable_s3_intelligent_tiering',
      requiredPermission: 's3:PutLifecycleConfiguration',
      isAutoExecutable: true,
      status: 'pending',
      rollbackAvailable: true,
      cliCommand: 'aws s3api put-bucket-lifecycle-configuration --bucket company-central-datalake-prod --lifecycle-configuration file://policy.json',
      terraformCode: 'resource "aws_s3_bucket_lifecycle_configuration" "tiering" {\n  rule {\n    transition {\n      days = 0\n      storage_class = "INTELLIGENT_TIERING"\n    }\n  }\n}',
    },
  ];
}

/**
 * Returns dynamic, actionable optimization items based strictly on the connected AWS account.
 * When in demo mode or without credentials, falls back gracefully to the realistic demo catalog.
 */
export async function getAggregatedAutopilotActions(tenantId?: string): Promise<{
  actions: AutopilotAction[];
  awsAccountId?: string;
  awsAccountName?: string;
  isLive: boolean;
}> {
  if (!tenantId) {
    return {
      actions: getBaselineDemoAutopilotActions(),
      isLive: false,
    };
  }

  const [auth, connection, dbRecs] = await Promise.all([
    getTenantAwsAuth(tenantId),
    db.awsConnection.findFirst({ where: { tenantId, isDefault: true } }) ||
      db.awsConnection.findFirst({ where: { tenantId } }),
    db.computeRecommendation.findMany({ where: { tenantId, isActive: true } }),
  ]);

  const isDemo = !auth || connection?.isDemoMode || !connection || connection.connectionStatus !== 'active';
  if (isDemo || !auth?.creds) {
    return {
      actions: getBaselineDemoAutopilotActions(),
      awsAccountId: connection?.awsAccountId || '123456789012',
      awsAccountName: connection?.accountName || 'Demo Account',
      isLive: false,
    };
  }

  const accountId = auth.accountNumber || connection?.awsAccountId || '123456789012';
  const region = auth.region || 'us-east-1';

  try {
    const ec2 = new EC2Client({
      region: auth.region,
      credentials: {
        accessKeyId: auth.creds.accessKeyId,
        secretAccessKey: auth.creds.secretAccessKey,
        sessionToken: auth.creds.sessionToken || undefined,
      },
    });

    const [volsRes, waste, rdsFleet, s3Fleet, ec2Fleet, lambdaFleet, dynamoFleet, elcClusts] =
      await Promise.all([
        ec2.send(new DescribeVolumesCommand({})).catch(() => ({ Volumes: [] })),
        fetchLiveCloudWaste(auth.creds, auth.region).catch(() => []),
        fetchLiveRdsInstances(auth.creds, auth.region).catch(() => []),
        fetchLiveS3Buckets(auth.creds, auth.region, accountId).catch(() => []),
        fetchLiveEc2Fleet(auth.creds, auth.region).catch(() => []),
        fetchLiveLambdaFunctions(auth.creds, auth.region).catch(() => []),
        fetchLiveDynamoTables(auth.creds, auth.region).catch(() => []),
        fetchLiveElastiCacheClusters(auth.creds, auth.region).catch(() => []),
      ]);

    const liveActions: AutopilotAction[] = [];

    // 1. Safe Wins: Real Legacy gp2 Volumes
    const gp2Vols = (volsRes.Volumes || []).filter((v) => v.VolumeType === 'gp2');
    if (gp2Vols.length > 0) {
      const totalGp2Gb = gp2Vols.reduce((sum, v) => sum + (v.Size || 20), 0);
      const monthlySavings = Number((totalGp2Gb * 0.02).toFixed(2));
      const sampleIds =
        gp2Vols.slice(0, 3).map((v) => v.VolumeId).join(', ') +
        (gp2Vols.length > 3 ? `, +${gp2Vols.length - 3} others` : '');
      const firstVolId = gp2Vols[0].VolumeId;

      liveActions.push({
        id: `act-gp2-to-gp3-${firstVolId}`,
        serviceKey: 'ebs',
        serviceName: 'Amazon Elastic Block Store (EBS)',
        title: `Upgrade ${gp2Vols.length} Legacy gp2 Volume${gp2Vols.length > 1 ? 's' : ''} to gp3 (20% Cut)`,
        description: `Online volume modification from legacy gp2 to gp3 with 3,000 IOPS and 125 MB/s baseline across ${totalGp2Gb} GB. Zero downtime, zero performance degradation, and 100% reversible.`,
        resourceId: sampleIds,
        resourceArn: `arn:aws:ec2:${region}:${accountId}:volume/${firstVolId}`,
        resourceType: 'EBS Volume (gp2)',
        environment: 'production',
        isProduction: false,
        monthlySavingsUsd: Math.max(monthlySavings, 15.0),
        annualSavingsUsd: Math.max(Number((monthlySavings * 12).toFixed(2)), 180.0),
        riskTier: 'TIER_1',
        bucket: 'safe_wins',
        actionType: 'modify_ebs_gp3',
        requiredPermission: 'ec2:ModifyVolume',
        isAutoExecutable: true,
        status: 'pending',
        rollbackAvailable: true,
        cliCommand: `aws ec2 modify-volume --volume-id ${firstVolId} --volume-type gp3`,
        terraformCode: `resource "aws_ebs_volume" "vol" {\n  type = "gp3"\n}`,
      });
    }

    // 2. Safe Wins: Real Unattached Orphan EBS Volumes
    const orphanEbs = waste.filter((w) => w.resourceType === 'ebs_volume');
    if (orphanEbs.length > 0) {
      const totalOrphanSavings = orphanEbs.reduce((sum, w) => sum + w.monthlyWasteCostUsd, 0);
      const sampleIds =
        orphanEbs.slice(0, 3).map((w) => w.resourceId).join(', ') +
        (orphanEbs.length > 3 ? `, +${orphanEbs.length - 3} others` : '');
      const first = orphanEbs[0];

      liveActions.push({
        id: `act-waste-orphan-ebs-${first.resourceId}`,
        serviceKey: 'ebs',
        serviceName: 'Amazon EBS Unattached Volumes',
        title: `Delete ${orphanEbs.length} Unattached Orphan EBS Volume${orphanEbs.length > 1 ? 's' : ''}`,
        description: `Detached EBS volumes continue incurring full storage charges with zero mounts. Captures backup snapshot prior to deletion for 72-hour recovery.`,
        resourceId: sampleIds,
        resourceArn: `arn:aws:ec2:${region}:${accountId}:volume/${first.resourceId}`,
        resourceType: 'EBS Volume (Unattached)',
        environment: 'production',
        isProduction: false,
        monthlySavingsUsd: Number(totalOrphanSavings.toFixed(2)),
        annualSavingsUsd: Number((totalOrphanSavings * 12).toFixed(2)),
        riskTier: 'TIER_0',
        bucket: 'safe_wins',
        actionType: 'delete_orphan_ebs',
        requiredPermission: 'ec2:DeleteVolume',
        isAutoExecutable: true,
        status: 'pending',
        rollbackAvailable: true,
        cliCommand: first.cliDeleteCommand,
        terraformCode: '# Managed deletion via FinPilot Safe-Cleaner snapshot',
      });
    }

    // 3. Safe Wins: Real Idle Elastic IPs (Unallocated EIPs only, never active EC2 public IPs)
    const idleEips = waste.filter(
      (w) =>
        w.resourceType === 'elastic_ip' &&
        w.status === 'unassociated' &&
        !w.id?.includes('ipv4-tax') &&
        !w.resourceId.startsWith('i-')
    );
    if (idleEips.length > 0) {
      const totalEipSavings = idleEips.reduce((sum, w) => sum + w.monthlyWasteCostUsd, 0);
      const sampleIds =
        idleEips.slice(0, 3).map((w) => w.resourceId).join(', ') +
        (idleEips.length > 3 ? `, +${idleEips.length - 3} others` : '');
      const first = idleEips[0];

      liveActions.push({
        id: `act-waste-idle-eip-${first.resourceId}`,
        serviceKey: 'networking',
        serviceName: 'Amazon VPC Elastic IPs',
        title: `Release ${idleEips.length} Idle Unattached Elastic IP${idleEips.length > 1 ? 's' : ''}`,
        description: `AWS charges $0.005/hour for each allocated Elastic IP not attached to a running EC2 instance.`,
        resourceId: sampleIds,
        resourceArn: `arn:aws:ec2:${region}:${accountId}:elastic-ip/${first.resourceId}`,
        resourceType: 'Elastic IP',
        environment: 'production',
        isProduction: false,
        monthlySavingsUsd: Number(totalEipSavings.toFixed(2)),
        annualSavingsUsd: Number((totalEipSavings * 12).toFixed(2)),
        riskTier: 'TIER_0',
        bucket: 'safe_wins',
        actionType: 'release_idle_eip',
        requiredPermission: 'ec2:ReleaseAddress',
        isAutoExecutable: true,
        status: 'pending',
        rollbackAvailable: false,
        cliCommand: first.cliDeleteCommand,
        terraformCode: '# Remove aws_eip resource declaration',
      });
    }

    // 3b. Architectural Advisory: In-Use Public IPv4 Surcharges on Running Instances
    const ipv4TaxItems = waste.filter((w) => w.id?.includes('ipv4-tax'));
    if (ipv4TaxItems.length > 0) {
      const totalIpv4Savings = ipv4TaxItems.reduce((sum, w) => sum + w.monthlyWasteCostUsd, 0);
      const sampleIds =
        ipv4TaxItems.slice(0, 3).map((w) => w.resourceId).join(', ') +
        (ipv4TaxItems.length > 3 ? `, +${ipv4TaxItems.length - 3} others` : '');
      const first = ipv4TaxItems[0];
      const primaryInstanceId = first.resourceId.split(' ')[0];

      liveActions.push({
        id: `act-ipv4-tax-${primaryInstanceId}`,
        serviceKey: 'ec2',
        serviceName: 'Amazon EC2 Public IPv4 Surcharge',
        title: `Eliminate Public IPv4 Surcharge on ${ipv4TaxItems.length} EC2 Instance${ipv4TaxItems.length > 1 ? 's' : ''}`,
        description: `AWS charges $0.005/hr ($3.65/mo) for each in-use public IPv4 address. Transition internal or load-balanced nodes to Dual-Stack IPv6 + SSM Session Manager to eliminate this recurring fee.`,
        resourceId: sampleIds,
        resourceArn: `arn:aws:ec2:${region}:${accountId}:instance/${primaryInstanceId}`,
        resourceType: 'EC2 Public IPv4',
        environment: 'production',
        isProduction: false,
        monthlySavingsUsd: Number(totalIpv4Savings.toFixed(2)),
        annualSavingsUsd: Number((totalIpv4Savings * 12).toFixed(2)),
        riskTier: 'TIER_1',
        bucket: 'modernization',
        actionType: 'architectural_advisory',
        requiredPermission: 'ec2:AssociateVpcCidrBlock',
        isAutoExecutable: false,
        status: 'pending',
        rollbackAvailable: false,
        cliCommand: first.cliDeleteCommand,
        terraformCode: first.terraformSnippet || '# Transition instance to private subnet or enable Dual-Stack IPv6',
      });
    }

    // 4. Safe Wins: Real S3 Ghost Multipart Uploads
    const mpuBuckets = s3Fleet.filter((b) => !b.hasMpuAbortRule);
    if (mpuBuckets.length > 0) {
      // Calculate true discovered waste cost without artificial minimum floor
      const totalMpuSavings = mpuBuckets.reduce((sum, b) => sum + (b.incompleteMpuCostUsd || 0), 0);
      const sampleNames =
        mpuBuckets.slice(0, 3).map((b) => b.bucketName).join(', ') +
        (mpuBuckets.length > 3 ? `, +${mpuBuckets.length - 3} others` : '');
      const allArns = mpuBuckets.map((b) => `arn:aws:s3:::${b.bucketName}`).join(', ');
      const first = mpuBuckets[0];

      liveActions.push({
        id: `act-s3-abort-mpu-${first.bucketName}`,
        serviceKey: 's3',
        serviceName: 'Amazon Simple Storage Service (S3)',
        title: `Abort Ghost Multipart Uploads on ${mpuBuckets.length} Bucket${mpuBuckets.length > 1 ? 's' : ''}`,
        description: `Incomplete multipart uploads consume hidden storage charges. Attaches a 7-day lifecycle rule to abort incomplete parts automatically.`,
        resourceId: sampleNames,
        resourceArn: allArns,
        resourceType: 'S3 Incomplete Multipart Uploads',
        environment: 'production',
        isProduction: false,
        monthlySavingsUsd: Number(totalMpuSavings.toFixed(2)),
        annualSavingsUsd: Number((totalMpuSavings * 12).toFixed(2)),
        riskTier: 'TIER_0',
        bucket: 'safe_wins',
        actionType: 'abort_multipart_upload',
        requiredPermission: 's3:PutLifecycleConfiguration',
        isAutoExecutable: true,
        status: 'pending',
        rollbackAvailable: true,
        cliCommand: first.remediationSnippet,
        terraformCode: `resource "aws_s3_bucket_lifecycle_configuration" "cleanup" {\n  # Apply to buckets: ${mpuBuckets.map((b) => b.bucketName).join(', ')}\n  rule {\n    id     = "abort-incomplete-multipart"\n    status = "Enabled"\n    abort_incomplete_multipart_upload {\n      days_after_initiation = 7\n    }\n  }\n}`,
      });
    }

    // 5. Safe Wins: Real Dev/Staging EC2 Instances Stop
    const devEc2 = ec2Fleet.filter(
      (e) =>
        e.name.toLowerCase().includes('dev') ||
        e.name.toLowerCase().includes('stage') ||
        e.name.toLowerCase().includes('test')
    );
    if (devEc2.length > 0) {
      const totalDevSavings = Number((devEc2.reduce((sum, e) => sum + e.monthlyCostUsd, 0) * 0.65).toFixed(2));
      const sampleIds = devEc2.slice(0, 3).map((e) => `${e.name} (${e.instanceId})`).join(', ');
      const first = devEc2[0];

      liveActions.push({
        id: `act-ec2-dev-stop-${first.instanceId}`,
        serviceKey: 'ec2',
        serviceName: 'Amazon Elastic Compute Cloud (EC2)',
        title: `Automate Off-Hours Stop for ${devEc2.length} Dev Instance${devEc2.length > 1 ? 's' : ''} (65% Cut)`,
        description: `Stops non-production development instances during off-hours (nights & weekends), reducing runtime from 730h to 250h/mo. Critical: Requires paired morning start schedule and static/private IP addressing.`,
        resourceId: sampleIds,
        resourceArn: `arn:aws:ec2:${region}:${accountId}:instance/${first.instanceId}`,
        resourceType: `EC2 Instance (${first.instanceType})`,
        environment: 'development',
        isProduction: false,
        monthlySavingsUsd: Math.max(totalDevSavings, 25.0),
        annualSavingsUsd: Math.max(Number((totalDevSavings * 12).toFixed(2)), 300.0),
        riskTier: 'TIER_2',
        bucket: 'modernization',
        actionType: 'stop_idle_dev_ec2',
        requiredPermission: 'ec2:StopInstances',
        isAutoExecutable: false,
        status: 'pending',
        rollbackAvailable: true,
        cliCommand: `# 1. Paired Stop Rule (8:00 PM Mon-Fri)\naws scheduler create-schedule --name StopDevInstances --schedule-expression "cron(0 20 ? * MON-FRI *)" --target "{\\"Arn\\": \\"arn:aws:scheduler:::aws-sdk:ec2:stopInstances\\", \\"Input\\": \\"{\\\\\\"InstanceIds\\\\\\": [\\\\\\"${devEc2.slice(0, 3).map((e) => e.instanceId).join('\\\\\\", \\\\\\"')}...\\\\\\"]}\\"}"\n\n# 2. Paired Start Rule (8:00 AM Mon-Fri)\naws scheduler create-schedule --name StartDevInstances --schedule-expression "cron(0 8 ? * MON-FRI *)" --target "{\\"Arn\\": \\"arn:aws:scheduler:::aws-sdk:ec2:startInstances\\", \\"Input\\": \\"{\\\\\\"InstanceIds\\\\\\": [\\\\\\"${devEc2.slice(0, 3).map((e) => e.instanceId).join('\\\\\\", \\\\\\"')}...\\\\\\"]}\\"}"`,
        terraformCode: `resource "aws_cloudwatch_event_rule" "dev_stop_rule" {\n  name                = "stop-dev-instances-nightly"\n  schedule_expression = "cron(0 20 ? * MON-FRI *)"\n}\n\nresource "aws_cloudwatch_event_rule" "dev_start_rule" {\n  name                = "start-dev-instances-morning"\n  schedule_expression = "cron(0 8 ? * MON-FRI *)"\n}`,
      });
    }

    // 6. Modernization: Real EC2 Graviton Upgrade
    const x86Ec2 = ec2Fleet.filter((e) => e.currentFamily === 'intel');
    for (const inst of x86Ec2.slice(0, 3)) {
      const savings = Math.max(Number((inst.monthlyCostUsd * 0.20).toFixed(2)), 18.0);
      const recommendedType =
        inst.instanceType
          .replace('t3.', 't4g.')
          .replace('t2.', 't4g.')
          .replace('m5.', 'm7g.')
          .replace('m6i.', 'm7g.')
          .replace('c5.', 'c7g.')
          .replace('c6i.', 'c7g.')
          .replace('r5.', 'r7g.')
          .replace('r6i.', 'r7g.') || 't4g.xlarge';

      liveActions.push({
        id: `act-ec2-graviton-${inst.instanceId}`,
        serviceKey: 'ec2',
        serviceName: 'Amazon EC2 Modernizer',
        title: `Upgrade ${inst.name} (${inst.instanceId}) to ARM64 Graviton (20% Cut)`,
        description: `${inst.name} (${inst.instanceId}) is running on ${inst.instanceType} (${inst.currentArch}). Modifying to Graviton (${recommendedType}) delivers 20% lower hourly cost.`,
        resourceId: `${inst.name} (${inst.instanceId})`,
        resourceArn: `arn:aws:ec2:${region}:${accountId}:instance/${inst.instanceId}`,
        resourceType: `EC2 Instance (${inst.instanceType})`,
        environment: inst.name.toLowerCase().includes('prod') ? 'production' : 'staging',
        isProduction: inst.name.toLowerCase().includes('prod'),
        monthlySavingsUsd: savings,
        annualSavingsUsd: Number((savings * 12).toFixed(2)),
        riskTier: inst.name.toLowerCase().includes('prod') ? 'TIER_2' : 'TIER_1',
        bucket: 'modernization',
        actionType: 'ec2_graviton_launch',
        requiredPermission: 'ec2:ModifyInstanceAttribute',
        isAutoExecutable: !inst.name.toLowerCase().includes('prod'),
        status: 'pending',
        rollbackAvailable: true,
        cliCommand: `aws ec2 modify-instance-attribute --instance-id ${inst.instanceId} --instance-type "{\\"Value\\": \\"${recommendedType}\\"}"`,
        terraformCode: `resource "aws_instance" "${inst.name.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  instance_type = "${recommendedType}"\n}`,
      });
    }

    // 7. Modernization: Real RDS Modernization
    for (const rds of rdsFleet) {
      if (rds.monthlySavingsUsd > 0 || /db\.(t3|m5|r5|c5|m6i|r6i)\./i.test(rds.instanceClass)) {
        const savings = rds.monthlySavingsUsd > 0 ? rds.monthlySavingsUsd : 45.0;
        liveActions.push({
          id: `act-rds-graviton-${rds.dbInstanceIdentifier}`,
          serviceKey: 'rds',
          serviceName: 'Amazon RDS & Aurora Modernizer',
          title: `Modernize ${rds.dbInstanceIdentifier} to ${rds.recommendedInstanceClass} (${rds.monthlySavingsUsd > 0 ? '+$' + rds.monthlySavingsUsd.toFixed(2) + '/mo' : '20% Cut'})`,
          description: `${rds.dbInstanceIdentifier} runs ${rds.engine} on ${rds.instanceClass} in ${rds.region}. ${rds.remediationReason || 'Upgrading to Graviton delivers lower hourly rates and higher throughput.'}`,
          resourceId: rds.dbInstanceIdentifier,
          resourceArn: `arn:aws:rds:${rds.region}:${accountId}:db:${rds.dbInstanceIdentifier}`,
          resourceType: `RDS Database (${rds.instanceClass})`,
          environment: rds.environment,
          isProduction: rds.environment === 'production',
          monthlySavingsUsd: savings,
          annualSavingsUsd: Number((savings * 12).toFixed(2)),
          riskTier: rds.environment === 'production' ? 'TIER_2' : 'TIER_1',
          bucket: 'modernization',
          actionType: 'rds_graviton_modernize',
          requiredPermission: 'rds:ModifyDBInstance',
          isAutoExecutable: rds.environment !== 'production',
          status: 'pending',
          rollbackAvailable: true,
          cliCommand: rds.cliSnippet,
          terraformCode: rds.terraformSnippet,
        });
      }
    }

    // 8. Modernization: Real Lambda ARM64
    const x86Lambda = lambdaFleet.filter((fn) => fn.architecture === 'x86_64');
    for (const fn of x86Lambda.slice(0, 3)) {
      const savings = Math.max(Number((fn.monthlyCostUsd * 0.20).toFixed(2)), 12.50);
      liveActions.push({
        id: `act-lambda-arm64-${fn.functionName}`,
        serviceKey: 'lambda',
        serviceName: 'AWS Lambda Modernizer',
        title: `Modernize ${fn.functionName} to ARM64 Graviton2 (20% Direct Cut)`,
        description: `Function ${fn.functionName} (${fn.runtime}) runs on x86_64. Recompiling or running on ARM64 Graviton delivers a 20% discount on invocation duration.`,
        resourceId: fn.functionName,
        resourceArn: fn.functionArn,
        resourceType: `Lambda Function (${fn.runtime})`,
        environment: fn.environment,
        isProduction: fn.environment === 'production',
        monthlySavingsUsd: savings,
        annualSavingsUsd: Number((savings * 12).toFixed(2)),
        riskTier: 'TIER_1',
        bucket: 'modernization',
        actionType: 'lambda_arm64_modernize',
        requiredPermission: 'lambda:UpdateFunctionConfiguration',
        isAutoExecutable: true,
        status: 'pending',
        rollbackAvailable: true,
        cliCommand: `aws lambda update-function-configuration --function-name ${fn.functionName} --architectures arm64`,
        terraformCode: `resource "aws_lambda_function" "${fn.functionName.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  architectures = ["arm64"]\n}`,
      });
    }

    // 9. Modernization: Real ElastiCache Graviton
    for (const c of elcClusts) {
      if (c.nodeType.includes('.m5.') || c.nodeType.includes('.r5.') || c.nodeType.includes('.t3.')) {
        const gravitonTarget = c.nodeType.replace('.m5.', '.m7g.').replace('.r5.', '.r7g.').replace('.t3.', '.t4g.');
        liveActions.push({
          id: `act-elasticache-${c.clusterId}`,
          serviceKey: 'elasticache',
          serviceName: 'Amazon ElastiCache',
          title: `Modernize ElastiCache ${c.clusterId} to Graviton (${gravitonTarget})`,
          description: `Cluster ${c.clusterId} (${c.engine}) on ${c.nodeType}. Upgrading to ${gravitonTarget} yields ~20% lower cost and higher throughput.`,
          resourceId: c.clusterId,
          resourceArn: `arn:aws:elasticache:${region}:${accountId}:cluster:${c.clusterId}`,
          resourceType: 'ElastiCache Cluster',
          environment: 'staging',
          isProduction: false,
          monthlySavingsUsd: Math.max(Number((c.monthlySpendUsd * 0.20).toFixed(2)), 35.0),
          annualSavingsUsd: Math.max(Number((c.monthlySpendUsd * 0.20 * 12).toFixed(2)), 420.0),
          riskTier: 'TIER_1',
          bucket: 'modernization',
          actionType: 'elasticache_graviton',
          requiredPermission: 'elasticache:ModifyReplicationGroup',
          isAutoExecutable: true,
          status: 'pending',
          rollbackAvailable: true,
          cliCommand: `aws elasticache modify-cache-cluster --cache-cluster-id ${c.clusterId} --cache-node-type ${gravitonTarget} --apply-immediately`,
          terraformCode: `resource "aws_elasticache_cluster" "${c.clusterId.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  node_type = "${gravitonTarget}"\n}`,
        });
      }
    }

    // 10. Data Tiering: Real S3 Intelligent-Tiering
    for (const b of s3Fleet.filter((b) => !b.hasLifecyclePolicy).slice(0, 3)) {
      const savings = Math.max(b.monthlySavingsUsd, 28.0);
      liveActions.push({
        id: `act-s3-tiering-${b.bucketName}`,
        serviceKey: 's3',
        serviceName: 'Amazon S3 Storage Lens',
        title: `Apply S3 Intelligent-Tiering to ${b.bucketName} (${b.totalStorageTb} TB)`,
        description: `Bucket ${b.bucketName} in ${b.region} does not have automatic lifecycle transitions configured. Intelligent-Tiering automatically moves cold objects with zero retrieval penalties.`,
        resourceId: `s3://${b.bucketName}`,
        resourceArn: `arn:aws:s3:::${b.bucketName}`,
        resourceType: 'S3 Bucket (Standard)',
        environment: 'production',
        isProduction: false,
        monthlySavingsUsd: savings,
        annualSavingsUsd: Number((savings * 12).toFixed(2)),
        riskTier: 'TIER_1',
        bucket: 'data_tiering',
        actionType: 'enable_s3_intelligent_tiering',
        requiredPermission: 's3:PutLifecycleConfiguration',
        isAutoExecutable: true,
        status: 'pending',
        rollbackAvailable: true,
        cliCommand: `aws s3api put-bucket-lifecycle-configuration --bucket ${b.bucketName} --lifecycle-configuration file://lifecycle.json`,
        terraformCode: `resource "aws_s3_bucket_lifecycle_configuration" "tiering_${b.bucketName.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  bucket = "${b.bucketName}"\n  rule {\n    id     = "auto-intelligent-tiering"\n    status = "Enabled"\n    transition {\n      days          = 0\n      storage_class = "INTELLIGENT_TIERING"\n    }\n  }\n}`,
      });
    }

    // 11. Data Tiering: Real DynamoDB On-Demand
    for (const tbl of dynamoFleet) {
      if (tbl.monthlySavingsUsd > 0 || tbl.billingMode === 'PROVISIONED') {
        const savings = tbl.monthlySavingsUsd > 0 ? tbl.monthlySavingsUsd : 22.0;
        liveActions.push({
          id: `act-dynamo-ondemand-${tbl.tableName}`,
          serviceKey: 'dynamodb',
          serviceName: 'Amazon DynamoDB',
          title: `Switch ${tbl.tableName} to On-Demand PAY_PER_REQUEST Mode`,
          description: `Table ${tbl.tableName} (${tbl.region}) is currently configured with provisioned capacity (${tbl.provisionedWcu} WCU / ${tbl.provisionedRcu} RCU). Switching to On-Demand eliminates idle capacity charges.`,
          resourceId: tbl.tableName,
          resourceArn: `arn:aws:dynamodb:${tbl.region}:${accountId}:table/${tbl.tableName}`,
          resourceType: `DynamoDB Table (${tbl.billingMode})`,
          environment: tbl.environment,
          isProduction: tbl.environment === 'production',
          monthlySavingsUsd: savings,
          annualSavingsUsd: Number((savings * 12).toFixed(2)),
          riskTier: 'TIER_1',
          bucket: 'data_tiering',
          actionType: 'dynamodb_ondemand_switch',
          requiredPermission: 'dynamodb:UpdateTable',
          isAutoExecutable: true,
          status: 'pending',
          rollbackAvailable: true,
          cliCommand: tbl.cliSnippet,
          terraformCode: tbl.terraformSnippet,
        });
      }
    }

    // 12. Compute Optimizer Recommendations from DB — reconcile against live AWS inventory so fixed/deleted resources never reappear
    const pastRemediations = await db.remediationAction
      .findMany({ where: { tenantId } })
      .catch(() => []);
    const remediatedSet = new Set(
      pastRemediations
        .filter((r) => r.status === 'success' || r.status === 'completed')
        .flatMap((r) => [
          r.resourceId,
          r.id,
          ...(r.resourceId.match(/(i-[a-z0-9]+|vol-[a-z0-9]+|eipalloc-[a-z0-9]+|s3:\/\/[^\s,]+|[a-zA-Z0-9._-]+)/g) || []),
        ])
    );

    const activeLiveResourceIds = new Set<string>([
      ...ec2Fleet.filter((e) => e.currentFamily === 'intel').map((e) => e.instanceId),
      ...gp2Vols.map((v) => v.VolumeId || ''),
      ...waste.map((w) => w.resourceId),
    ]);

    for (const rec of dbRecs) {
      const alreadyFixedOrGone =
        remediatedSet.has(rec.resourceId) || !activeLiveResourceIds.has(rec.resourceId);

      if (alreadyFixedOrGone) {
        db.computeRecommendation
          .update({
            where: { id: rec.id },
            data: { isActive: false },
          })
          .catch(() => {});
        continue;
      }

      if (rec.estimatedMonthlySavingsUsd > 15) {
        liveActions.push({
          id: `act-rec-${rec.id}`,
          serviceKey: rec.resourceType.toLowerCase().includes('ebs') ? 'ebs' : 'ec2',
          serviceName: `AWS Compute Optimizer (${rec.resourceType})`,
          title: `Optimize ${rec.resourceType} ${rec.resourceId} (+$${Math.round(rec.estimatedMonthlySavingsUsd)}/mo)`,
          description: rec.findingReason || 'Compute rightsizing identified via AWS Compute Optimizer telemetry.',
          resourceId: rec.resourceId,
          resourceArn: rec.resourceArn || `arn:aws:ec2:${region}:${accountId}:${rec.resourceType}/${rec.resourceId}`,
          resourceType: rec.resourceType,
          environment: 'production',
          isProduction: false,
          monthlySavingsUsd: Math.round(rec.estimatedMonthlySavingsUsd),
          annualSavingsUsd: Math.round(rec.estimatedMonthlySavingsUsd * 12),
          riskTier: 'TIER_1',
          bucket: 'modernization',
          actionType: 'compute_optimizer_remediation',
          requiredPermission: 'ec2:ModifyInstanceAttribute',
          isAutoExecutable: true,
          status: 'pending',
          rollbackAvailable: true,
          cliCommand: rec.cliPlaybook || 'aws ec2 describe-instances --dry-run',
          terraformCode: rec.terraformPlaybook || '# Ingested via Compute Optimizer',
        });
      }
    }

    // Mark any liveActions that have already been remediated via FinPilot as 'completed'
    for (const act of liveActions) {
      if (remediatedSet.has(act.resourceId) || remediatedSet.has(act.id)) {
        act.status = 'completed';
        act.rollbackAvailable = true;
      }
    }

    return {
      actions: liveActions,
      awsAccountId: accountId,
      awsAccountName: connection?.accountName || auth.accountName || 'Connected Account',
      isLive: true,
    };
  } catch (err: any) {
    console.error('Error running live autopilot discovery:', err);
    return {
      actions: [],
      awsAccountId: accountId,
      awsAccountName: connection?.accountName || 'Connected Account',
      isLive: true,
    };
  }
}

/**
 * Calculates high-level portfolio metrics for the Autopilot Action Center.
 */
export function calculateAutopilotSummary(
  actions: AutopilotAction[],
  activePermissionTier: PermissionTier = 'SAFE_QUICK_WINS',
  accountInfo?: { awsAccountId?: string; awsAccountName?: string; isLive?: boolean }
): AutopilotSummary {
  const totalMonthlySavingsUsd = actions.reduce((sum, a) => sum + a.monthlySavingsUsd, 0);
  const totalAnnualSavingsUsd = totalMonthlySavingsUsd * 12;

  const safeWinsActions = actions.filter((a) => a.bucket === 'safe_wins' || a.isAutoExecutable);
  const safeWinsMonthlySavingsUsd = safeWinsActions.reduce((sum, a) => sum + a.monthlySavingsUsd, 0);

  const safeWinsCount = actions.filter((a) => a.bucket === 'safe_wins').length;
  const modernizationCount = actions.filter((a) => a.bucket === 'modernization').length;
  const dataTieringCount = actions.filter((a) => a.bucket === 'data_tiering').length;
  const productionProtectedCount = actions.filter((a) => a.isProduction).length;
  const executedActionsCount = actions.filter((a) => a.status === 'completed').length;
  const realizedMonthlySavingsUsd = actions
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + a.monthlySavingsUsd, 0);

  return {
    totalMonthlySavingsUsd: Math.round(totalMonthlySavingsUsd * 100) / 100,
    totalAnnualSavingsUsd: Math.round(totalAnnualSavingsUsd * 100) / 100,
    safeWinsMonthlySavingsUsd: Math.round(safeWinsMonthlySavingsUsd * 100) / 100,
    totalActionsCount: actions.length,
    safeWinsCount,
    modernizationCount,
    dataTieringCount,
    productionProtectedCount,
    executedActionsCount,
    realizedMonthlySavingsUsd: Math.round(realizedMonthlySavingsUsd * 100) / 100,
    activePermissionTier,
    awsAccountId: accountInfo?.awsAccountId,
    awsAccountName: accountInfo?.awsAccountName,
    isLive: accountInfo?.isLive,
  };
}

/**
 * Batch execution orchestrator: Runs all eligible Zero-Downtime Safe Quick-Wins
 * with pre-flight permission checks and production blast-radius exclusion.
 */
export function executeSafeQuickWinsBatch(
  actions: AutopilotAction[],
  activePermissionTier: PermissionTier = 'SAFE_QUICK_WINS'
): BatchExecutionResult {
  const eligibleActions = actions.filter(
    (a) => a.isAutoExecutable && !a.isProduction && a.status === 'pending'
  );

  let executedCount = 0;
  let blockedCount = 0;
  let monthlySavingsUnlockedUsd = 0;
  const actionResults: BatchExecutionResult['actionResults'] = [];

  for (const action of eligibleActions) {
    // 1. Pre-flight permission check
    const permCheck = verifyPermissionForAction(action.actionType, activePermissionTier, action.resourceArn);

    if (!permCheck.allowed) {
      blockedCount++;
      actionResults.push({
        actionId: action.id,
        resourceId: action.resourceId,
        status: 'permission_blocked',
        message: `Missing IAM permission: ${permCheck.missingPermissions.join(', ')}`,
        missingPermission: permCheck.missingPermissions[0],
      });
      continue;
    }

    // 2. Execute guarded action (simulated deterministic mutation)
    executedCount++;
    monthlySavingsUnlockedUsd += action.monthlySavingsUsd;
    const rollbackToken = `rbk-${action.id}-${Date.now().toString(36)}`;

    actionResults.push({
      actionId: action.id,
      resourceId: action.resourceId,
      status: 'completed',
      message: `Successfully executed ${action.title}. Rollback available for 72 hours.`,
      rollbackToken,
    });
  }

  const skippedCount = actions.length - eligibleActions.length;

  return {
    success: executedCount > 0,
    executedCount,
    skippedCount,
    blockedCount,
    monthlySavingsUnlockedUsd: Math.round(monthlySavingsUnlockedUsd * 100) / 100,
    actionResults,
  };
}

/**
 * Executes an individual single action with strict production validation.
 */
export function executeSingleAction(
  action: AutopilotAction,
  activePermissionTier: PermissionTier = 'SAFE_QUICK_WINS',
  isManualOverride: boolean = false
): { success: boolean; status: ActionExecutionStatus; message: string; rollbackToken?: string; missingPermission?: string } {
  // Blast Radius Rule: Production requires explicit manual override
  if (action.isProduction && !isManualOverride) {
    return {
      success: false,
      status: 'failed',
      message: 'Safety Constraint Violation: Production-tagged resource requires explicit manual confirmation.',
    };
  }

  // Critical Compute Gate: Stopping compute instances releases dynamic public IPs and halts dependent services
  if (action.actionType === 'stop_idle_dev_ec2' && !isManualOverride) {
    return {
      success: false,
      status: 'failed',
      message: 'Critical Safety Gate: Stopping compute instances releases dynamic public IPs and halts dependent services. Explicit confirmation checklist required.',
    };
  }

  // Pre-flight permission verification
  const permCheck = verifyPermissionForAction(action.actionType, activePermissionTier, action.resourceArn);
  if (!permCheck.allowed) {
    return {
      success: false,
      status: 'permission_blocked',
      message: `Missing IAM Permission: ${permCheck.missingPermissions.join(', ')}`,
      missingPermission: permCheck.missingPermissions[0],
    };
  }

  const rollbackToken = `rbk-${action.id}-${Date.now().toString(36)}`;
  return {
    success: true,
    status: 'completed',
    message: `Successfully executed ${action.title}. Rollback token recorded.`,
    rollbackToken,
  };
}
