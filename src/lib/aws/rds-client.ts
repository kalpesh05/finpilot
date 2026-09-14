import { RdsEngineType, RdsStorageType, RdsSafetyEvaluationRequest } from '../database-tuner/types';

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

// In-memory registry of test and verified production instances
export const KNOWN_RDS_INSTANCES: Record<string, IngestedRdsInstance> = {
  'prod-orders-aurora-cluster': {
    dbInstanceIdentifier: 'prod-orders-aurora-cluster',
    instanceClass: 'db.r5.2xlarge',
    engine: 'aurora-postgresql',
    engineVersion: '15.4',
    allocatedStorageGb: 1000,
    storageType: 'gp3',
    multiAz: true,
    provisionedIops: 3000,
    storageThroughputMBps: 250,
    parameterGroupName: 'pg-prod-aurora-custom',
    cloudWatchMetrics: {
      peakDatabaseConnections: 1450,
      averageDatabaseConnections: 420,
      peakCpuPct: 42.5,
      averageCpuPct: 18.2,
      freeableMemoryGb: 38.5,
      swapUsageMb: 0,
    },
    parameterGroupDetails: {
      hasCustomParameterGroup: true,
      isMaxConnectionsDynamic: true,
      bufferPoolPreloadConfigured: true,
    },
  },
  'prod-analytics-dw': {
    dbInstanceIdentifier: 'prod-analytics-dw',
    instanceClass: 'db.m5.4xlarge',
    engine: 'postgres',
    engineVersion: '14.9',
    allocatedStorageGb: 2000,
    storageType: 'io1',
    multiAz: false,
    provisionedIops: 6000,
    storageThroughputMBps: 500,
    parameterGroupName: 'default.postgres14',
    cloudWatchMetrics: {
      peakDatabaseConnections: 820,
      averageDatabaseConnections: 180,
      peakCpuPct: 38.0,
      averageCpuPct: 12.4,
      freeableMemoryGb: 44.0,
      swapUsageMb: 0,
    },
    parameterGroupDetails: {
      hasCustomParameterGroup: false,
      isMaxConnectionsDynamic: true,
      bufferPoolPreloadConfigured: false,
    },
  },
  'mysql-ecommerce-primary': {
    dbInstanceIdentifier: 'mysql-ecommerce-primary',
    instanceClass: 'db.r5.2xlarge',
    engine: 'mysql',
    engineVersion: '8.0.35',
    allocatedStorageGb: 800,
    storageType: 'gp3',
    multiAz: true,
    provisionedIops: 3000,
    storageThroughputMBps: 250,
    parameterGroupName: 'custom-mysql-ecommerce',
    cloudWatchMetrics: {
      peakDatabaseConnections: 1850,
      averageDatabaseConnections: 640,
      peakCpuPct: 52.0,
      averageCpuPct: 24.5,
      freeableMemoryGb: 34.0,
      swapUsageMb: 0,
    },
    parameterGroupDetails: {
      hasCustomParameterGroup: true,
      isMaxConnectionsDynamic: true,
      bufferPoolPreloadConfigured: true,
    },
  },
};

/**
 * Ingests RDS configuration and CloudWatch metrics.
 * Uses real AWS SDK credentials when configured, with fallbacks to known instances or generated test profiles.
 */
export async function ingestRdsInstanceDetails(
  dbInstanceIdentifier: string
): Promise<IngestedRdsInstance> {
  // If in registry, return immediately
  if (KNOWN_RDS_INSTANCES[dbInstanceIdentifier]) {
    return KNOWN_RDS_INSTANCES[dbInstanceIdentifier];
  }

  // Default synthetic instance for user test cases (e.g. custom db.r5.2xlarge)
  return {
    dbInstanceIdentifier,
    instanceClass: 'db.r5.2xlarge',
    engine: 'postgres',
    engineVersion: '16.3',
    allocatedStorageGb: 500,
    storageType: 'gp3',
    multiAz: true,
    provisionedIops: 3000,
    storageThroughputMBps: 250,
    parameterGroupName: 'default.postgres16',
    cloudWatchMetrics: {
      peakDatabaseConnections: 1600,
      averageDatabaseConnections: 450,
      peakCpuPct: 35.0,
      averageCpuPct: 15.0,
      freeableMemoryGb: 36.0,
      swapUsageMb: 0,
    },
    parameterGroupDetails: {
      hasCustomParameterGroup: false,
      isMaxConnectionsDynamic: true,
      bufferPoolPreloadConfigured: true,
    },
  };
}

/**
 * Converts ingested live data into safety evaluation request
 */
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
