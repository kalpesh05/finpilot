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
 * Returns the aggregated catalog of high-confidence optimization actions
 * across Compute, Storage, Database, Caching, Containers, and Networking.
 */
export function getAggregatedAutopilotActions(): AutopilotAction[] {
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
 * Calculates high-level portfolio metrics for the Autopilot Action Center.
 */
export function calculateAutopilotSummary(
  actions: AutopilotAction[],
  activePermissionTier: PermissionTier = 'SAFE_QUICK_WINS'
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
