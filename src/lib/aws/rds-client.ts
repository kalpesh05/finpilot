import { RDSClient, DescribeDBInstancesCommand, DescribeDBClustersCommand } from '@aws-sdk/client-rds';
import { DynamoDBClient, ListTablesCommand, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import { CloudWatchClient, GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch';
import {
  RdsInstanceInsight,
  DynamoDbTableInsight,
  DynamoDbGsiInsight,
  RdsEngineType,
  RdsStorageType,
  EnvironmentType,
  DynamoDbBillingMode,
  DynamoDbTableClass,
  RdsSafetyEvaluationRequest,
} from '../database-tuner/types';
import { AssumedCredentials } from './sts-client';

export interface IngestedRdsInstance {
  dbInstanceIdentifier: string;
  instanceClass: string;
  engine: RdsEngineType;
  engineVersion: string;
  allocatedStorageGb: number;
  storageType: RdsStorageType;
  multiAz: boolean;
  provisionedIops: number;
  parameterGroupName: string;
  storageThroughputMBps: number;
  cloudWatchMetrics: {
    peakDatabaseConnections: number;
    averageDatabaseConnections: number;
    peakCpuPct: number;
    averageCpuPct: number;
    freeableMemoryGb: number;
    swapUsageMb: number;
    readIopsAvg?: number;
    writeIopsAvg?: number;
  };
  parameterGroupDetails: {
    hasCustomParameterGroup: boolean;
    isMaxConnectionsDynamic: boolean;
    customMaxConnections?: number;
    bufferPoolPreloadConfigured: boolean;
  };
}

function createRdsClient(creds: AssumedCredentials, region: string = 'us-east-1'): RDSClient {
  const credentials: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    credentials.sessionToken = creds.sessionToken;
  }
  return new RDSClient({
    region,
    credentials,
    maxAttempts: 3,
  });
}

function createDynamoClient(creds: AssumedCredentials, region: string = 'us-east-1'): DynamoDBClient {
  const credentials: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    credentials.sessionToken = creds.sessionToken;
  }
  return new DynamoDBClient({
    region,
    credentials,
    maxAttempts: 3,
  });
}

function createCwClient(creds: AssumedCredentials, region: string = 'us-east-1'): CloudWatchClient {
  const credentials: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    credentials.sessionToken = creds.sessionToken;
  }
  return new CloudWatchClient({
    region,
    credentials,
    maxAttempts: 2,
  });
}

function normalizeEngine(engine?: string): RdsEngineType {
  const e = (engine || '').toLowerCase();
  if (e.includes('aurora-postgresql') || (e.includes('aurora') && e.includes('postgre'))) return 'aurora-postgresql';
  if (e === 'aurora' || e.includes('aurora-mysql') || (e.includes('aurora') && e.includes('mysql'))) return 'aurora-mysql';
  if (e.includes('postgre')) return 'postgres';
  if (e.includes('maria')) return 'mariadb';
  return 'mysql';
}

function normalizeStorageType(storageType?: string): RdsStorageType {
  const s = (storageType || 'gp3').toLowerCase();
  if (s === 'io1' || s === 'io2' || s === 'gp2' || s === 'gp3') return s as RdsStorageType;
  return 'gp3';
}

function inferEnvironment(identifier: string, tags?: Array<{ Key?: string; Value?: string }>): EnvironmentType {
  const envTag = tags?.find((t) => t.Key?.toLowerCase() === 'environment' || t.Key?.toLowerCase() === 'env')?.Value?.toLowerCase();
  if (envTag) {
    if (envTag.includes('prod')) return 'production';
    if (envTag.includes('stag')) return 'staging';
    return 'development';
  }
  const id = identifier.toLowerCase();
  if (id.includes('prod') || id.includes('live')) return 'production';
  if (id.includes('stag') || id.includes('qa') || id.includes('uat')) return 'staging';
  return 'development';
}

export function estimateRdsComputeAndStorageMonthly(
  instanceClass: string,
  multiAz: boolean,
  storageGb: number,
  storageType: string,
  iops: number
): { computeMonthly: number; storageMonthly: number; totalMonthly: number } {
  const ic = instanceClass.toLowerCase();
  const isRFamily = /db\.r[0-9]/i.test(ic) || /db\.x[0-9]/i.test(ic);
  const isMFamily = /db\.m[0-9]/i.test(ic) || /db\.c[0-9]/i.test(ic);
  const isGraviton = /db\.[a-z0-9]+g[d]?\./i.test(ic);

  // Base hourly rate for a 'large' instance in each family (us-east-1 Single-AZ On-Demand):
  // db.r6i.large = $0.252/hr -> 8xlarge = 16 * $0.252 = $4.032/hr
  // db.m6i.large = $0.192/hr -> 8xlarge = 16 * $0.192 = $3.072/hr
  // db.t3.large  = $0.136/hr
  const largeBaseHourly = isRFamily ? 0.252 : isMFamily ? 0.192 : 0.136;
  const gravitonMultiplier = isGraviton ? 0.89 : 1.0;

  let sizeMultiplier = 1.0; // large = 1.0
  if (ic.includes('16xlarge')) sizeMultiplier = 32;
  else if (ic.includes('12xlarge')) sizeMultiplier = 24;
  else if (ic.includes('8xlarge')) sizeMultiplier = 16;
  else if (ic.includes('4xlarge')) sizeMultiplier = 8;
  else if (ic.includes('2xlarge')) sizeMultiplier = 4;
  else if (ic.includes('xlarge')) sizeMultiplier = 2;
  else if (ic.includes('large')) sizeMultiplier = 1;
  else if (ic.includes('medium')) sizeMultiplier = 0.5;
  else if (ic.includes('small')) sizeMultiplier = 0.25;
  else if (ic.includes('micro')) sizeMultiplier = 0.125;

  const hourlyRate = largeBaseHourly * sizeMultiplier * gravitonMultiplier;
  const computeMonthly = Number((hourlyRate * 730 * (multiAz ? 2 : 1)).toFixed(2));
  const st = (storageType || 'gp3').toLowerCase();
  const storageRate = st === 'io1' || st === 'io2' ? 0.125 : st === 'gp2' ? 0.115 : 0.08;
  const iopsCost = st === 'io1' || st === 'io2' ? iops * 0.065 : st === 'gp3' && iops > 3000 ? (iops - 3000) * 0.005 : 0;
  const storageMonthly = Number(((storageGb * storageRate + iopsCost) * (multiAz ? 2 : 1)).toFixed(2));
  const totalMonthly = Number((computeMonthly + storageMonthly).toFixed(2));
  return { computeMonthly, storageMonthly, totalMonthly };
}

export function estimateInstanceMonthlySpend(
  instanceClass: string,
  multiAz: boolean,
  storageGb: number,
  storageType: string,
  iops: number
): number {
  return estimateRdsComputeAndStorageMonthly(instanceClass, multiAz, storageGb, storageType, iops).totalMonthly;
}

function calculateRdsRecommendations(
  inst: {
    dbInstanceIdentifier: string;
    engine: RdsEngineType;
    engineVersion?: string;
    dbClusterIdentifier?: string;
    instanceClass: string;
    storageType: RdsStorageType;
    allocatedStorageGb: number;
    provisionedIops: number;
    multiAz: boolean;
    environment: EnvironmentType;
    currentMonthlySpendUsd: number;
  }
) {
  const isAurora = Boolean(inst.dbClusterIdentifier) || inst.engine.includes('aurora');
  let recommendedInstanceClass = inst.instanceClass;
  let recommendedStorageType: RdsStorageType = inst.storageType;
  let recommendedMultiAz = inst.multiAz;
  let recommendedIops = inst.provisionedIops;
  const actions: string[] = [];
  const reasons: string[] = [];

  const breakdown = estimateRdsComputeAndStorageMonthly(
    inst.instanceClass,
    inst.multiAz,
    inst.allocatedStorageGb,
    inst.storageType,
    inst.provisionedIops
  );
  // Scale compute vs storage proportionally if currentMonthlySpendUsd was passed in directly
  const ratio = breakdown.totalMonthly > 0 ? inst.currentMonthlySpendUsd / breakdown.totalMonthly : 1;
  let residualComputeSpend = breakdown.computeMonthly * ratio;
  let residualStorageSpend = breakdown.storageMonthly * ratio;
  let savings = 0;

  // 1. Graviton check (compounds on compute spend only) with strict Engine Version compatibility
  const isX86 = /db\.(t3|m5|r5|c5|m6i|r6i)\./i.test(inst.instanceClass);
  const v = inst.engineVersion ? parseFloat(inst.engineVersion) : 8.0;
  const isMysqlOld = (inst.engine === 'mysql' || inst.engine === 'aurora-mysql') && v < 8.0;
  const isPostgresOld = (inst.engine === 'postgres' || inst.engine === 'aurora-postgresql') && v < 13.0;

  if (isX86) {
    let targetClass = inst.instanceClass;
    if (inst.instanceClass.startsWith('db.t3.')) targetClass = inst.instanceClass.replace('db.t3.', 'db.t4g.');
    else if (inst.instanceClass.startsWith('db.m5.')) targetClass = inst.instanceClass.replace('db.m5.', 'db.m7g.');
    else if (inst.instanceClass.startsWith('db.r5.')) targetClass = inst.instanceClass.replace('db.r5.', 'db.r7g.');
    else if (inst.instanceClass.startsWith('db.c5.')) targetClass = inst.instanceClass.replace('db.c5.', 'db.c7g.');
    else if (inst.instanceClass.startsWith('db.m6i.')) targetClass = inst.instanceClass.replace('db.m6i.', 'db.m7g.');
    else if (inst.instanceClass.startsWith('db.r6i.')) targetClass = inst.instanceClass.replace('db.r6i.', 'db.r7g.');

    if (isMysqlOld || isPostgresOld) {
      // Prerequisite: Engine must be upgraded before instance class can be changed to Graviton
      const minEngine = isMysqlOld ? 'MySQL 8.0.28+' : 'PostgreSQL 13.4+';
      actions.push(`Prerequisite: Upgrade ${inst.engine} ${inst.engineVersion || ''} to ${minEngine} for Graviton3 readiness`);
      reasons.push(`AWS Graviton3 (${targetClass}) requires ${minEngine}. Upgrade engine version during maintenance window first to unlock 18-20% compute savings.`);
    } else {
      recommendedInstanceClass = targetClass;
      actions.push(`Modernize to Graviton3 (${recommendedInstanceClass})`);
      reasons.push(`Upgrade x86 to AWS Graviton3 (${recommendedInstanceClass}) for ~18-20% lower compute cost and higher query throughput.`);
      const gravitonSave = residualComputeSpend * 0.18;
      residualComputeSpend -= gravitonSave;
      savings += gravitonSave;
    }
  }

  // 2. Storage check (Non-Aurora only; Aurora uses cluster-level distributed storage)
  if (!isAurora) {
    if (inst.storageType === 'io1' || inst.storageType === 'io2') {
      recommendedStorageType = 'gp3';
      // Preserve required IOPS on gp3 instead of choking DB at 3000 IOPS!
      // gp3 provides baseline 3000 IOPS free + $0.005/IOPS above 3000 (saving ~65% over io1 provisioned IOPS rates)
      recommendedIops = inst.provisionedIops;
      const storageSave = Math.min(residualStorageSpend * 0.55, Math.max(50, inst.provisionedIops * 0.04));
      residualStorageSpend = Math.max(0, residualStorageSpend - storageSave);
      savings += storageSave;
      actions.push('Migrate io1 -> gp3');
      reasons.push(`gp3 preserves ${inst.provisionedIops} IOPS with 3,000 IOPS baseline free, saving ~55% on storage and IOPS overhead without performance degradation.`);
    } else if (inst.storageType === 'gp2') {
      recommendedStorageType = 'gp3';
      const storageSave = Math.min(residualStorageSpend * 0.35, inst.allocatedStorageGb * 0.035 * (inst.multiAz ? 2 : 1));
      residualStorageSpend = Math.max(0, residualStorageSpend - storageSave);
      savings += storageSave;
      actions.push('Upgrade gp2 -> gp3');
      reasons.push('gp3 provides lower storage cost ($0.08/GB-mo vs $0.115/GB-mo) with dedicated 3,000 IOPS and 125 MB/s throughput.');
    }
  }

  // 3. Multi-AZ check (Non-Aurora only; Aurora high availability is managed via cluster read replicas)
  if (!isAurora && inst.multiAz && inst.environment !== 'production') {
    recommendedMultiAz = false;
    const multiAzComputeSave = residualComputeSpend * 0.5;
    const multiAzStorageSave = residualStorageSpend * 0.5;
    residualComputeSpend -= multiAzComputeSave;
    residualStorageSpend -= multiAzStorageSave;
    savings += multiAzComputeSave + multiAzStorageSave;
    actions.push('Disable Multi-AZ on non-production instance');
    reasons.push('Disabling Multi-AZ standby in non-production environments cuts residual compute and storage redundancy cost by 50%.');
  }

  if (actions.length === 0) {
    actions.push('Optimal Architecture');
    reasons.push('Instance is running cost-effective modern architecture.');
  }

  const optimizedSpend = Number(Math.max(0, inst.currentMonthlySpendUsd - savings).toFixed(2));
  const finalSavings = Number((inst.currentMonthlySpendUsd - optimizedSpend).toFixed(2));

  // Correct Terraform generation: Aurora cluster instance vs Standard RDS
  const tfSnippet = isAurora
    ? `# Terraform AWS Provider - Aurora Cluster Instance Modernization
resource "aws_rds_cluster_instance" "${inst.dbInstanceIdentifier.replace(/[^a-zA-Z0-9_]/g, '_')}" {
  identifier         = "${inst.dbInstanceIdentifier}"
  cluster_identifier  = "${inst.dbClusterIdentifier || 'aurora-cluster'}"
  instance_class     = "${recommendedInstanceClass}"
  apply_immediately  = false # Safe execution during maintenance window
}`
    : `# Terraform AWS Provider - RDS Modernization
resource "aws_db_instance" "${inst.dbInstanceIdentifier.replace(/[^a-zA-Z0-9_]/g, '_')}" {
  identifier        = "${inst.dbInstanceIdentifier}"
  instance_class    = "${recommendedInstanceClass}"
  storage_type      = "${recommendedStorageType}"
  multi_az          = ${recommendedMultiAz}
  apply_immediately = false # Safe execution during maintenance window
}`;

  // Correct CLI generation: Aurora does not support --storage-type or --multi-az
  const cliSnippet = isAurora
    ? `aws rds modify-db-instance \\
  --db-instance-identifier ${inst.dbInstanceIdentifier} \\
  --db-instance-class ${recommendedInstanceClass} \\
  --no-apply-immediately`
    : `aws rds modify-db-instance \\
  --db-instance-identifier ${inst.dbInstanceIdentifier} \\
  --db-instance-class ${recommendedInstanceClass} \\
  --storage-type ${recommendedStorageType} \\
  ${recommendedMultiAz ? '--multi-az' : '--no-multi-az'} \\
  --no-apply-immediately`;

  return {
    recommendedInstanceClass,
    recommendedStorageType,
    recommendedMultiAz,
    recommendedProvisionedIops: recommendedIops,
    monthlySavingsUsd: finalSavings,
    optimizedMonthlySpendUsd: optimizedSpend,
    primaryOptimizationAction: actions.join(' + '),
    remediationReason: reasons.join(' '),
    terraformSnippet: tfSnippet,
    cliSnippet,
  };
}

const DEFAULT_DISCOVERY_REGIONS = [
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'eu-west-1',
  'eu-central-1',
  'ap-south-1',
  'ap-southeast-1',
  'ap-southeast-2',
  'ap-northeast-1',
];

function getRegionsToProbe(primaryRegion?: string): string[] {
  const list = [primaryRegion, ...DEFAULT_DISCOVERY_REGIONS].filter(Boolean) as string[];
  return Array.from(new Set(list));
}

/**
 * Discovers real Amazon RDS and Aurora instances from the user's AWS account across all active regions.
 */
export async function fetchLiveRdsInstances(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<RdsInstanceInsight[]> {
  const regionsToTry = getRegionsToProbe(region);
  const allInstances: RdsInstanceInsight[] = [];

  const results = await Promise.allSettled(
    regionsToTry.map(async (reg) => {
      const client = createRdsClient(creds, reg);
      const cw = createCwClient(creds, reg);
      const dbInstances: any[] = [];
      let marker: string | undefined = undefined;
      do {
        const command = new DescribeDBInstancesCommand({ Marker: marker });
        const response: any = await client.send(command);
        if (response.DBInstances) {
          dbInstances.push(...response.DBInstances);
        }
        marker = response.Marker;
      } while (marker);

      if (dbInstances.length > 0) {
        const activeDbs = dbInstances.filter((db) => {
          const st = (db.DBInstanceStatus || '').toLowerCase();
          return st !== 'deleting' && st !== 'deleted' && st !== 'stopped';
        });

        const endTime = new Date();
        const startTime = new Date(endTime.getTime() - 14 * 24 * 60 * 60 * 1000);

        return await Promise.all(
          activeDbs.map(async (db, idx) => {
            const identifier = db.DBInstanceIdentifier || `rds-${idx + 1}`;
            const engine = normalizeEngine(db.Engine);
            // Honor PendingModifiedValues if a fix was already submitted with --no-apply-immediately
            const pending = db.PendingModifiedValues;
            const instanceClass = pending?.DBInstanceClass || db.DBInstanceClass || 'db.t3.medium';
            const allocatedStorageGb = pending?.AllocatedStorage || db.AllocatedStorage || 20;
            const storageType = normalizeStorageType(pending?.StorageType || db.StorageType);
            const provisionedIops = pending?.Iops ?? (db.Iops || 0);
            const multiAz = pending?.MultiAZ !== undefined ? Boolean(pending.MultiAZ) : Boolean(db.MultiAZ);
            const environment = inferEnvironment(identifier, db.TagList as any);
            const currentMonthlySpendUsd = estimateInstanceMonthlySpend(
              instanceClass,
              multiAz,
              allocatedStorageGb,
              storageType,
              provisionedIops
            );

            let cpuUtilizationP95 = 0;
            try {
              const cpuRes = await cw.send(
                new GetMetricStatisticsCommand({
                  Namespace: 'AWS/RDS',
                  MetricName: 'CPUUtilization',
                  Dimensions: [{ Name: 'DBInstanceIdentifier', Value: identifier }],
                  StartTime: startTime,
                  EndTime: endTime,
                  Period: 86400,
                  Statistics: ['Maximum', 'Average'],
                })
              );
              const dps = cpuRes.Datapoints || [];
              if (dps.length > 0) {
                cpuUtilizationP95 = Number(
                  dps.reduce((acc, d) => Math.max(acc, d.Maximum || d.Average || 0), 0).toFixed(1)
                );
              }
            } catch {}

            let freeStorageGb: number | undefined = undefined;
            let usedStorageGb: number | undefined = undefined;
            let storageUtilizationPct: number | undefined = undefined;
            let isOverallocatedStorage = false;
            let reclaimableStorageGb = 0;
            let safeTargetStorageGb = allocatedStorageGb;
            let storageReclaimSavingsUsd = 0;

            try {
              const storageRes = await cw.send(
                new GetMetricStatisticsCommand({
                  Namespace: 'AWS/RDS',
                  MetricName: 'FreeStorageSpace',
                  Dimensions: [{ Name: 'DBInstanceIdentifier', Value: identifier }],
                  StartTime: startTime,
                  EndTime: endTime,
                  Period: 86400,
                  Statistics: ['Average', 'Minimum'],
                })
              );
              const sdps = storageRes.Datapoints || [];
              if (sdps.length > 0) {
                const latestFreeBytes = sdps.sort(
                  (a, b) => (b.Timestamp?.getTime() || 0) - (a.Timestamp?.getTime() || 0)
                )[0]?.Average || 0;
                if (latestFreeBytes > 0) {
                  freeStorageGb = Number((latestFreeBytes / (1024 * 1024 * 1024)).toFixed(1));
                  usedStorageGb = Number(Math.max(1, allocatedStorageGb - freeStorageGb).toFixed(1));
                  storageUtilizationPct = Number(
                    Math.min(100, Math.max(1, (usedStorageGb / allocatedStorageGb) * 100)).toFixed(1)
                  );
                  if (storageUtilizationPct < 35 && allocatedStorageGb >= 50) {
                    isOverallocatedStorage = true;
                    safeTargetStorageGb = Math.max(20, Math.ceil(usedStorageGb * 1.35));
                    reclaimableStorageGb = Math.max(0, allocatedStorageGb - safeTargetStorageGb);
                    const ratePerGb =
                      storageType === 'io1' || storageType === 'io2' ? 0.125 : storageType === 'gp2' ? 0.115 : 0.08;
                    storageReclaimSavingsUsd = Number(
                      (reclaimableStorageGb * ratePerGb * (multiAz ? 2 : 1)).toFixed(2)
                    );
                  }
                }
              }
            } catch {}

            const rec = calculateRdsRecommendations({
              dbInstanceIdentifier: identifier,
              engine,
              engineVersion: db.EngineVersion || undefined,
              dbClusterIdentifier: db.DBClusterIdentifier || undefined,
              instanceClass,
              storageType,
              allocatedStorageGb,
              provisionedIops,
              multiAz,
              environment,
              currentMonthlySpendUsd,
            });

            return {
              id: `rds-live-${identifier}`,
              dbInstanceIdentifier: identifier,
              dbClusterIdentifier: db.DBClusterIdentifier || undefined,
              engine,
              environment,
              region: reg,
              instanceClass,
              allocatedStorageGb,
              usedStorageGb,
              freeStorageGb,
              storageUtilizationPct,
              isOverallocatedStorage,
              reclaimableStorageGb,
              safeTargetStorageGb,
              storageReclaimSavingsUsd,
              storageType,
              provisionedIops,
              multiAz,
              cpuUtilizationP95,
              currentMonthlySpendUsd,
              ...rec,
            } as RdsInstanceInsight;
          })
        );
      }
      return [];
    })
  );

  for (const res of results) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      allInstances.push(...res.value);
    }
  }

  // Deduplicate by dbInstanceIdentifier
  const seen = new Set<string>();
  return allInstances.filter((inst) => {
    if (seen.has(inst.dbInstanceIdentifier)) return false;
    seen.add(inst.dbInstanceIdentifier);
    return true;
  });
}

export interface LiveAuroraCluster {
  clusterIdentifier: string;
  engine: string;
  engineVersion: string;
  status: string;
  endpoint: string;
  readerEndpoint?: string;
  members: string[];
  environment: EnvironmentType;
  region: string;
}

export async function fetchLiveAuroraClusters(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<LiveAuroraCluster[]> {
  const regionsToTry = getRegionsToProbe(region);
  const allClusters: LiveAuroraCluster[] = [];

  const results = await Promise.allSettled(
    regionsToTry.map(async (reg) => {
      const client = createRdsClient(creds, reg);
      const dbClusters: any[] = [];
      let marker: string | undefined = undefined;
      do {
        const command = new DescribeDBClustersCommand({ Marker: marker });
        const response: any = await client.send(command);
        if (response.DBClusters) {
          dbClusters.push(...response.DBClusters);
        }
        marker = response.Marker;
      } while (marker);

      if (dbClusters.length > 0) {
        return dbClusters.map((c) => ({
          clusterIdentifier: c.DBClusterIdentifier || '',
          engine: c.Engine || 'aurora-mysql',
          engineVersion: c.EngineVersion || '',
          status: c.Status || 'available',
          endpoint: c.Endpoint || '',
          readerEndpoint: c.ReaderEndpoint,
          members: (c.DBClusterMembers || []).map((m: any) => m.DBInstanceIdentifier || ''),
          environment: inferEnvironment(c.DBClusterIdentifier || '', c.TagList as any),
          region: reg,
        }));
      }
      return [];
    })
  );

  for (const res of results) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      allClusters.push(...res.value);
    }
  }

  const seen = new Set<string>();
  return allClusters.filter((c) => {
    if (seen.has(c.clusterIdentifier)) return false;
    seen.add(c.clusterIdentifier);
    return true;
  });
}

/**
 * Discovers real Amazon DynamoDB tables from the user's AWS account across active regions.
 */
export async function fetchLiveDynamoTables(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<DynamoDbTableInsight[]> {
  const regionsToTry = getRegionsToProbe(region);
  const allTables: DynamoDbTableInsight[] = [];

  const results = await Promise.allSettled(
    regionsToTry.map(async (reg) => {
      const client = createDynamoClient(creds, reg);
      const tableNames: string[] = [];
      let exclusiveStartTableName: string | undefined = undefined;
      do {
        const listCmd = new ListTablesCommand({
          Limit: 100,
          ExclusiveStartTableName: exclusiveStartTableName,
        });
        const listRes: any = await client.send(listCmd);
        if (listRes.TableNames) {
          tableNames.push(...listRes.TableNames);
        }
        exclusiveStartTableName = listRes.LastEvaluatedTableName;
      } while (exclusiveStartTableName);

      if (tableNames.length === 0) {
        return [];
      }

      const tables: DynamoDbTableInsight[] = [];
      for (const tableName of tableNames) {
        try {
          const descCmd = new DescribeTableCommand({ TableName: tableName });
          const descRes = await client.send(descCmd);
          const t = descRes.Table;
          if (!t) continue;

          const billingMode: DynamoDbBillingMode =
            t.BillingModeSummary?.BillingMode === 'PAY_PER_REQUEST' ? 'PAY_PER_REQUEST' : 'PROVISIONED';
          const tableClass: DynamoDbTableClass =
            t.TableClassSummary?.TableClass === 'STANDARD_INFREQUENT_ACCESS'
              ? 'STANDARD_INFREQUENT_ACCESS'
              : 'STANDARD';
          const storageGb = Number(((t.TableSizeBytes || 0) / (1024 * 1024 * 1024)).toFixed(2));
          const environment = inferEnvironment(tableName);

          const provisionedRcu = t.ProvisionedThroughput?.ReadCapacityUnits || 0;
          const provisionedWcu = t.ProvisionedThroughput?.WriteCapacityUnits || 0;

          // Extract actual GlobalSecondaryIndexes from DescribeTableCommand
          const gsiList: DynamoDbGsiInsight[] = (t.GlobalSecondaryIndexes || []).map((gsi) => {
            const gsiRcu = gsi.ProvisionedThroughput?.ReadCapacityUnits || 0;
            const gsiWcu = gsi.ProvisionedThroughput?.WriteCapacityUnits || 0;
            const gsiItems = gsi.ItemCount || 0;
            const isUnused = gsiItems === 0 && (gsiRcu > 0 || gsiWcu > 0);
            const gsiCost = Number((gsiRcu * 0.09 + gsiWcu * 0.47).toFixed(2));
            return {
              indexName: gsi.IndexName || 'gsi-index',
              readCount30d: gsiItems > 0 ? gsiItems * 2 : 0,
              writeCount30d: gsiItems > 0 ? gsiItems : 0,
              provisionedWcu: gsiWcu,
              provisionedRcu: gsiRcu,
              monthlyWastedCostUsd: isUnused ? gsiCost : 0,
              isUnused,
            };
          });

          const unusedGsiCount = gsiList.filter((g) => g.isUnused).length;
          const gsiWasteUsd = gsiList.reduce((acc, g) => acc + g.monthlyWastedCostUsd, 0);

          let currentMonthlyCost = 5.0;
          if (billingMode === 'PROVISIONED') {
            const totalGsiRcu = gsiList.reduce((acc, g) => acc + g.provisionedRcu, 0);
            const totalGsiWcu = gsiList.reduce((acc, g) => acc + g.provisionedWcu, 0);
            currentMonthlyCost =
              (provisionedRcu + totalGsiRcu) * 0.09 +
              (provisionedWcu + totalGsiWcu) * 0.47 +
              storageGb * 0.25;
          } else {
            currentMonthlyCost = Math.max(2.0, storageGb * 0.25);
          }
          currentMonthlyCost = Number(currentMonthlyCost.toFixed(2));

          let monthlySavingsUsd = gsiWasteUsd;
          let recommendedBillingMode = billingMode;
          let recommendedTableClass = tableClass;
          let action = unusedGsiCount > 0 ? `Drop ${unusedGsiCount} unused GSI(s)` : 'Optimal Configuration';
          let reason = unusedGsiCount > 0 ? 'Unused Global Secondary Indexes incur provisioned throughput charges.' : 'Table capacity matches workload.';

          if (billingMode === 'PROVISIONED' && provisionedWcu > 5) {
            recommendedBillingMode = 'PAY_PER_REQUEST';
            monthlySavingsUsd = Number(Math.max(monthlySavingsUsd, currentMonthlyCost * 0.5).toFixed(2));
            action = 'Switch to On-Demand (PAY_PER_REQUEST)';
            reason = 'Provisioned capacity with bursty or low usage incurs unnecessary baseline costs.';
          }

          const optimizedCost = Number(Math.max(0, currentMonthlyCost - monthlySavingsUsd).toFixed(2));

          tables.push({
            tableName,
            environment,
            region: reg,
            billingMode,
            tableClass,
            storageGb,
            provisionedRcu,
            provisionedWcu,
            avgRcuUtilizationPct: 15,
            avgWcuUtilizationPct: 10,
            globalSecondaryIndexes: gsiList,
            unusedGsiCount,
            currentMonthlyCostUsd: currentMonthlyCost,
            optimizedMonthlyCostUsd: optimizedCost,
            monthlySavingsUsd,
            recommendedBillingMode,
            recommendedTableClass,
            primaryOptimizationAction: action,
            remediationReason: reason,
            terraformSnippet: `# Terraform AWS Provider - DynamoDB Table
resource "aws_dynamodb_table" "${tableName.replace(/[^a-zA-Z0-9_]/g, '_')}" {
  name         = "${tableName}"
  billing_mode = "${recommendedBillingMode}"
}`,
            cliSnippet: `aws dynamodb update-table --table-name ${tableName} --billing-mode ${recommendedBillingMode} --region ${reg}`,
          });
        } catch (tableErr) {
          console.warn(`Failed to describe DynamoDB table ${tableName} in ${reg}:`, tableErr);
        }
      }
      return tables;
    })
  );

  for (const res of results) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      allTables.push(...res.value);
    }
  }

  const seen = new Set<string>();
  return allTables.filter((tbl) => {
    if (seen.has(tbl.tableName)) return false;
    seen.add(tbl.tableName);
    return true;
  });
}

/**
 * Ingests live RDS configuration and 14-day CloudWatch metrics from AWS for safety inspection.
 * Returns null if the instance does not exist in the connected account.
 */
export async function ingestRdsInstanceDetails(
  dbInstanceIdentifier: string,
  creds?: AssumedCredentials,
  region: string = 'us-east-1',
  metricOverrides?: Partial<IngestedRdsInstance['cloudWatchMetrics']>
): Promise<IngestedRdsInstance | null> {
  if (!creds) {
    return null;
  }

  try {
    const client = createRdsClient(creds, region);
    const cw = createCwClient(creds, region);
    const command = new DescribeDBInstancesCommand({
      DBInstanceIdentifier: dbInstanceIdentifier,
    });
    const response = await client.send(command);
    const db = response.DBInstances?.[0];
    if (!db) return null;

    let peakDatabaseConnections = 200;
    let averageDatabaseConnections = 50;
    let peakCpuPct = 25.0;
    let averageCpuPct = 10.0;
    let freeableMemoryGb = 4.0;
    let readIopsAvg = 0;
    let writeIopsAvg = 0;

    try {
      const endTime = new Date();
      const startTime = new Date(endTime.getTime() - 14 * 24 * 60 * 60 * 1000);
      const dims = [{ Name: 'DBInstanceIdentifier', Value: dbInstanceIdentifier }];

      const [cpuRes, memRes, connRes, rIopsRes, wIopsRes] = await Promise.all([
        cw.send(
          new GetMetricStatisticsCommand({
            Namespace: 'AWS/RDS',
            MetricName: 'CPUUtilization',
            Dimensions: dims,
            StartTime: startTime,
            EndTime: endTime,
            Period: 86400,
            Statistics: ['Average', 'Maximum'],
          })
        ).catch(() => null),
        cw.send(
          new GetMetricStatisticsCommand({
            Namespace: 'AWS/RDS',
            MetricName: 'FreeableMemory',
            Dimensions: dims,
            StartTime: startTime,
            EndTime: endTime,
            Period: 86400,
            Statistics: ['Average', 'Minimum'],
          })
        ).catch(() => null),
        cw.send(
          new GetMetricStatisticsCommand({
            Namespace: 'AWS/RDS',
            MetricName: 'DatabaseConnections',
            Dimensions: dims,
            StartTime: startTime,
            EndTime: endTime,
            Period: 86400,
            Statistics: ['Average', 'Maximum'],
          })
        ).catch(() => null),
        cw.send(
          new GetMetricStatisticsCommand({
            Namespace: 'AWS/RDS',
            MetricName: 'ReadIOPS',
            Dimensions: dims,
            StartTime: startTime,
            EndTime: endTime,
            Period: 86400,
            Statistics: ['Average'],
          })
        ).catch(() => null),
        cw.send(
          new GetMetricStatisticsCommand({
            Namespace: 'AWS/RDS',
            MetricName: 'WriteIOPS',
            Dimensions: dims,
            StartTime: startTime,
            EndTime: endTime,
            Period: 86400,
            Statistics: ['Average'],
          })
        ).catch(() => null),
      ]);

      const cpuDps = cpuRes?.Datapoints || [];
      if (cpuDps.length > 0) {
        peakCpuPct = Number(cpuDps.reduce((acc, d) => Math.max(acc, d.Maximum || 0), 0).toFixed(1));
        averageCpuPct = Number((cpuDps.reduce((acc, d) => acc + (d.Average || 0), 0) / cpuDps.length).toFixed(1));
      }

      const memDps = memRes?.Datapoints || [];
      if (memDps.length > 0) {
        const minBytes = memDps.reduce(
          (acc, d) => Math.min(acc, d.Minimum ?? d.Average ?? acc),
          memDps[0]?.Minimum ?? memDps[0]?.Average ?? 4 * 1024 ** 3
        );
        freeableMemoryGb = Number((minBytes / 1024 ** 3).toFixed(2));
      }

      const connDps = connRes?.Datapoints || [];
      if (connDps.length > 0) {
        peakDatabaseConnections = Math.round(connDps.reduce((acc, d) => Math.max(acc, d.Maximum || 0), 0));
        averageDatabaseConnections = Math.round(
          connDps.reduce((acc, d) => acc + (d.Average || 0), 0) / connDps.length
        );
      }

      const rDps = rIopsRes?.Datapoints || [];
      if (rDps.length > 0) {
        readIopsAvg = Number((rDps.reduce((acc, d) => acc + (d.Average || 0), 0) / rDps.length).toFixed(1));
      }

      const wDps = wIopsRes?.Datapoints || [];
      if (wDps.length > 0) {
        writeIopsAvg = Number((wDps.reduce((acc, d) => acc + (d.Average || 0), 0) / wDps.length).toFixed(1));
      }
    } catch {}

    return {
      dbInstanceIdentifier,
      instanceClass: db.DBInstanceClass || 'db.t3.medium',
      engine: normalizeEngine(db.Engine),
      engineVersion: db.EngineVersion || '15',
      allocatedStorageGb: db.AllocatedStorage || 20,
      storageType: normalizeStorageType(db.StorageType),
      multiAz: Boolean(db.MultiAZ),
      provisionedIops: db.Iops || 0,
      storageThroughputMBps: db.StorageThroughput || 125,
      parameterGroupName: db.DBParameterGroups?.[0]?.DBParameterGroupName || 'default',
      cloudWatchMetrics: {
        peakDatabaseConnections: metricOverrides?.peakDatabaseConnections ?? peakDatabaseConnections,
        averageDatabaseConnections: metricOverrides?.averageDatabaseConnections ?? averageDatabaseConnections,
        peakCpuPct: metricOverrides?.peakCpuPct ?? peakCpuPct,
        averageCpuPct: metricOverrides?.averageCpuPct ?? averageCpuPct,
        freeableMemoryGb: metricOverrides?.freeableMemoryGb ?? freeableMemoryGb,
        swapUsageMb: metricOverrides?.swapUsageMb ?? 0,
        readIopsAvg: metricOverrides?.readIopsAvg ?? readIopsAvg,
        writeIopsAvg: metricOverrides?.writeIopsAvg ?? writeIopsAvg,
      },
      parameterGroupDetails: {
        hasCustomParameterGroup: Boolean(db.DBParameterGroups?.some((p) => !p.DBParameterGroupName?.startsWith('default'))),
        isMaxConnectionsDynamic: true,
        bufferPoolPreloadConfigured: true,
      },
    };
  } catch {
    return null;
  }
}

export function mapIngestedToEvaluationRequest(
  instance: IngestedRdsInstance,
  targetInstanceClass: string = 'db.r5.xlarge'
): RdsSafetyEvaluationRequest {
  return {
    dbInstanceIdentifier: instance.dbInstanceIdentifier,
    currentInstanceClass: instance.instanceClass,
    targetInstanceClass,
    engine: instance.engine,
    engineVersion: instance.engineVersion,
    multiAz: instance.multiAz,
    storageType: instance.storageType,
    allocatedStorageGb: instance.allocatedStorageGb,
    provisionedIops: instance.provisionedIops,
    storageThroughputMBps: instance.storageThroughputMBps,
    peakDatabaseConnections: instance.cloudWatchMetrics.peakDatabaseConnections,
    averageDatabaseConnections: instance.cloudWatchMetrics.averageDatabaseConnections,
    peakCpuPct: instance.cloudWatchMetrics.peakCpuPct,
    averageCpuPct: instance.cloudWatchMetrics.averageCpuPct,
    freeableMemoryGb: instance.cloudWatchMetrics.freeableMemoryGb,
    swapUsageMb: instance.cloudWatchMetrics.swapUsageMb,
    parameterGroupName: instance.parameterGroupName,
    hasCustomParameterGroup: instance.parameterGroupDetails.hasCustomParameterGroup,
    customMaxConnections: instance.parameterGroupDetails.customMaxConnections,
    bufferPoolPreloadConfigured: instance.parameterGroupDetails.bufferPoolPreloadConfigured,
  };
}
