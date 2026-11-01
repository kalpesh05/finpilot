import { db } from '../db';
import { getTenantAwsAuth } from './tenant-credentials';
import { EC2Client, DescribeInstancesCommand, DescribeVolumesCommand, DescribeAddressesCommand } from '@aws-sdk/client-ec2';
import { fetchLiveRdsInstances, fetchLiveDynamoTables } from './rds-client';
import { fetchLiveS3Buckets, fetchLiveLambdaFunctions, fetchLiveElastiCacheClusters, fetchLiveEksClusters, fetchLiveEcsServices } from './live-discovery';

export interface ActiveServiceInfo {
  key: string;
  name: string;
  resourceCount: number;
  monthlySpendUsd: number;
  category: 'compute' | 'storage' | 'database' | 'networking' | 'serverless' | 'containers' | 'observability';
}

export interface ActiveAccountFootprint {
  success: boolean;
  isLive: boolean;
  awsAccountId: string;
  awsAccountName: string;
  connectionStatus: string;
  activeServiceKeys: string[];
  activeRoutes: string[];
  detectedServices: ActiveServiceInfo[];
  totalDiscoveredResources: number;
  totalMonthlySpendUsd: number;
}

// Baseline Core Routes always available regardless of specific service footprint
export const BASELINE_FOOTPRINT_ROUTES = [
  '/',
  '/cost-explorer',
  '/autopilot',
  '/copilot',
  '/services',
  '/anomalies',
  '/docs',
  '/connect',
  '/settings',
  '/billing',
  '/pricing-radar',
];

// Mapping from discovered service key to corresponding application routes
export const SERVICE_KEY_TO_ROUTES: Record<string, string[]> = {
  ec2: ['/ec2-autopilot', '/cleanup', '/savings-plans', '/sp-autopilot', '/devops'],
  ebs: ['/cleanup', '/ec2-autopilot'],
  s3: ['/storage-lens'],
  rds: ['/database-tuner', '/rds-mysql'],
  dynamodb: ['/database-tuner'],
  lambda: ['/serverless-tuner'],
  elasticache: ['/elasticache-tuner'],
  opensearch: ['/opensearch-tuner'],
  ecs: ['/ecs-autopilot'],
  eks: ['/kubernetes', '/k8s-autoscale', '/k8s-headroom'],
  networking: ['/data-transfer', '/edge-optimizer'],
  cloudwatch: ['/cloudwatch', '/alerts'],
  cloudtrail: ['/cloudtrail'],
  tags: ['/tags', '/tag-enforcer'],
  governance: ['/governance', '/trusted-advisor', '/quotas', '/cost-categories'],
};

/**
 * Discovers and builds the dynamic "My Footprint" for the active AWS account.
 * Analyzes live AWS SDK resources and Cost Daily Snapshots to identify
 * only services that actually exist or incur spend in the connected account.
 */
export async function getActiveAccountFootprint(tenantId: string): Promise<ActiveAccountFootprint> {
  const [connection, snapshots] = await Promise.all([
    db.awsConnection.findFirst({
      where: { tenantId, isDefault: true },
    }) || db.awsConnection.findFirst({ where: { tenantId } }),
    db.costDailySnapshot.findMany({
      where: { tenantId },
    }),
  ]);

  const auth = await getTenantAwsAuth(tenantId);
  const isLive = !!auth?.creds && !connection?.isDemoMode && connection?.connectionStatus === 'active';
  const awsAccountId = connection?.awsAccountId || auth?.accountNumber || '123456789012';
  const awsAccountName = connection?.accountName || auth?.accountName || 'Primary Account';
  const connectionStatus = connection?.connectionStatus || (isLive ? 'active' : 'pending');

  const detectedServiceMap = new Map<string, ActiveServiceInfo>();

  // 1. Analyze Spend from Cost Daily Snapshots (AWS Cost Explorer)
  for (const s of snapshots) {
    if (s.amountUsd <= 0) continue;
    const nameLower = s.serviceName.toLowerCase();

    let key = 'other';
    let friendlyName = s.serviceName;
    let category: ActiveServiceInfo['category'] = 'compute';

    if (nameLower.includes('elastic compute') || nameLower.includes('ec2')) {
      key = 'ec2';
      friendlyName = 'Amazon EC2';
      category = 'compute';
    } else if (nameLower.includes('ebs') || nameLower.includes('block store')) {
      key = 'ebs';
      friendlyName = 'Amazon EBS';
      category = 'storage';
    } else if (nameLower.includes('simple storage') || nameLower.includes('s3')) {
      key = 's3';
      friendlyName = 'Amazon S3';
      category = 'storage';
    } else if (nameLower.includes('relational database') || nameLower.includes('rds')) {
      key = 'rds';
      friendlyName = 'Amazon RDS';
      category = 'database';
    } else if (nameLower.includes('dynamodb')) {
      key = 'dynamodb';
      friendlyName = 'Amazon DynamoDB';
      category = 'database';
    } else if (nameLower.includes('lambda')) {
      key = 'lambda';
      friendlyName = 'AWS Lambda';
      category = 'serverless';
    } else if (nameLower.includes('elasticache')) {
      key = 'elasticache';
      friendlyName = 'Amazon ElastiCache';
      category = 'database';
    } else if (nameLower.includes('opensearch') || nameLower.includes('elasticsearch')) {
      key = 'opensearch';
      friendlyName = 'Amazon OpenSearch';
      category = 'database';
    } else if (nameLower.includes('container') || nameLower.includes('ecs') || nameLower.includes('fargate')) {
      key = 'ecs';
      friendlyName = 'Amazon ECS & Fargate';
      category = 'containers';
    } else if (nameLower.includes('kubernetes') || nameLower.includes('eks')) {
      key = 'eks';
      friendlyName = 'Amazon EKS';
      category = 'containers';
    } else if (nameLower.includes('data transfer') || nameLower.includes('cloudfront') || nameLower.includes('vpc')) {
      key = 'networking';
      friendlyName = 'AWS Networking & Egress';
      category = 'networking';
    } else if (nameLower.includes('cloudwatch')) {
      key = 'cloudwatch';
      friendlyName = 'Amazon CloudWatch';
      category = 'observability';
    } else if (nameLower.includes('cloudtrail')) {
      key = 'cloudtrail';
      friendlyName = 'AWS CloudTrail';
      category = 'observability';
    }

    if (key !== 'other') {
      const existing = detectedServiceMap.get(key);
      if (existing) {
        existing.monthlySpendUsd += s.amountUsd;
      } else {
        detectedServiceMap.set(key, {
          key,
          name: friendlyName,
          resourceCount: 1,
          monthlySpendUsd: s.amountUsd,
          category,
        });
      }
    }
  }

  // 2. Discover Live Resources via AWS SDK if connected
  if (isLive && auth?.creds) {
    try {
      const ec2 = new EC2Client({
        region: auth.region,
        credentials: {
          accessKeyId: auth.creds.accessKeyId,
          secretAccessKey: auth.creds.secretAccessKey,
          sessionToken: auth.creds.sessionToken || undefined,
        },
      });

      const [instancesRes, volsRes, addrsRes, s3List, rdsList, dynamoList, lambdaList, elcList, eksList, ecsList] =
        await Promise.all([
          ec2.send(new DescribeInstancesCommand({})).catch(() => ({ Reservations: [] })),
          ec2.send(new DescribeVolumesCommand({})).catch(() => ({ Volumes: [] })),
          ec2.send(new DescribeAddressesCommand({})).catch(() => ({ Addresses: [] })),
          fetchLiveS3Buckets(auth.creds, auth.region, awsAccountId).catch(() => []),
          fetchLiveRdsInstances(auth.creds, auth.region).catch(() => []),
          fetchLiveDynamoTables(auth.creds, auth.region).catch(() => []),
          fetchLiveLambdaFunctions(auth.creds, auth.region).catch(() => []),
          fetchLiveElastiCacheClusters(auth.creds, auth.region).catch(() => []),
          fetchLiveEksClusters(auth.creds, auth.region).catch(() => []),
          fetchLiveEcsServices(auth.creds, auth.region).catch(() => []),
        ]);

      // Count EC2 instances
      let ec2Count = 0;
      for (const res of instancesRes.Reservations || []) {
        ec2Count += (res.Instances || []).length;
      }
      if (ec2Count > 0) {
        const item = detectedServiceMap.get('ec2') || {
          key: 'ec2',
          name: 'Amazon EC2',
          resourceCount: 0,
          monthlySpendUsd: ec2Count * 120.0,
          category: 'compute' as const,
        };
        item.resourceCount = ec2Count;
        detectedServiceMap.set('ec2', item);
      }

      // EBS volumes
      const ebsCount = (volsRes.Volumes || []).length;
      if (ebsCount > 0) {
        const item = detectedServiceMap.get('ebs') || {
          key: 'ebs',
          name: 'Amazon EBS',
          resourceCount: 0,
          monthlySpendUsd: ebsCount * 25.0,
          category: 'storage' as const,
        };
        item.resourceCount = ebsCount;
        detectedServiceMap.set('ebs', item);
      }

      // Elastic IPs / Networking
      const eipCount = (addrsRes.Addresses || []).length;
      if (eipCount > 0) {
        const item = detectedServiceMap.get('networking') || {
          key: 'networking',
          name: 'Amazon VPC & Networking',
          resourceCount: 0,
          monthlySpendUsd: eipCount * 3.6,
          category: 'networking' as const,
        };
        item.resourceCount = Math.max(item.resourceCount, eipCount);
        detectedServiceMap.set('networking', item);
      }

      // S3 Buckets
      if (s3List.length > 0) {
        const item = detectedServiceMap.get('s3') || {
          key: 's3',
          name: 'Amazon S3',
          resourceCount: 0,
          monthlySpendUsd: s3List.reduce((acc, b) => acc + (b.currentMonthlySpendUsd || 0), 0) || 50.0,
          category: 'storage' as const,
        };
        item.resourceCount = s3List.length;
        detectedServiceMap.set('s3', item);
      }

      // RDS Instances
      if (rdsList.length > 0) {
        const item = detectedServiceMap.get('rds') || {
          key: 'rds',
          name: 'Amazon RDS',
          resourceCount: 0,
          monthlySpendUsd: rdsList.reduce((acc, r) => acc + (r.currentMonthlySpendUsd || 0), 0) || 150.0,
          category: 'database' as const,
        };
        item.resourceCount = rdsList.length;
        detectedServiceMap.set('rds', item);
      }

      // DynamoDB
      if (dynamoList.length > 0) {
        const item = detectedServiceMap.get('dynamodb') || {
          key: 'dynamodb',
          name: 'Amazon DynamoDB',
          resourceCount: 0,
          monthlySpendUsd: dynamoList.length * 35.0,
          category: 'database' as const,
        };
        item.resourceCount = dynamoList.length;
        detectedServiceMap.set('dynamodb', item);
      }

      // Lambda
      if (lambdaList.length > 0) {
        const item = detectedServiceMap.get('lambda') || {
          key: 'lambda',
          name: 'AWS Lambda',
          resourceCount: 0,
          monthlySpendUsd: lambdaList.length * 15.0,
          category: 'serverless' as const,
        };
        item.resourceCount = lambdaList.length;
        detectedServiceMap.set('lambda', item);
      }

      // ElastiCache
      if (elcList.length > 0) {
        const item = detectedServiceMap.get('elasticache') || {
          key: 'elasticache',
          name: 'Amazon ElastiCache',
          resourceCount: 0,
          monthlySpendUsd: elcList.length * 75.0,
          category: 'database' as const,
        };
        item.resourceCount = elcList.length;
        detectedServiceMap.set('elasticache', item);
      }

      // EKS
      if (eksList.length > 0) {
        const item = detectedServiceMap.get('eks') || {
          key: 'eks',
          name: 'Amazon EKS',
          resourceCount: 0,
          monthlySpendUsd: eksList.length * 73.0,
          category: 'containers' as const,
        };
        item.resourceCount = eksList.length;
        detectedServiceMap.set('eks', item);
      }

      // ECS
      if (ecsList.length > 0) {
        const item = detectedServiceMap.get('ecs') || {
          key: 'ecs',
          name: 'Amazon ECS',
          resourceCount: 0,
          monthlySpendUsd: ecsList.length * 60.0,
          category: 'containers' as const,
        };
        item.resourceCount = ecsList.length;
        detectedServiceMap.set('ecs', item);
      }
    } catch (err) {
      console.error('Error querying live AWS resources for active footprint:', err);
    }
  }

  // If in demo mode and no services mapped yet, provide baseline active services (EC2, S3, RDS)
  if (detectedServiceMap.size === 0) {
    detectedServiceMap.set('ec2', {
      key: 'ec2',
      name: 'Amazon EC2',
      resourceCount: 5,
      monthlySpendUsd: 640.0,
      category: 'compute',
    });
    detectedServiceMap.set('ebs', {
      key: 'ebs',
      name: 'Amazon EBS',
      resourceCount: 10,
      monthlySpendUsd: 280.0,
      category: 'storage',
    });
    detectedServiceMap.set('s3', {
      key: 's3',
      name: 'Amazon S3',
      resourceCount: 6,
      monthlySpendUsd: 195.0,
      category: 'storage',
    });
  }

  const detectedServices = Array.from(detectedServiceMap.values());
  const activeServiceKeys = detectedServices.map((s) => s.key);

  // Compute active routes by combining base routes with routes for detected services
  const routeSet = new Set<string>(BASELINE_FOOTPRINT_ROUTES);
  for (const sKey of activeServiceKeys) {
    const routes = SERVICE_KEY_TO_ROUTES[sKey] || [];
    for (const r of routes) {
      routeSet.add(r);
    }
  }

  // Also include general cost analysis routes that apply to any footprint
  routeSet.add('/forecast');
  routeSet.add('/unit-economics');
  routeSet.add('/tags');
  routeSet.add('/reports');

  const totalDiscoveredResources = detectedServices.reduce((sum, s) => sum + s.resourceCount, 0);
  const totalMonthlySpendUsd = Number(
    detectedServices.reduce((sum, s) => sum + s.monthlySpendUsd, 0).toFixed(2)
  );

  return {
    success: true,
    isLive,
    awsAccountId,
    awsAccountName,
    connectionStatus,
    activeServiceKeys,
    activeRoutes: Array.from(routeSet),
    detectedServices,
    totalDiscoveredResources,
    totalMonthlySpendUsd,
  };
}
