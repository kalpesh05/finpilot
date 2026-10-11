import { RDSClient, DescribeDBInstancesCommand, DescribeDBClustersCommand } from '@aws-sdk/client-rds';
import { DynamoDBClient, ListTablesCommand, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import {
  RdsInstanceInsight,
  DynamoDbTableInsight,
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

function estimateInstanceMonthlySpend(instanceClass: string, multiAz: boolean, storageGb: number, storageType: string, iops: number): number {
  let hourlyRate = 0.15;
  const ic = instanceClass.toLowerCase();
  if (ic.includes('micro')) hourlyRate = 0.017;
  else if (ic.includes('small')) hourlyRate = 0.034;
  else if (ic.includes('medium')) hourlyRate = 0.068;
  else if (ic.includes('xlarge') && !ic.includes('2xlarge') && !ic.includes('4xlarge')) hourlyRate = 0.384;
  else if (ic.includes('2xlarge')) hourlyRate = 0.768;
  else if (ic.includes('4xlarge')) hourlyRate = 1.536;
  else if (ic.includes('large')) hourlyRate = 0.192;

  const instanceMonthly = hourlyRate * 730 * (multiAz ? 2 : 1);
  const storageMonthly = storageType === 'io1' ? storageGb * 0.125 + iops * 0.065 : storageGb * 0.115;
  return Number((instanceMonthly + storageMonthly).toFixed(2));
}

function calculateRdsRecommendations(
  inst: {
    dbInstanceIdentifier: string;
    engine: RdsEngineType;
    instanceClass: string;
    storageType: RdsStorageType;
    allocatedStorageGb: number;
    provisionedIops: number;
    multiAz: boolean;
    environment: EnvironmentType;
    currentMonthlySpendUsd: number;
  }
) {
  let recommendedInstanceClass = inst.instanceClass;
  let recommendedStorageType: RdsStorageType = inst.storageType;
  let recommendedMultiAz = inst.multiAz;
  let recommendedIops = inst.provisionedIops;
  const actions: string[] = [];
  const reasons: string[] = [];
  let savings = 0;

    // 1. Graviton check
    const isX86 = /db\.(t3|m5|r5|c5|m6i|r6i)\./i.test(inst.instanceClass);
    if (isX86) {
      if (inst.instanceClass.startsWith('db.t3.')) {
        recommendedInstanceClass = inst.instanceClass.replace('db.t3.', 'db.t4g.');
        actions.push(`Modernize to Graviton2 (${recommendedInstanceClass})`);
        reasons.push(`Upgrade x86 db.t3 to AWS Graviton2 db.t4g for ~20% lower cost and better burst performance.`);
      } else if (inst.instanceClass.startsWith('db.m5.')) {
        recommendedInstanceClass = inst.instanceClass.replace('db.m5.', 'db.m7g.');
        actions.push(`Modernize to Graviton3 (${recommendedInstanceClass})`);
        reasons.push(`Upgrade x86 db.m5 to AWS Graviton3 db.m7g for ~20% lower cost and higher performance.`);
      } else if (inst.instanceClass.startsWith('db.r5.')) {
        recommendedInstanceClass = inst.instanceClass.replace('db.r5.', 'db.r7g.');
        const r8gClass = inst.instanceClass.replace('db.r5.', 'db.r8g.');
        actions.push(`Modernize to Graviton3 (${recommendedInstanceClass}) / Graviton4 (${r8gClass})`);
        reasons.push(`Upgrade x86 db.r5 to AWS Graviton3 (${recommendedInstanceClass}) or Graviton4 (${r8gClass}) for 18-20% lower cost and up to 30% higher MySQL query throughput with zero code changes.`);
      } else if (inst.instanceClass.startsWith('db.c5.')) {
        recommendedInstanceClass = inst.instanceClass.replace('db.c5.', 'db.c7g.');
        actions.push(`Modernize to Graviton3 (${recommendedInstanceClass})`);
        reasons.push(`Upgrade x86 to AWS Graviton3 for ~20% lower cost and higher compute performance.`);
      } else if (inst.instanceClass.startsWith('db.m6i.')) {
        recommendedInstanceClass = inst.instanceClass.replace('db.m6i.', 'db.m7g.');
        actions.push(`Modernize to Graviton3 (${recommendedInstanceClass})`);
      } else if (inst.instanceClass.startsWith('db.r6i.')) {
        recommendedInstanceClass = inst.instanceClass.replace('db.r6i.', 'db.r7g.');
        actions.push(`Modernize to Graviton3 (${recommendedInstanceClass})`);
      }

      const gravitonSave = inst.currentMonthlySpendUsd * 0.18;
      savings += gravitonSave;
    }

  // 2. Storage check
  if (inst.storageType === 'io1' || inst.storageType === 'io2') {
    recommendedStorageType = 'gp3';
    recommendedIops = Math.min(inst.provisionedIops, 3000);
    const storageSave = Math.max(50, inst.provisionedIops * 0.06);
    savings += storageSave;
    actions.push('Migrate io1 -> gp3');
    reasons.push('gp3 includes 3,000 IOPS baseline and eliminates expensive provisioned IOPS rates.');
  } else if (inst.storageType === 'gp2') {
    recommendedStorageType = 'gp3';
    const storageSave = inst.allocatedStorageGb * 0.023;
    savings += storageSave;
    actions.push('Upgrade gp2 -> gp3');
    reasons.push('gp3 provides 20% lower storage cost with dedicated IOPS and throughput.');
  }

  // 3. Multi-AZ check
  if (inst.multiAz && inst.environment !== 'production') {
    recommendedMultiAz = false;
    const multiAzSave = inst.currentMonthlySpendUsd * 0.45;
    savings += multiAzSave;
    actions.push('Disable Multi-AZ on non-production instance');
    reasons.push('Disabling Multi-AZ standby in non-production environments cuts redundancy cost by ~50%.');
  }

  if (actions.length === 0) {
    actions.push('Optimal Architecture');
    reasons.push('Instance is running cost-effective modern architecture.');
  }

  const optimizedSpend = Number(Math.max(0, inst.currentMonthlySpendUsd - savings).toFixed(2));
  const finalSavings = Number((inst.currentMonthlySpendUsd - optimizedSpend).toFixed(2));

  const tfSnippet = `# Terraform AWS Provider - RDS Modernization
resource "aws_db_instance" "${inst.dbInstanceIdentifier.replace(/[^a-zA-Z0-9_]/g, '_')}" {
  identifier        = "${inst.dbInstanceIdentifier}"
  instance_class    = "${recommendedInstanceClass}"
  storage_type      = "${recommendedStorageType}"
  multi_az          = ${recommendedMultiAz}
  apply_immediately = false # Safe execution during maintenance window
}`;

  const cliSnippet = `aws rds modify-db-instance \\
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
      const command = new DescribeDBInstancesCommand({});
      const response = await client.send(command);

      if (response.DBInstances && response.DBInstances.length > 0) {
        return response.DBInstances
          .filter((db) => {
            const st = (db.DBInstanceStatus || '').toLowerCase();
            return st !== 'deleting' && st !== 'deleted' && st !== 'stopped';
          })
          .map((db, idx) => {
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

            const rec = calculateRdsRecommendations({
              dbInstanceIdentifier: identifier,
              engine,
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
              storageType,
              provisionedIops,
              multiAz,
              cpuUtilizationP95: 0,
              currentMonthlySpendUsd,
              ...rec,
            } as RdsInstanceInsight;
          });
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
      const command = new DescribeDBClustersCommand({});
      const response = await client.send(command);

      if (response.DBClusters && response.DBClusters.length > 0) {
        return response.DBClusters.map((c) => ({
          clusterIdentifier: c.DBClusterIdentifier || '',
          engine: c.Engine || 'aurora-mysql',
          engineVersion: c.EngineVersion || '',
          status: c.Status || 'available',
          endpoint: c.Endpoint || '',
          readerEndpoint: c.ReaderEndpoint,
          members: (c.DBClusterMembers || []).map((m) => m.DBInstanceIdentifier || ''),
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
      const listCmd = new ListTablesCommand({ Limit: 25 });
      const listRes = await client.send(listCmd);

      if (!listRes.TableNames || listRes.TableNames.length === 0) {
        return [];
      }

      const tables: DynamoDbTableInsight[] = [];
      for (const tableName of listRes.TableNames) {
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

          let currentMonthlyCost = 5.0;
          if (billingMode === 'PROVISIONED') {
            currentMonthlyCost = (provisionedRcu * 0.09) + (provisionedWcu * 0.47) + (storageGb * 0.25);
          } else {
            currentMonthlyCost = Math.max(2.0, storageGb * 0.25);
          }
          currentMonthlyCost = Number(currentMonthlyCost.toFixed(2));

          let monthlySavingsUsd = 0;
          let recommendedBillingMode = billingMode;
          let recommendedTableClass = tableClass;
          let action = 'Optimal Configuration';
          let reason = 'Table capacity matches workload.';

          if (billingMode === 'PROVISIONED' && provisionedWcu > 5) {
            recommendedBillingMode = 'PAY_PER_REQUEST';
            monthlySavingsUsd = Number((currentMonthlyCost * 0.5).toFixed(2));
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
            globalSecondaryIndexes: [],
            unusedGsiCount: 0,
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
 * Ingests live RDS configuration from AWS for safety inspection.
 * Returns null if the instance does not exist in the connected account.
 */
export async function ingestRdsInstanceDetails(
  dbInstanceIdentifier: string,
  creds?: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<IngestedRdsInstance | null> {
  if (!creds) {
    return null;
  }

  try {
    const client = createRdsClient(creds, region);
    const command = new DescribeDBInstancesCommand({
      DBInstanceIdentifier: dbInstanceIdentifier,
    });
    const response = await client.send(command);
    const db = response.DBInstances?.[0];
    if (!db) return null;

    return {
      dbInstanceIdentifier,
      instanceClass: db.DBInstanceClass || 'db.t3.medium',
      engine: normalizeEngine(db.Engine),
      engineVersion: db.EngineVersion || '15',
      allocatedStorageGb: db.AllocatedStorage || 20,
      storageType: normalizeStorageType(db.StorageType),
      multiAz: Boolean(db.MultiAZ),
      provisionedIops: db.Iops || 0,
      storageThroughputMBps: 125,
      parameterGroupName: db.DBParameterGroups?.[0]?.DBParameterGroupName || 'default',
      cloudWatchMetrics: {
        peakDatabaseConnections: 200,
        averageDatabaseConnections: 50,
        peakCpuPct: 25.0,
        averageCpuPct: 10.0,
        freeableMemoryGb: 4.0,
        swapUsageMb: 0,
      },
      parameterGroupDetails: {
        hasCustomParameterGroup: Boolean(db.DBParameterGroups?.some(p => !p.DBParameterGroupName?.startsWith('default'))),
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
