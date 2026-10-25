export type RdsEngineType =
  | 'aurora-postgresql'
  | 'aurora-mysql'
  | 'postgres'
  | 'mysql'
  | 'mariadb';

export type RdsStorageType = 'gp3' | 'gp2' | 'io1' | 'io2';

export type EnvironmentType = 'production' | 'staging' | 'development';

export type DynamoDbBillingMode = 'PROVISIONED' | 'PAY_PER_REQUEST';

export type DynamoDbTableClass = 'STANDARD' | 'STANDARD_INFREQUENT_ACCESS';

export interface RdsInstanceInsight {
  id: string;
  dbInstanceIdentifier: string;
  dbClusterIdentifier?: string;
  engine: RdsEngineType;
  environment: EnvironmentType;
  region: string;
  instanceClass: string;
  allocatedStorageGb: number;
  usedStorageGb?: number;              // Actual DB data and index size on disk (from CloudWatch FreeStorageSpace)
  freeStorageGb?: number;              // Free disk space currently unwritten
  storageUtilizationPct?: number;      // (usedStorageGb / allocatedStorageGb) * 100
  isOverallocatedStorage?: boolean;    // Flagged when utilization is < 30% on large volumes
  reclaimableStorageGb?: number;       // Storage that can safely be trimmed while keeping 30% growth headroom
  safeTargetStorageGb?: number;        // Recommended target provisioned storage
  storageReclaimSavingsUsd?: number;   // Monthly savings achievable by downsizing storage
  storageType: RdsStorageType;
  provisionedIops: number;
  multiAz: boolean;
  cpuUtilizationP95: number;
  currentMonthlySpendUsd: number;
  optimizedMonthlySpendUsd: number;
  monthlySavingsUsd: number;
  recommendedInstanceClass: string;
  recommendedStorageType: RdsStorageType;
  recommendedProvisionedIops: number;
  recommendedMultiAz: boolean;
  primaryOptimizationAction: string;
  remediationReason: string;
  terraformSnippet: string;
  cliSnippet: string;
}

export interface DynamoDbGsiInsight {
  indexName: string;
  readCount30d: number;
  writeCount30d: number;
  provisionedWcu: number;
  provisionedRcu: number;
  monthlyWastedCostUsd: number;
  isUnused: boolean;
}

export interface DynamoDbTableInsight {
  tableName: string;
  environment: EnvironmentType;
  region: string;
  billingMode: DynamoDbBillingMode;
  tableClass: DynamoDbTableClass;
  storageGb: number;
  provisionedRcu: number;
  provisionedWcu: number;
  avgRcuUtilizationPct: number;
  avgWcuUtilizationPct: number;
  globalSecondaryIndexes: DynamoDbGsiInsight[];
  unusedGsiCount: number;
  currentMonthlyCostUsd: number;
  optimizedMonthlyCostUsd: number;
  monthlySavingsUsd: number;
  recommendedBillingMode: DynamoDbBillingMode;
  recommendedTableClass: DynamoDbTableClass;
  primaryOptimizationAction: string;
  remediationReason: string;
  terraformSnippet: string;
  cliSnippet: string;
}

export interface DatabaseTunerConfig {
  convertIoToGp3: boolean;
  disableDevMultiAz: boolean;
  gravitonAdoptionPct: number; // 0 - 100
  optimizeDynamoMode: boolean;
  pruneUnusedGsi: boolean;
}

export interface DatabaseTunerSummary {
  totalDatabasesCount: number;
  rdsInstancesCount: number;
  dynamoTablesCount: number;
  currentMonthlySpendUsd: number;
  optimizedMonthlySpendUsd: number;
  netMonthlySavingsUsd: number;
  savingsPercentage: number;
  annualizedSavingsUsd: number;
  rdsMonthlySpendUsd: number;
  rdsOptimizedSpendUsd: number;
  rdsSavingsUsd: number;
  dynamoMonthlySpendUsd: number;
  dynamoOptimizedSpendUsd: number;
  dynamoSavingsUsd: number;
  iopsWasteSavingsUsd: number;
  devMultiAzWasteSavingsUsd: number;
  gravitonUpgradeSavingsUsd: number;
  dynamoOnDemandSavingsUsd: number;
  dynamoGsiWasteSavingsUsd: number;
  totalAllocatedStorageGb?: number;
  totalUsedStorageGb?: number;
  totalReclaimableStorageGb?: number;
  overallocatedInstancesCount?: number;
  potentialStorageReclaimMonthlySavingsUsd?: number;
  config: DatabaseTunerConfig;
  rdsInstances: RdsInstanceInsight[];
  dynamoTables: DynamoDbTableInsight[];
  awsAccountId?: string;
  awsAccountName?: string;
}

export interface RdsStorageReclaimPlaybook {
  instanceIdentifier: string;
  engine: RdsEngineType;
  allocatedStorageGb: number;
  usedStorageGb: number;
  freeStorageGb: number;
  storageUtilizationPct: number;
  safeTargetStorageGb: number;
  reclaimableStorageGb: number;
  monthlySavingsUsd: number;
  multiAz: boolean;
  whyDirectShrinkFails: string;
  strategies: {
    blueGreen: {
      title: string;
      downtimeEst: string;
      riskLevel: string;
      description: string;
      steps: string[];
      cliCommands: string;
      terraformSnippet: string;
    };
    dumpRestore: {
      title: string;
      downtimeEst: string;
      riskLevel: string;
      description: string;
      steps: string[];
      bashScript: string;
    };
    inDatabaseVacuum: {
      title: string;
      downtimeEst: string;
      riskLevel: string;
      description: string;
      steps: string[];
      sqlQueries: string;
    };
    autoscalingCap: {
      title: string;
      description: string;
      terraformSnippet: string;
      cliCommands: string;
    };
  };
}

export type SafetyRating = 'SAFE' | 'WARNING_ACTION_REQUIRED' | 'CRITICAL_RISK';

export interface ParameterGroupAuditItem {
  parameterName: string;
  currentValue: string | number;
  isDynamicFormula: boolean;
  status: 'OPTIMAL' | 'REQUIRES_MODIFICATION' | 'POTENTIAL_HAZARD';
  recommendation: string;
  recommendedValue?: string | number;
}

export interface RebootRiskAnalysis {
  rebootSafetyScore: number; // 0 - 100
  bufferPoolPreloadEnabled: boolean;
  bufferPoolEngineSetting: string;
  estimatedCacheWarmupMinutes: number;
  storageIopsSufficient: boolean;
  storageThroughputMBps: number;
  oomRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  perConnectionMemoryOverheadMB: number;
  rebootImpactSummary: string;
  mitigationSteps: string[];
}

export interface ConnectionCeilingAnalysis {
  currentInstanceMaxConnections: number;
  targetInstanceMaxConnections: number;
  peakHistoricalConnections: number;
  averageConnections: number;
  connectionSafetyMarginPct: number;
  isExceedingSafetyThreshold: boolean;
  requiresRdsProxy: boolean;
  recommendation: string;
}

export interface ZeroDowntimePlan {
  strategy: 'BLUE_GREEN' | 'MULTI_AZ_ROLLING' | 'REPLICA_PROMOTION';
  estimatedDowntimeSeconds: number;
  riskLevel: 'LOW' | 'MEDIUM';
  stepByStepRunbook: string[];
  switchoverCli: string;
  rollbackCli: string;
  terraformSnippet: string;
}

export interface RdsSafetyEvaluationRequest {
  dbInstanceIdentifier?: string;
  currentInstanceClass: string;
  targetInstanceClass: string;
  engine: RdsEngineType;
  engineVersion?: string;
  multiAz: boolean;
  storageType: RdsStorageType;
  allocatedStorageGb: number;
  provisionedIops?: number;
  storageThroughputMBps?: number;
  peakDatabaseConnections: number;
  averageDatabaseConnections?: number;
  averageCpuPct?: number;
  peakCpuPct?: number;
  freeableMemoryGb?: number;
  swapUsageMb?: number;
  parameterGroupName?: string;
  hasCustomParameterGroup?: boolean;
  customMaxConnections?: number;
  bufferPoolPreloadConfigured?: boolean;
}

export interface RdsSafetyEvaluationResult {
  request: RdsSafetyEvaluationRequest;
  overallVerdict: SafetyRating;
  verdictSummary: string;
  currentMonthlySpendUsd: number;
  targetMonthlySpendUsd: number;
  monthlySavingsUsd: number;
  savingsPct: number;
  currentSpecs: {
    vCpu: number;
    memoryGib: number;
  };
  targetSpecs: {
    vCpu: number;
    memoryGib: number;
  };
  connectionAudit: ConnectionCeilingAnalysis;
  rebootAudit: RebootRiskAnalysis;
  parameterGroupAudit: ParameterGroupAuditItem[];
  preFlightChecklist: {
    check: string;
    passed: boolean;
    severity: 'critical' | 'warning' | 'info';
    details: string;
  }[];
  zeroDowntimePlan: ZeroDowntimePlan;
}
