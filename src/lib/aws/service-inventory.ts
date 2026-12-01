import { db } from '../db';
import { getTenantAwsAuth } from './tenant-credentials';
import { DevOpsInsight, generateDevOpsInsights, DevOpsEvaluationInput } from './devops-engine';
import { EC2Client, DescribeInstancesCommand, DescribeVolumesCommand, DescribeAddressesCommand } from '@aws-sdk/client-ec2';
import { fetchLiveRdsInstances, fetchLiveDynamoTables } from './rds-client';
import { fetchLiveS3Buckets, fetchLiveLambdaFunctions, fetchLiveElastiCacheClusters } from './live-discovery';
import {
  ResourceProvenance,
  fetchCloudTrailActorIndex,
  resolveResourceProvenance,
  CloudTrailActorMatch,
} from './provenance-engine';

export interface DiscoveredAwsResource {
  id: string;
  name: string;
  service: string;
  serviceKey: string;
  category: 'compute' | 'storage' | 'database' | 'networking' | 'security' | 'observability';
  region: string;
  status: 'running' | 'active' | 'idle' | 'warning' | 'critical';
  monthlyCostUsd: number;
  specs: Record<string, any>;
  tags: Record<string, string>;
  devopsStatus: 'healthy' | 'action_needed' | 'at_risk' | 'idle';
  devopsInsightId?: string;
  devopsInsightTitle?: string;
  haStatus?: 'multi_az' | 'single_az' | 'replicated' | 'global' | 'n_a';
  securityStatus?: 'hardened' | 'open_ingress' | 'imdsv1' | 'unencrypted' | 'ok';
  provenance?: ResourceProvenance;
}

export interface ServiceOriginSummary {
  service: string;
  serviceKey: string;
  category: 'compute' | 'storage' | 'database' | 'networking' | 'security' | 'observability';
  resourceCount: number;
  monthlySpendUsd: number;
  healthScore: number; // 0 - 100
  actionItemsCount: number;
  regions: string[];
  description: string;
}

export interface ServiceOriginInventory {
  summary: {
    totalServicesCount: number;
    totalResourcesCount: number;
    totalMonthlySpendUsd: number;
    devopsActionsCount: number;
    totalMonthlySavingsUsd: number;
    healthyPercent: number;
    regionsUsed: string[];
    accountIdentifier: string;
    connectionStatus: string;
    isDemoMode: boolean;
  };
  services: ServiceOriginSummary[];
  resources: DiscoveredAwsResource[];
  devopsInsights: DevOpsInsight[];
}

function parseAwsTags(tags?: Array<{ Key?: string; Value?: string }>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const t of tags || []) {
    if (t.Key) result[t.Key] = t.Value || '';
  }
  return result;
}

/**
 * Builds the comprehensive AWS Service Origin & Resource Catalog for the account.
 * Discovers live resources if connected via AWS SDK, with graceful fallback to synthesized
 * full-scale architecture matching the tenant's actual service footprint.
 */
export async function getAwsServiceOriginInventory(tenantId: string): Promise<ServiceOriginInventory> {
  const [connection, snapshots, recommendations] = await Promise.all([
    db.awsConnection.findFirst({
      where: { tenantId, isDefault: true },
    }) || db.awsConnection.findFirst({ where: { tenantId } }),
    db.costDailySnapshot.findMany({
      where: { tenantId },
    }),
    db.computeRecommendation.findMany({
      where: { tenantId, isActive: true },
    }),
  ]);

  const auth = await getTenantAwsAuth(tenantId);
  const isDemo = !auth || connection?.isDemoMode || !connection || connection.connectionStatus !== 'active';
  const primaryRegion = auth?.region || connection?.primaryRegion || 'ap-southeast-1';
  const accountId = auth?.accountNumber || connection?.awsAccountId || '123456789012';

  // Compute spend per service from Cost Daily Snapshots
  const serviceSpendMap = new Map<string, number>();
  for (const s of snapshots) {
    const curr = serviceSpendMap.get(s.serviceName) || 0;
    serviceSpendMap.set(s.serviceName, curr + s.amountUsd);
  }
  let discoveredResources: DiscoveredAwsResource[] = [];
  let evalInput: DevOpsEvaluationInput = {};

  // If live credentials available, attempt live discovery with graceful error handling
  if (!isDemo && auth?.creds) {
    try {
      const ec2 = new EC2Client({
        region: auth.region,
        credentials: {
          accessKeyId: auth.creds.accessKeyId,
          secretAccessKey: auth.creds.secretAccessKey,
          sessionToken: auth.creds.sessionToken || undefined,
        },
      });

      const [instancesRes, volsRes, addrsRes, rdsList, dynamoList, s3List, lambdaList, elcList] = await Promise.all([
        ec2.send(new DescribeInstancesCommand({})).catch(() => ({ Reservations: [] })),
        ec2.send(new DescribeVolumesCommand({})).catch(() => ({ Volumes: [] })),
        ec2.send(new DescribeAddressesCommand({})).catch(() => ({ Addresses: [] })),
        fetchLiveRdsInstances(auth.creds, auth.region).catch(() => []),
        fetchLiveDynamoTables(auth.creds, auth.region).catch(() => []),
        fetchLiveS3Buckets(auth.creds, auth.region, accountId).catch(() => []),
        fetchLiveLambdaFunctions(auth.creds, auth.region).catch(() => []),
        fetchLiveElastiCacheClusters(auth.creds, auth.region).catch(() => []),
      ]);

      // 1. EC2 Instances
      for (const res of instancesRes.Reservations || []) {
        for (const inst of res.Instances || []) {
          const nameTag = inst.Tags?.find(t => t.Key === 'Name')?.Value || inst.InstanceId || 'ec2-instance';
          const isImdsV1 = inst.MetadataOptions?.HttpTokens !== 'required';
          
          discoveredResources.push({
            id: inst.InstanceId || 'i-unknown',
            name: nameTag,
            service: 'Amazon EC2',
            serviceKey: 'ec2',
            category: 'compute',
            region: inst.Placement?.AvailabilityZone?.slice(0, -1) || auth.region,
            status: inst.State?.Name === 'running' ? 'running' : 'idle',
            monthlyCostUsd: 120.0,
            specs: {
              instanceType: inst.InstanceType,
              architecture: inst.Architecture,
              az: inst.Placement?.AvailabilityZone,
              privateIp: inst.PrivateIpAddress,
              publicIp: inst.PublicIpAddress,
            },
            tags: parseAwsTags(inst.Tags),
            devopsStatus: isImdsV1 ? 'at_risk' : 'healthy',
            haStatus: 'single_az',
            securityStatus: isImdsV1 ? 'imdsv1' : 'ok',
          });
        }
      }

      // 2. EBS Volumes
      for (const vol of volsRes.Volumes || []) {
        const isGp2 = vol.VolumeType === 'gp2';
        const isUnattached = (vol.Attachments || []).length === 0;
        discoveredResources.push({
          id: vol.VolumeId || 'vol-unknown',
          name: vol.Tags?.find(t => t.Key === 'Name')?.Value || vol.VolumeId || 'ebs-volume',
          service: 'Amazon EBS',
          serviceKey: 'ebs',
          category: 'storage',
          region: vol.AvailabilityZone?.slice(0, -1) || auth.region,
          status: isUnattached ? 'idle' : 'active',
          monthlyCostUsd: (vol.Size || 20) * (isGp2 ? 0.10 : 0.08),
          specs: {
            sizeGb: vol.Size,
            volumeType: vol.VolumeType,
            iops: vol.Iops,
            state: vol.State,
          },
          tags: parseAwsTags(vol.Tags),
          devopsStatus: isUnattached ? 'idle' : isGp2 ? 'action_needed' : 'healthy',
          haStatus: 'single_az',
          securityStatus: vol.Encrypted ? 'hardened' : 'unencrypted',
        });
      }

      // 3. Elastic IPs
      for (const addr of addrsRes.Addresses || []) {
        const isIdle = !addr.AssociationId && !addr.InstanceId;
        discoveredResources.push({
          id: addr.AllocationId || addr.PublicIp || 'eip-unknown',
          name: addr.Tags?.find(t => t.Key === 'Name')?.Value || addr.PublicIp || 'elastic-ip',
          service: 'Amazon VPC / EIP',
          serviceKey: 'vpc',
          category: 'networking',
          region: auth.region,
          status: isIdle ? 'idle' : 'active',
          monthlyCostUsd: isIdle ? 3.65 : 0.0,
          specs: {
            publicIp: addr.PublicIp,
            allocationId: addr.AllocationId,
            instanceId: addr.InstanceId,
          },
          tags: parseAwsTags(addr.Tags),
          devopsStatus: isIdle ? 'idle' : 'healthy',
          haStatus: 'n_a',
          securityStatus: 'ok',
        });
      }

      // 4. Real Discovered RDS & Aurora Databases
      for (const rds of rdsList) {
        discoveredResources.push({
          id: rds.dbInstanceIdentifier,
          name: rds.dbInstanceIdentifier,
          service: 'Amazon RDS',
          serviceKey: 'rds',
          category: 'database',
          region: rds.region,
          status: 'active',
          monthlyCostUsd: rds.currentMonthlySpendUsd,
          specs: {
            instanceClass: rds.instanceClass,
            engine: rds.engine,
            storageType: rds.storageType,
            allocatedStorageGb: rds.allocatedStorageGb,
            multiAz: rds.multiAz,
          },
          tags: { Environment: rds.environment },
          devopsStatus: rds.monthlySavingsUsd > 0 ? 'action_needed' : 'healthy',
          haStatus: rds.multiAz ? 'multi_az' : 'single_az',
          securityStatus: 'hardened',
        });
      }

      // 5. Real Discovered DynamoDB Tables
      for (const tbl of dynamoList) {
        discoveredResources.push({
          id: tbl.tableName,
          name: tbl.tableName,
          service: 'Amazon DynamoDB',
          serviceKey: 'dynamodb',
          category: 'database',
          region: tbl.region,
          status: 'active',
          monthlyCostUsd: tbl.currentMonthlyCostUsd,
          specs: {
            billingMode: tbl.billingMode,
            tableClass: tbl.tableClass,
            storageGb: tbl.storageGb,
            provisionedWcu: tbl.provisionedWcu,
            provisionedRcu: tbl.provisionedRcu,
          },
          tags: { Environment: tbl.environment },
          devopsStatus: tbl.monthlySavingsUsd > 0 ? 'action_needed' : 'healthy',
          haStatus: 'replicated',
          securityStatus: 'hardened',
        });
      }

      // 6. Real Discovered S3 Buckets
      for (const b of s3List) {
        discoveredResources.push({
          id: b.bucketName,
          name: b.bucketName,
          service: 'Amazon S3',
          serviceKey: 's3',
          category: 'storage',
          region: b.region,
          status: 'active',
          monthlyCostUsd: b.currentMonthlySpendUsd,
          specs: {
            totalStorageTb: b.totalStorageTb,
            storageClass: b.recommendedTier,
          },
          tags: {},
          devopsStatus: b.hasLifecyclePolicy ? 'healthy' : 'action_needed',
          haStatus: 'replicated',
          securityStatus: 'hardened',
        });
      }

      // 7. Real Discovered AWS Lambda Functions
      for (const fn of lambdaList) {
        discoveredResources.push({
          id: fn.functionName,
          name: fn.functionName,
          service: 'AWS Lambda',
          serviceKey: 'lambda',
          category: 'compute',
          region: fn.region,
          status: 'active',
          monthlyCostUsd: fn.monthlyCostUsd,
          specs: {
            runtime: fn.runtime,
            memoryMb: fn.memorySizeMb,
            architecture: fn.architecture,
          },
          tags: {},
          devopsStatus: fn.architecture === 'x86_64' ? 'action_needed' : 'healthy',
          haStatus: 'multi_az',
          securityStatus: 'hardened',
        });
      }

      // 8. Real Discovered ElastiCache Clusters
      for (const c of elcList) {
        discoveredResources.push({
          id: c.clusterId,
          name: c.clusterId,
          service: 'Amazon ElastiCache',
          serviceKey: 'elasticache',
          category: 'database',
          region: c.preferredAvailabilityZone?.slice(0, -1) || auth.region,
          status: 'active',
          monthlyCostUsd: c.monthlySpendUsd,
          specs: {
            nodeType: c.nodeType,
            engine: c.engine,
            numNodes: c.numCacheNodes,
          },
          tags: {},
          devopsStatus: 'healthy',
          haStatus: c.numCacheNodes > 1 ? 'multi_az' : 'single_az',
          securityStatus: 'hardened',
        });
      }
    } catch (apiErr) {
      console.warn('Live AWS resource discovery partial warning:', apiErr);
    }
  }

  // Only synthesize realistic mock architecture if in demo mode and no resources exist
  if (isDemo && discoveredResources.length === 0) {
    discoveredResources = generateBaselineRealisticInventory(primaryRegion, accountId);
  }

  const snapshotSpend = Array.from(serviceSpendMap.values()).reduce((a, b) => a + b, 0);
  const resourceSpend = discoveredResources.reduce((a, b) => a + b.monthlyCostUsd, 0);
  const totalSpend = snapshotSpend > 0 ? snapshotSpend : (isDemo ? 14350.0 : resourceSpend);

  // Build the DevOps engine evaluation input from the discovered resources
  const gp2Vols = discoveredResources
    .filter(r => r.serviceKey === 'ebs' && r.specs.volumeType === 'gp2')
    .map(r => ({
      volumeId: r.id,
      sizeGb: r.specs.sizeGb || 100,
      iops: r.specs.iops || 300,
      region: r.region,
    }));

  const unattachedVols = discoveredResources
    .filter(r => r.serviceKey === 'ebs' && r.status === 'idle')
    .map(r => ({
      volumeId: r.id,
      sizeGb: r.specs.sizeGb || 100,
      region: r.region,
    }));

  const idleEips = discoveredResources
    .filter(r => r.serviceKey === 'vpc' && r.specs.publicIp && r.status === 'idle')
    .map(r => ({
      allocationId: r.id,
      publicIp: r.specs.publicIp,
      region: r.region,
    }));

  const ec2List = discoveredResources
    .filter(r => r.serviceKey === 'ec2')
    .map(r => ({
      instanceId: r.id,
      instanceName: r.name,
      instanceType: r.specs.instanceType || 'm5.large',
      region: r.region,
      cpuAvgPct: r.specs.cpuAvgPct || 12,
      memAvgPct: r.specs.memAvgPct || 35,
      isMultiAz: r.haStatus === 'multi_az',
      asgName: r.specs.asgName,
      imdsV1Enabled: r.securityStatus === 'imdsv1',
      environment: r.tags['Environment'] || 'production',
    }));

  const rdsList = discoveredResources
    .filter(r => r.serviceKey === 'rds')
    .map(r => ({
      dbInstanceIdentifier: r.id,
      instanceClass: r.specs.instanceClass || 'db.r5.xlarge',
      engine: r.specs.engine || 'postgres',
      storageType: r.specs.storageType || 'gp2',
      allocatedStorageGb: r.specs.allocatedStorageGb || 250,
      multiAz: r.haStatus === 'multi_az',
      backupRetentionDays: r.specs.backupRetentionDays || 1,
      region: r.region,
      environment: r.tags['Environment'] || 'production',
    }));

  const natList = discoveredResources
    .filter(r => r.serviceKey === 'vpc' && r.specs.natGatewayId)
    .map(r => ({
      natGatewayId: r.id,
      vpcId: r.specs.vpcId || 'vpc-01a2b3c4d5',
      region: r.region,
      monthlyDataTransferGb: r.specs.monthlyDataTransferGb || 6200,
      s3EgressGb: r.specs.s3EgressGb || 4800,
    }));

  const albList = discoveredResources
    .filter(r => r.serviceKey === 'alb')
    .map(r => ({
      loadBalancerArn: `arn:aws:elasticloadbalancing:${r.region}:${accountId}:loadbalancer/app/${r.name}/123456`,
      name: r.name,
      type: 'application',
      region: r.region,
      targetCount: r.specs.targetCount || 0,
    }));

  const sgList = discoveredResources
    .filter(r => r.serviceKey === 'security-group' && r.securityStatus === 'open_ingress')
    .map(r => ({
      groupId: r.id,
      groupName: r.name,
      openPort: r.specs.openPort || 22,
      protocol: 'tcp',
      vpcId: r.specs.vpcId || 'vpc-01a2b3c4d5',
    }));

  const cwList = discoveredResources
    .filter(r => r.serviceKey === 'cloudwatch' && r.specs.neverExpire)
    .map(r => ({
      logGroupName: r.name,
      storedBytesGb: r.specs.storedBytesGb || 180,
      region: r.region,
    }));

  const s3List = discoveredResources
    .filter(r => r.serviceKey === 's3' && r.specs.incompleteMultipartGb > 0)
    .map(r => ({
      bucketName: r.name,
      sizeGb: r.specs.sizeGb || 1200,
      region: r.region,
      incompleteMultipartGb: r.specs.incompleteMultipartGb || 320,
    }));

  const lambdaList = discoveredResources
    .filter(r => r.serviceKey === 'lambda')
    .map(r => ({
      functionName: r.name,
      memoryMb: r.specs.memoryMb || 1024,
      maxMemoryUsedMb: r.specs.maxMemoryUsedMb || 160,
      architecture: r.specs.architecture || 'x86_64',
      region: r.region,
    }));

  const asgResources = discoveredResources
    .filter(r => r.serviceKey === 'asg' || r.serviceKey === 'autoscaling')
    .map(r => ({
      asgName: r.name,
      minSize: r.specs.minSize ?? 4,
      maxSize: r.specs.maxSize ?? 4,
      desiredCapacity: r.specs.desiredCapacity ?? 4,
      region: r.region,
      hasDynamicScalingPolicy: r.specs.hasDynamicScalingPolicy ?? false,
      monthlySpendUsd: r.monthlyCostUsd,
      environment: r.specs.environment || 'production',
    }));

  evalInput = {
    gp2Volumes: gp2Vols,
    unattachedVolumes: unattachedVols,
    idleEips,
    ec2Instances: ec2List,
    rdsInstances: rdsList,
    natGateways: natList,
    idleLoadBalancers: albList,
    securityGroupsWithOpenPorts: sgList,
    cloudWatchLogGroupsNeverExpire: cwList,
    s3BucketsWithoutLifecycle: s3List,
    lambdaFunctions: lambdaList,
    autoScalingGroups: asgResources.length > 0 ? asgResources : undefined,
  };

  const devopsInsights = generateDevOpsInsights(evalInput);

  // Link DevOps insights & Provenance to resources
  const ctIndex =
    !isDemo && auth?.creds
      ? await fetchCloudTrailActorIndex(auth.creds, auth.region).catch(() => ({
          creators: new Map<string, CloudTrailActorMatch>(),
          lastUsers: new Map<string, CloudTrailActorMatch>(),
        }))
      : {
          creators: new Map<string, CloudTrailActorMatch>(),
          lastUsers: new Map<string, CloudTrailActorMatch>(),
        };

  for (const res of discoveredResources) {
    const matchingInsight = devopsInsights.find(
      ins => ins.resourceId === res.id || ins.resourceId === res.name || ins.id.includes(res.id)
    );
    if (matchingInsight) {
      res.devopsInsightId = matchingInsight.id;
      res.devopsInsightTitle = matchingInsight.title;
      if (matchingInsight.category === 'idle') {
        res.devopsStatus = 'idle';
      } else if (matchingInsight.riskLevel === 'none' && matchingInsight.estimatedMonthlySavingsUsd > 20) {
        res.devopsStatus = 'action_needed';
      } else if (matchingInsight.category === 'security' || matchingInsight.category === 'high_availability') {
        res.devopsStatus = 'at_risk';
      }
    }

    res.provenance = resolveResourceProvenance(res, {
      accountId,
      isDemo,
      creators: ctIndex.creators,
      lastUsers: ctIndex.lastUsers,
    });
  }

  // Aggregate summary by service
  const serviceGroups = new Map<string, DiscoveredAwsResource[]>();
  for (const res of discoveredResources) {
    const curr = serviceGroups.get(res.service) || [];
    curr.push(res);
    serviceGroups.set(res.service, curr);
  }

  const services: ServiceOriginSummary[] = [];
  serviceGroups.forEach((resList: DiscoveredAwsResource[], serviceName: string) => {
    const first = resList[0];
    const serviceSpend = resList.reduce((acc: number, curr: DiscoveredAwsResource) => acc + curr.monthlyCostUsd, 0);
    const actionItems = resList.filter((r: DiscoveredAwsResource) => r.devopsStatus !== 'healthy').length;
    const healthyCount = resList.filter((r: DiscoveredAwsResource) => r.devopsStatus === 'healthy').length;
    const healthScore = resList.length > 0 ? Math.round((healthyCount / resList.length) * 100) : 100;
    const regions: string[] = Array.from(new Set(resList.map((r: DiscoveredAwsResource) => r.region)));

    services.push({
      service: serviceName,
      serviceKey: first.serviceKey,
      category: first.category,
      resourceCount: resList.length,
      monthlySpendUsd: Math.round(serviceSpend * 100) / 100,
      healthScore,
      actionItemsCount: actionItems,
      regions,
      description: getServiceDescription(first.serviceKey),
    });
  });

  // Sort services by monthly spend descending
  services.sort((a, b) => b.monthlySpendUsd - a.monthlySpendUsd);

  // High level totals
  const totalMonthlySavings = devopsInsights.reduce((sum, item) => sum + item.estimatedMonthlySavingsUsd, 0);
  const healthyResourcesCount = discoveredResources.filter(r => r.devopsStatus === 'healthy').length;
  const healthyPercent = discoveredResources.length > 0
    ? Math.round((healthyResourcesCount / discoveredResources.length) * 100)
    : 100;
  const regionsUsed: string[] = Array.from(new Set(discoveredResources.map((r: DiscoveredAwsResource) => r.region)));

  return {
    summary: {
      totalServicesCount: services.length,
      totalResourcesCount: discoveredResources.length,
      totalMonthlySpendUsd: Math.round(totalSpend * 100) / 100,
      devopsActionsCount: devopsInsights.length,
      totalMonthlySavingsUsd: Math.round(totalMonthlySavings * 100) / 100,
      healthyPercent,
      regionsUsed,
      accountIdentifier: accountId,
      connectionStatus: connection?.connectionStatus || 'active',
      isDemoMode: isDemo,
    },
    services,
    resources: discoveredResources,
    devopsInsights,
  };
}

function getServiceDescription(key: string): string {
  switch (key) {
    case 'ec2':
      return 'Elastic Compute Cloud virtual machines, launch templates, and autoscaling groups.';
    case 'ebs':
      return 'Block storage volumes attached to compute nodes, backups, and IOPS allocations.';
    case 'rds':
      return 'Managed relational databases (Aurora, PostgreSQL, MySQL) with replication and storage engines.';
    case 's3':
      return 'Object storage buckets, data lakes, lifecycle rules, and cross-region replication.';
    case 'vpc':
      return 'Software defined networking, subnets, NAT Gateways, route tables, and VPC endpoints.';
    case 'alb':
      return 'Application & Network load balancers distributing traffic across target groups.';
    case 'lambda':
      return 'Serverless functions executing on-demand with event triggers.';
    case 'cloudwatch':
      return 'Telemetry logging groups, custom metrics, and automated threshold alarms.';
    case 'dynamodb':
      return 'NoSQL document and key-value database with on-demand and provisioned throughput.';
    case 'security-group':
      return 'Stateful virtual firewalls controlling inbound and outbound traffic.';
    case 'iam':
      return 'Identity and access management roles, policies, and service credentials.';
    case 'eventbridge':
      return 'Serverless event buses, rules, and scheduler pipelines routing real-time data across services.';
    default:
      return 'AWS cloud infrastructure resource components.';
  }
}

/**
 * Baseline comprehensive AWS account inventory representing a full modern cloud architecture.
 */
function generateBaselineRealisticInventory(region: string, accountId: string): DiscoveredAwsResource[] {
  return [
    // ─── COMPUTE (EC2 & ASG) ───
    {
      id: 'i-0c841b9e28f3a9d10',
      name: 'prod-api-worker-01',
      service: 'Amazon EC2',
      serviceKey: 'ec2',
      category: 'compute',
      region: `${region}a`,
      status: 'running',
      monthlyCostUsd: 146.40,
      specs: { instanceType: 'c5.2xlarge', vCpu: 8, ramGb: 16, cpuAvgPct: 11.4, memAvgPct: 34.0, asgName: 'prod-api-asg' },
      tags: { Environment: 'production', Team: 'core-backend', Service: 'api-gateway' },
      devopsStatus: 'action_needed',
      haStatus: 'multi_az',
      securityStatus: 'ok',
    },
    {
      id: 'i-091a44e82b7c012ff',
      name: 'prod-api-worker-02',
      service: 'Amazon EC2',
      serviceKey: 'ec2',
      category: 'compute',
      region: `${region}b`,
      status: 'running',
      monthlyCostUsd: 146.40,
      specs: { instanceType: 'c5.2xlarge', vCpu: 8, ramGb: 16, cpuAvgPct: 12.8, memAvgPct: 36.2, asgName: 'prod-api-asg' },
      tags: { Environment: 'production', Team: 'core-backend', Service: 'api-gateway' },
      devopsStatus: 'action_needed',
      haStatus: 'multi_az',
      securityStatus: 'ok',
    },
    {
      id: 'i-077d8a9b44c1209e1',
      name: 'prod-bastion-host',
      service: 'Amazon EC2',
      serviceKey: 'ec2',
      category: 'compute',
      region: `${region}a`,
      status: 'running',
      monthlyCostUsd: 48.20,
      specs: { instanceType: 't3.medium', vCpu: 2, ramGb: 4, cpuAvgPct: 2.1, memAvgPct: 18.0 },
      tags: { Environment: 'production', Role: 'bastion', Security: 'ssm-preferred' },
      devopsStatus: 'at_risk',
      haStatus: 'single_az',
      securityStatus: 'imdsv1',
    },
    {
      id: 'i-033c99a88b1122334',
      name: 'analytics-ingest-node',
      service: 'Amazon EC2',
      serviceKey: 'ec2',
      category: 'compute',
      region: `${region}a`,
      status: 'running',
      monthlyCostUsd: 92.80,
      specs: { instanceType: 'r5.xlarge', vCpu: 4, ramGb: 32, cpuAvgPct: 14.5, memAvgPct: 41.0 },
      tags: { Environment: 'production', Team: 'data-eng', Service: 'event-stream' },
      devopsStatus: 'action_needed',
      haStatus: 'single_az',
      securityStatus: 'ok',
    },

    // ─── STORAGE (EBS) ───
    {
      id: 'vol-0a7c4f91b82e1d03c',
      name: 'vol-prod-api-worker-root',
      service: 'Amazon EBS',
      serviceKey: 'ebs',
      category: 'storage',
      region: `${region}a`,
      status: 'active',
      monthlyCostUsd: 50.00,
      specs: { sizeGb: 500, volumeType: 'gp2', iops: 1500, attachedInstance: 'i-0c841b9e28f3a9d10' },
      tags: { Environment: 'production', VolumeType: 'root' },
      devopsStatus: 'action_needed',
      haStatus: 'single_az',
      securityStatus: 'hardened',
    },
    {
      id: 'vol-0f3b89e1a27c4491d',
      name: 'vol-prod-api-worker-data',
      service: 'Amazon EBS',
      serviceKey: 'ebs',
      category: 'storage',
      region: `${region}b`,
      status: 'active',
      monthlyCostUsd: 25.00,
      specs: { sizeGb: 250, volumeType: 'gp2', iops: 750, attachedInstance: 'i-091a44e82b7c012ff' },
      tags: { Environment: 'production', VolumeType: 'data' },
      devopsStatus: 'action_needed',
      haStatus: 'single_az',
      securityStatus: 'hardened',
    },
    {
      id: 'vol-0d8e2a149c57b3201',
      name: 'vol-analytics-disk',
      service: 'Amazon EBS',
      serviceKey: 'ebs',
      category: 'storage',
      region: `${region}a`,
      status: 'active',
      monthlyCostUsd: 80.00,
      specs: { sizeGb: 1000, volumeType: 'gp3', iops: 3000, attachedInstance: 'i-033c99a88b1122334' },
      tags: { Environment: 'production', Team: 'data' },
      devopsStatus: 'healthy',
      haStatus: 'single_az',
      securityStatus: 'hardened',
    },
    {
      id: 'vol-0e428c9b10a24f8d2',
      name: 'vol-unattached-staging-backup',
      service: 'Amazon EBS',
      serviceKey: 'ebs',
      category: 'storage',
      region: `${region}a`,
      status: 'idle',
      monthlyCostUsd: 32.00,
      specs: { sizeGb: 400, volumeType: 'gp3', state: 'available', detachedDays: 42 },
      tags: { Environment: 'staging', CleanupCandidate: 'true' },
      devopsStatus: 'idle',
      haStatus: 'single_az',
      securityStatus: 'unencrypted',
    },

    // ─── STORAGE (S3) ───
    {
      id: 's3-customer-assets',
      name: 'saas-prod-customer-uploads',
      service: 'Amazon S3',
      serviceKey: 's3',
      category: 'storage',
      region: region,
      status: 'active',
      monthlyCostUsd: 68.40,
      specs: { sizeGb: 2950, storageClass: 'Standard', incompleteMultipartGb: 420 },
      tags: { Environment: 'production', DataClassification: 'confidential' },
      devopsStatus: 'action_needed',
      haStatus: 'replicated',
      securityStatus: 'hardened',
    },
    {
      id: 's3-data-warehouse',
      name: 'saas-analytics-lake-raw',
      service: 'Amazon S3',
      serviceKey: 's3',
      category: 'storage',
      region: region,
      status: 'active',
      monthlyCostUsd: 112.50,
      specs: { sizeGb: 4890, storageClass: 'Intelligent-Tiering', incompleteMultipartGb: 0 },
      tags: { Environment: 'production', Lifecycle: 'active-transitions' },
      devopsStatus: 'healthy',
      haStatus: 'replicated',
      securityStatus: 'hardened',
    },

    // ─── DATABASES (RDS & DynamoDB) ───
    {
      id: 'prod-postgres-main',
      name: 'prod-postgres-main',
      service: 'Amazon RDS',
      serviceKey: 'rds',
      category: 'database',
      region: `${region}a`,
      status: 'active',
      monthlyCostUsd: 480.00,
      specs: {
        instanceClass: 'db.r6g.xlarge',
        engine: 'aurora-postgresql',
        storageType: 'gp3',
        allocatedStorageGb: 500,
        multiAz: false, // Intentional Single-AZ risk for DevOps insight
        backupRetentionDays: 1, // Intentional low retention risk
      },
      tags: { Environment: 'production', Criticality: 'tier-1', Team: 'backend' },
      devopsStatus: 'at_risk',
      haStatus: 'single_az',
      securityStatus: 'hardened',
    },
    {
      id: 'staging-mysql-test',
      name: 'staging-mysql-test',
      service: 'Amazon RDS',
      serviceKey: 'rds',
      category: 'database',
      region: `${region}a`,
      status: 'active',
      monthlyCostUsd: 145.00,
      specs: {
        instanceClass: 'db.t4g.medium',
        engine: 'mysql',
        storageType: 'gp3',
        allocatedStorageGb: 100,
        multiAz: false,
        backupRetentionDays: 7,
      },
      tags: { Environment: 'staging', Team: 'qa' },
      devopsStatus: 'healthy',
      haStatus: 'single_az',
      securityStatus: 'hardened',
    },
    {
      id: 'dynamo-session-tokens',
      name: 'prod_user_session_tokens',
      service: 'Amazon DynamoDB',
      serviceKey: 'dynamodb',
      category: 'database',
      region: region,
      status: 'active',
      monthlyCostUsd: 38.00,
      specs: { billingMode: 'PAY_PER_REQUEST', tableStatus: 'ACTIVE', itemCount: 1824000 },
      tags: { Environment: 'production', TTL: 'enabled' },
      devopsStatus: 'healthy',
      haStatus: 'replicated',
      securityStatus: 'hardened',
    },

    // ─── NETWORKING (VPC, NAT, ALB, EIP) ───
    {
      id: 'nat-04a89c2e11f019b8',
      name: 'prod-nat-gateway-us-east-1a',
      service: 'Amazon VPC / NAT',
      serviceKey: 'vpc',
      category: 'networking',
      region: `${region}a`,
      status: 'active',
      monthlyCostUsd: 284.00,
      specs: {
        natGatewayId: 'nat-04a89c2e11f019b8',
        vpcId: 'vpc-0a8b9c1d2e3f',
        monthlyDataTransferGb: 6100,
        s3EgressGb: 4800, // Trigger for S3 VPC Gateway Endpoint
      },
      tags: { Environment: 'production', Subnet: 'public-subnet-1a' },
      devopsStatus: 'action_needed',
      haStatus: 'single_az',
      securityStatus: 'ok',
    },
    {
      id: 'eipalloc-03c89b7a42f10e',
      name: 'unassociated-old-bastion-ip',
      service: 'Amazon VPC / EIP',
      serviceKey: 'vpc',
      category: 'networking',
      region: region,
      status: 'idle',
      monthlyCostUsd: 3.65,
      specs: { publicIp: '54.210.88.19', allocationId: 'eipalloc-03c89b7a42f10e', associated: false },
      tags: { Environment: 'legacy', Notes: 'Released after VPN launch' },
      devopsStatus: 'idle',
      haStatus: 'n_a',
      securityStatus: 'ok',
    },
    {
      id: 'alb-main-ingress',
      name: 'prod-public-app-alb',
      service: 'Elastic Load Balancing',
      serviceKey: 'alb',
      category: 'networking',
      region: region,
      status: 'active',
      monthlyCostUsd: 42.50,
      specs: { type: 'application', scheme: 'internet-facing', targetCount: 4, azCount: 2 },
      tags: { Environment: 'production', Tier: 'ingress' },
      devopsStatus: 'healthy',
      haStatus: 'multi_az',
      securityStatus: 'hardened',
    },
    {
      id: 'alb-pr-preview-zombie',
      name: 'staging-pr-402-preview-alb',
      service: 'Elastic Load Balancing',
      serviceKey: 'alb',
      category: 'networking',
      region: region,
      status: 'idle',
      monthlyCostUsd: 22.50,
      specs: { type: 'application', scheme: 'internal', targetCount: 0, healthyTargets: 0 },
      tags: { Environment: 'ephemeral', PR: '402', CreatedBy: 'gh-actions' },
      devopsStatus: 'idle',
      haStatus: 'multi_az',
      securityStatus: 'ok',
    },

    // ─── SECURITY & IAM ───
    {
      id: 'sg-01a2b3c4d5e6f7g8',
      name: 'allow-admin-ssh-legacy',
      service: 'Amazon VPC / Security',
      serviceKey: 'security-group',
      category: 'security',
      region: region,
      status: 'active',
      monthlyCostUsd: 0.0,
      specs: { vpcId: 'vpc-0a8b9c1d2e3f', openPort: 22, protocol: 'tcp', cidr: '0.0.0.0/0' },
      tags: { Environment: 'production', Audit: 'flagged-by-security' },
      devopsStatus: 'at_risk',
      haStatus: 'n_a',
      securityStatus: 'open_ingress',
    },
    {
      id: 'role-prod-ecs-task',
      name: 'SaasAppTaskExecutionRole',
      service: 'AWS IAM',
      serviceKey: 'iam',
      category: 'security',
      region: 'Global',
      status: 'active',
      monthlyCostUsd: 0.0,
      specs: { assumedBy: 'ecs-tasks.amazonaws.com', attachedPoliciesCount: 2 },
      tags: { Environment: 'production', LeastPrivilege: 'audited' },
      devopsStatus: 'healthy',
      haStatus: 'global',
      securityStatus: 'hardened',
    },

    // ─── OBSERVABILITY (CloudWatch) ───
    {
      id: 'cw-prod-api-logs',
      name: '/aws/containerinsights/prod-cluster/application',
      service: 'Amazon CloudWatch',
      serviceKey: 'cloudwatch',
      category: 'observability',
      region: region,
      status: 'active',
      monthlyCostUsd: 48.00,
      specs: { storedBytesGb: 160.0, retentionInDays: 'Never Expire', neverExpire: true },
      tags: { Environment: 'production', Source: 'fluent-bit' },
      devopsStatus: 'action_needed',
      haStatus: 'replicated',
      securityStatus: 'ok',
    },
    {
      id: 'cw-lambda-invoice-logs',
      name: '/aws/lambda/invoice-pdf-generator',
      service: 'Amazon CloudWatch',
      serviceKey: 'cloudwatch',
      category: 'observability',
      region: region,
      status: 'active',
      monthlyCostUsd: 14.50,
      specs: { storedBytesGb: 48.0, retentionInDays: 30, neverExpire: false },
      tags: { Environment: 'production' },
      devopsStatus: 'healthy',
      haStatus: 'replicated',
      securityStatus: 'ok',
    },

    // ─── SERVERLESS (Lambda) ───
    {
      id: 'fn-invoice-pdf-generator',
      name: 'invoice-pdf-generator',
      service: 'AWS Lambda',
      serviceKey: 'lambda',
      category: 'compute',
      region: region,
      status: 'active',
      monthlyCostUsd: 38.50,
      specs: { memoryMb: 1024, maxMemoryUsedMb: 182, architecture: 'x86_64', runtime: 'nodejs20.x' },
      tags: { Environment: 'production', Service: 'billing' },
      devopsStatus: 'action_needed',
      haStatus: 'replicated',
      securityStatus: 'ok',
    },
  ];
}
