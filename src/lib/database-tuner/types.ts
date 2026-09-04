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
  engine: RdsEngineType;
  environment: EnvironmentType;
  region: string;
  instanceClass: string;
  allocatedStorageGb: number;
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
  config: DatabaseTunerConfig;
  rdsInstances: RdsInstanceInsight[];
  dynamoTables: DynamoDbTableInsight[];
}
