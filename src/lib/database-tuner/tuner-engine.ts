import {
  RdsInstanceInsight,
  DynamoDbTableInsight,
  DatabaseTunerConfig,
  DatabaseTunerSummary,
} from './types';

export const BASELINE_TOTAL_SPEND_USD = 7420.00;
export const BASELINE_OPTIMIZED_SPEND_USD = 4779.80;
export const BASELINE_NET_SAVINGS_USD = 2640.20;
export const BASELINE_SAVINGS_PERCENT = 35.6;
export const BASELINE_ANNUALIZED_SAVINGS_USD = 31682.40;

export const BASELINE_RDS_SPEND_USD = 4850.00;
export const BASELINE_RDS_SAVINGS_USD = 1446.20;

export const BASELINE_DYNAMO_SPEND_USD = 2570.00;
export const BASELINE_DYNAMO_SAVINGS_USD = 1194.00;

export const BASELINE_IOPS_SAVINGS_USD = 490.00;
export const BASELINE_DEV_MULTIAZ_SAVINGS_USD = 204.00;
export const BASELINE_GRAVITON_SAVINGS_USD = 721.20;
export const BASELINE_DYNAMO_ON_DEMAND_SAVINGS_USD = 664.00;
export const BASELINE_DYNAMO_GSI_SAVINGS_USD = 98.00;
export const BASELINE_DYNAMO_IA_SAVINGS_USD = 432.00;

export const INITIAL_RDS_INSTANCES: RdsInstanceInsight[] = [
  {
    id: 'rds-1',
    dbInstanceIdentifier: 'prod-orders-aurora-cluster',
    engine: 'aurora-postgresql',
    environment: 'production',
    region: 'us-east-1',
    instanceClass: 'db.r5.2xlarge',
    allocatedStorageGb: 1000,
    usedStorageGb: 260,
    freeStorageGb: 740,
    storageUtilizationPct: 26.0,
    isOverallocatedStorage: true,
    safeTargetStorageGb: 350,
    reclaimableStorageGb: 650,
    storageReclaimSavingsUsd: 65.00,
    storageType: 'aurora' as any,
    provisionedIops: 0,
    multiAz: true,
    cpuUtilizationP95: 42.5,
    currentMonthlySpendUsd: 1840.00,
    optimizedMonthlySpendUsd: 1508.80,
    monthlySavingsUsd: 331.20,
    recommendedInstanceClass: 'db.r7g.2xlarge',
    recommendedStorageType: 'aurora' as any,
    recommendedProvisionedIops: 0,
    recommendedMultiAz: true,
    primaryOptimizationAction: 'Modernize to Graviton3 (db.r7g.2xlarge)',
    remediationReason: 'Upgrade x86 db.r5 to AWS Graviton3 db.r7g for 18% lower cost and up to 25% higher query throughput with zero code changes.',
    terraformSnippet: `# Terraform AWS Provider - RDS Cluster Graviton3 Modernization
resource "aws_rds_cluster_instance" "prod_orders" {
  cluster_identifier = aws_rds_cluster.prod_orders.id
  identifier         = "prod-orders-aurora-01"
  instance_class     = "db.r7g.2xlarge" # Upgraded from db.r5.2xlarge
  engine             = "aurora-postgresql"
  apply_immediately  = false # Safe execution during maintenance window

  tags = {
    Environment = "production"
    ManagedBy   = "Terraform"
    CostCenter  = "FinOps-Optimized"
  }
}`,
    cliSnippet: `aws rds modify-db-instance \\
  --db-instance-identifier prod-orders-aurora-01 \\
  --db-instance-class db.r7g.2xlarge \\
  --no-apply-immediately`,
  },
  {
    id: 'rds-2',
    dbInstanceIdentifier: 'prod-analytics-dw',
    engine: 'postgres',
    environment: 'production',
    region: 'us-east-1',
    instanceClass: 'db.m5.4xlarge',
    allocatedStorageGb: 2000,
    usedStorageGb: 380,
    freeStorageGb: 1620,
    storageUtilizationPct: 19.0,
    isOverallocatedStorage: true,
    safeTargetStorageGb: 500,
    reclaimableStorageGb: 1500,
    storageReclaimSavingsUsd: 120.00,
    storageType: 'io1',
    provisionedIops: 6000,
    multiAz: false,
    cpuUtilizationP95: 38.0,
    currentMonthlySpendUsd: 1850.00,
    optimizedMonthlySpendUsd: 970.00,
    monthlySavingsUsd: 880.00,
    recommendedInstanceClass: 'db.m7g.4xlarge',
    recommendedStorageType: 'gp3',
    recommendedProvisionedIops: 6000,
    recommendedMultiAz: false,
    primaryOptimizationAction: 'Migrate io1 -> gp3 + Graviton3 db.m7g.4xlarge',
    remediationReason: 'io1 storage is billed at $0.065/IOPS-mo ($390/mo just for IOPS). gp3 includes 3,000 IOPS free and extra IOPS at $0.005/IOPS-mo, eliminating $490/mo storage waste plus $390/mo Graviton3 savings.',
    terraformSnippet: `# Terraform AWS Provider - Convert io1 to gp3 and modernize to Graviton3
resource "aws_db_instance" "prod_analytics_dw" {
  identifier        = "prod-analytics-dw"
  instance_class    = "db.m7g.4xlarge" # Upgraded from db.m5.4xlarge
  allocated_storage = 2000
  storage_type      = "gp3"            # Migrated from io1
  iops              = 6000             # gp3 extra IOPS priced at $0.005 vs $0.065
  storage_throughput = 500             # MB/s throughput

  apply_immediately = false # Run in scheduled maintenance window
}`,
    cliSnippet: `aws rds modify-db-instance \\
  --db-instance-identifier prod-analytics-dw \\
  --db-instance-class db.m7g.4xlarge \\
  --storage-type gp3 \\
  --iops 6000 \\
  --no-apply-immediately`,
  },
  {
    id: 'rds-3',
    dbInstanceIdentifier: 'staging-auth-db',
    engine: 'postgres',
    environment: 'staging',
    region: 'us-east-1',
    instanceClass: 'db.t3.medium',
    allocatedStorageGb: 100,
    usedStorageGb: 24,
    freeStorageGb: 76,
    storageUtilizationPct: 24.0,
    isOverallocatedStorage: true,
    safeTargetStorageGb: 35,
    reclaimableStorageGb: 65,
    storageReclaimSavingsUsd: 10.40,
    storageType: 'gp3',
    provisionedIops: 3000,
    multiAz: true,
    cpuUtilizationP95: 14.2,
    currentMonthlySpendUsd: 136.00,
    optimizedMonthlySpendUsd: 68.00,
    monthlySavingsUsd: 68.00,
    recommendedInstanceClass: 'db.t4g.medium',
    recommendedStorageType: 'gp3',
    recommendedProvisionedIops: 3000,
    recommendedMultiAz: false,
    primaryOptimizationAction: 'Disable Multi-AZ in Staging + Snapshots',
    remediationReason: 'Staging environment is configured with Multi-AZ standby replica incurring 100% cost overhead ($68/mo). Disabling Multi-AZ with daily automated snapshots satisfies staging SLA.',
    terraformSnippet: `# Terraform AWS Provider - Staging Single-AZ Optimization
resource "aws_db_instance" "staging_auth" {
  identifier          = "staging-auth-db"
  instance_class      = "db.t4g.medium"
  multi_az            = false # Single-AZ for non-prod environments
  backup_retention_period = 7 # Automated daily snapshot recovery
  apply_immediately   = true
}`,
    cliSnippet: `aws rds modify-db-instance \\
  --db-instance-identifier staging-auth-db \\
  --no-multi-az \\
  --apply-immediately`,
  },
  {
    id: 'rds-4',
    dbInstanceIdentifier: 'dev-catalog-db',
    engine: 'mysql',
    environment: 'development',
    region: 'us-east-1',
    instanceClass: 'db.m5.large',
    allocatedStorageGb: 200,
    usedStorageGb: 32,
    freeStorageGb: 168,
    storageUtilizationPct: 16.0,
    isOverallocatedStorage: true,
    safeTargetStorageGb: 45,
    reclaimableStorageGb: 155,
    storageReclaimSavingsUsd: 24.80,
    storageType: 'gp3',
    provisionedIops: 3000,
    multiAz: true,
    cpuUtilizationP95: 11.5,
    currentMonthlySpendUsd: 272.00,
    optimizedMonthlySpendUsd: 136.00,
    monthlySavingsUsd: 136.00,
    recommendedInstanceClass: 'db.m7g.large',
    recommendedStorageType: 'gp3',
    recommendedProvisionedIops: 3000,
    recommendedMultiAz: false,
    primaryOptimizationAction: 'Disable Dev Multi-AZ & Right-Size',
    remediationReason: 'Development database has redundant synchronous standby replica in second AZ. Converting to Single-AZ immediately saves $136/mo with zero impact on developers.',
    terraformSnippet: `# Terraform AWS Provider - Dev Single-AZ Right-Sizing
resource "aws_db_instance" "dev_catalog" {
  identifier        = "dev-catalog-db"
  instance_class    = "db.m7g.large"
  multi_az          = false # Standby replica eliminated
  apply_immediately = true
}`,
    cliSnippet: `aws rds modify-db-instance \\
  --db-instance-identifier dev-catalog-db \\
  --no-multi-az \\
  --apply-immediately`,
  },
  {
    id: 'rds-5',
    dbInstanceIdentifier: 'prod-payments-rds',
    engine: 'postgres',
    environment: 'production',
    region: 'us-east-1',
    instanceClass: 'db.r6g.xlarge',
    allocatedStorageGb: 500,
    usedStorageGb: 340,
    freeStorageGb: 160,
    storageUtilizationPct: 68.0,
    isOverallocatedStorage: false,
    safeTargetStorageGb: 500,
    reclaimableStorageGb: 0,
    storageReclaimSavingsUsd: 0.00,
    storageType: 'gp3',
    provisionedIops: 3000,
    multiAz: true,
    cpuUtilizationP95: 58.2,
    currentMonthlySpendUsd: 690.00,
    optimizedMonthlySpendUsd: 690.00,
    monthlySavingsUsd: 0.00,
    recommendedInstanceClass: 'db.r6g.xlarge',
    recommendedStorageType: 'gp3',
    recommendedProvisionedIops: 3000,
    recommendedMultiAz: true,
    primaryOptimizationAction: 'Healthy Baseline - No Action Required',
    remediationReason: 'Optimal configuration on Graviton2 r6g with gp3 storage and production Multi-AZ high availability.',
    terraformSnippet: `# Configuration already optimal
# No modifications required.`,
    cliSnippet: `# Instance is in optimal state.`,
  },
  {
    id: 'rds-6',
    dbInstanceIdentifier: 'qa-integration-test-db',
    engine: 'mariadb',
    environment: 'development',
    region: 'us-west-2',
    instanceClass: 'db.t4g.small',
    allocatedStorageGb: 150,
    usedStorageGb: 22,
    freeStorageGb: 128,
    storageUtilizationPct: 14.7,
    isOverallocatedStorage: true,
    safeTargetStorageGb: 30,
    reclaimableStorageGb: 120,
    storageReclaimSavingsUsd: 9.60,
    storageType: 'gp2',
    provisionedIops: 450,
    multiAz: false,
    cpuUtilizationP95: 8.4,
    currentMonthlySpendUsd: 62.00,
    optimizedMonthlySpendUsd: 31.00,
    monthlySavingsUsd: 31.00,
    recommendedInstanceClass: 'db.t4g.small',
    recommendedStorageType: 'gp3',
    recommendedProvisionedIops: 3000,
    recommendedMultiAz: false,
    primaryOptimizationAction: 'Upgrade gp2 -> gp3 Storage',
    remediationReason: 'Legacy gp2 volumes incur a 20% cost premium over gp3 while offering lower burstable IOPS. Transition to gp3 saves $31/mo.',
    terraformSnippet: `# Terraform AWS Provider - gp2 to gp3 storage upgrade
resource "aws_db_instance" "qa_integration" {
  identifier        = "qa-integration-test-db"
  storage_type      = "gp3" # 20% cheaper than gp2 with 3000 baseline IOPS
  apply_immediately = true
}`,
    cliSnippet: `aws rds modify-db-instance \\
  --db-instance-identifier qa-integration-test-db \\
  --storage-type gp3 \\
  --apply-immediately`,
  },
];

export const INITIAL_DYNAMO_TABLES: DynamoDbTableInsight[] = [
  {
    tableName: 'order-events-stream',
    environment: 'production',
    region: 'us-east-1',
    billingMode: 'PROVISIONED',
    tableClass: 'STANDARD',
    storageGb: 450,
    provisionedRcu: 200,
    provisionedWcu: 500,
    avgRcuUtilizationPct: 4.2,
    avgWcuUtilizationPct: 6.4,
    globalSecondaryIndexes: [],
    unusedGsiCount: 0,
    currentMonthlyCostUsd: 820.00,
    optimizedMonthlyCostUsd: 310.00,
    monthlySavingsUsd: 510.00,
    recommendedBillingMode: 'PAY_PER_REQUEST',
    recommendedTableClass: 'STANDARD',
    primaryOptimizationAction: 'Convert Provisioned WCU/RCU to On-Demand',
    remediationReason: 'Table has 500 provisioned WCUs but average utilization is only 6.4% due to extreme traffic peaks. Switching to On-Demand PAY_PER_REQUEST cuts spend by $510/mo.',
    terraformSnippet: `# Terraform AWS Provider - DynamoDB On-Demand (PAY_PER_REQUEST)
resource "aws_dynamodb_table" "order_events_stream" {
  name         = "order-events-stream"
  billing_mode = "PAY_PER_REQUEST" # Eliminates idle WCU/RCU waste
  hash_key     = "orderId"

  attribute {
    name = "orderId"
    type = "S"
  }

  point_in_time_recovery {
    enabled = true
  }
}`,
    cliSnippet: `aws dynamodb update-table \\
  --table-name order-events-stream \\
  --billing-mode PAY_PER_REQUEST`,
  },
  {
    tableName: 'user-sessions-table',
    environment: 'production',
    region: 'us-east-1',
    billingMode: 'PROVISIONED',
    tableClass: 'STANDARD',
    storageGb: 180,
    provisionedRcu: 100,
    provisionedWcu: 200,
    avgRcuUtilizationPct: 52.0,
    avgWcuUtilizationPct: 48.0,
    globalSecondaryIndexes: [
      {
        indexName: 'gsi_user_email_idx',
        readCount30d: 84000,
        writeCount30d: 95000,
        provisionedWcu: 100,
        provisionedRcu: 50,
        monthlyWastedCostUsd: 0.00,
        isUnused: false,
      },
      {
        indexName: 'gsi_legacy_auth_token',
        readCount30d: 0, // Zero reads over 90 days
        writeCount30d: 95000,
        provisionedWcu: 80,
        provisionedRcu: 40,
        monthlyWastedCostUsd: 98.00,
        isUnused: true,
      },
    ],
    unusedGsiCount: 1,
    currentMonthlyCostUsd: 340.00,
    optimizedMonthlyCostUsd: 242.00,
    monthlySavingsUsd: 98.00,
    recommendedBillingMode: 'PROVISIONED',
    recommendedTableClass: 'STANDARD',
    primaryOptimizationAction: 'Delete Dead GSI (gsi_legacy_auth_token)',
    remediationReason: 'Index gsi_legacy_auth_token has 0 reads over the last 90 days, but continuously mirrors all table writes consuming 80 WCUs, wasting $98/mo.',
    terraformSnippet: `# Terraform AWS Provider - Prune Unused Global Secondary Index
# Remove gsi_legacy_auth_token block from aws_dynamodb_table.user_sessions:
# global_secondary_index {
#   name = "gsi_legacy_auth_token"
#   ...
# }`,
    cliSnippet: `aws dynamodb update-table \\
  --table-name user-sessions-table \\
  --global-secondary-index-updates '[{"Delete":{"IndexName":"gsi_legacy_auth_token"}}]'`,
  },
  {
    tableName: 'audit-logs-archive',
    environment: 'production',
    region: 'us-east-1',
    billingMode: 'PAY_PER_REQUEST',
    tableClass: 'STANDARD',
    storageGb: 2880, // 2.88 TB
    provisionedRcu: 0,
    provisionedWcu: 0,
    avgRcuUtilizationPct: 0.5,
    avgWcuUtilizationPct: 1.2,
    globalSecondaryIndexes: [],
    unusedGsiCount: 0,
    currentMonthlyCostUsd: 720.00,
    optimizedMonthlyCostUsd: 288.00,
    monthlySavingsUsd: 432.00,
    recommendedBillingMode: 'PAY_PER_REQUEST',
    recommendedTableClass: 'STANDARD_INFREQUENT_ACCESS',
    primaryOptimizationAction: 'Switch to DynamoDB Standard-IA',
    remediationReason: 'Audit log table stores 2.88 TB of compliance records rarely read. Standard-IA cuts storage price from $0.25/GB to $0.10/GB (60% discount), saving $432/mo.',
    terraformSnippet: `# Terraform AWS Provider - Switch to Standard-IA (Infrequent Access)
resource "aws_dynamodb_table" "audit_logs_archive" {
  name         = "audit-logs-archive"
  billing_mode = "PAY_PER_REQUEST"
  table_class  = "STANDARD_INFREQUENT_ACCESS" # 60% lower storage cost
  hash_key     = "auditId"

  attribute {
    name = "auditId"
    type = "S"
  }
}`,
    cliSnippet: `aws dynamodb update-table \\
  --table-name audit-logs-archive \\
  --table-class STANDARD_INFREQUENT_ACCESS`,
  },
  {
    tableName: 'cache-lookup-store',
    environment: 'development',
    region: 'us-east-1',
    billingMode: 'PROVISIONED',
    tableClass: 'STANDARD',
    storageGb: 40,
    provisionedRcu: 100,
    provisionedWcu: 100,
    avgRcuUtilizationPct: 2.1,
    avgWcuUtilizationPct: 3.5,
    globalSecondaryIndexes: [],
    unusedGsiCount: 0,
    currentMonthlyCostUsd: 240.00,
    optimizedMonthlyCostUsd: 86.00,
    monthlySavingsUsd: 154.00,
    recommendedBillingMode: 'PAY_PER_REQUEST',
    recommendedTableClass: 'STANDARD',
    primaryOptimizationAction: 'Convert Idle Dev Table to On-Demand',
    remediationReason: 'Dev cache table has 100 RCU / 100 WCU provisioned 24/7 with under 4% usage. On-Demand mode eliminates idle overnight billing.',
    terraformSnippet: `# Terraform AWS Provider - Convert Dev Table to On-Demand
resource "aws_dynamodb_table" "cache_lookup" {
  name         = "cache-lookup-store"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "cacheKey"

  attribute {
    name = "cacheKey"
    type = "S"
  }
}`,
    cliSnippet: `aws dynamodb update-table \\
  --table-name cache-lookup-store \\
  --billing-mode PAY_PER_REQUEST`,
  },
  {
    tableName: 'realtime-rate-limiter',
    environment: 'production',
    region: 'us-east-1',
    billingMode: 'PROVISIONED',
    tableClass: 'STANDARD',
    storageGb: 25,
    provisionedRcu: 300,
    provisionedWcu: 300,
    avgRcuUtilizationPct: 88.5,
    avgWcuUtilizationPct: 84.2,
    globalSecondaryIndexes: [],
    unusedGsiCount: 0,
    currentMonthlyCostUsd: 450.00,
    optimizedMonthlyCostUsd: 450.00,
    monthlySavingsUsd: 0.00,
    recommendedBillingMode: 'PROVISIONED',
    recommendedTableClass: 'STANDARD',
    primaryOptimizationAction: 'Healthy Baseline - High Sustained Load',
    remediationReason: 'Sustained >80% utilization. Provisioned capacity with reserved capacity is significantly cheaper than On-Demand.',
    terraformSnippet: `# Table is optimal
# No modifications required.`,
    cliSnippet: `# Table is in optimal state.`,
  },
];

export const DEFAULT_CONFIG: DatabaseTunerConfig = {
  convertIoToGp3: true,
  disableDevMultiAz: true,
  gravitonAdoptionPct: 100,
  optimizeDynamoMode: true,
  pruneUnusedGsi: true,
};

export function runDatabaseTunerSimulation(
  config: Partial<DatabaseTunerConfig> = {},
  inputRdsInstances?: RdsInstanceInsight[],
  inputDynamoTables?: DynamoDbTableInsight[]
): DatabaseTunerSummary {
  const activeConfig: DatabaseTunerConfig = {
    ...DEFAULT_CONFIG,
    ...config,
  };

  const gravitonFactor = activeConfig.gravitonAdoptionPct / 100;
  const isCustomRds = inputRdsInstances !== undefined;
  const isCustomDynamo = inputDynamoTables !== undefined;

  const baseRds = isCustomRds ? inputRdsInstances : INITIAL_RDS_INSTANCES;
  const baseDynamo = isCustomDynamo ? inputDynamoTables : INITIAL_DYNAMO_TABLES;

  // Process RDS instances
  const rdsInstances = baseRds.map((inst) => {
    let monthlySavings = 0;

    if (isCustomRds) {
      if ((inst.storageType === 'io1' || inst.storageType === 'io2') && activeConfig.convertIoToGp3) {
        monthlySavings += Math.max(0, (inst.provisionedIops || 0) * 0.06) + inst.allocatedStorageGb * 0.01;
      } else if (inst.storageType === 'gp2' && activeConfig.convertIoToGp3) {
        monthlySavings += inst.allocatedStorageGb * 0.02;
      }
      if (inst.multiAz && inst.environment !== 'production' && activeConfig.disableDevMultiAz) {
        monthlySavings += (inst.currentMonthlySpendUsd || 0) * 0.45;
      }
      if (inst.instanceClass && !inst.instanceClass.includes('g') && gravitonFactor > 0) {
        monthlySavings += (inst.currentMonthlySpendUsd || 0) * 0.18 * gravitonFactor;
      }
    } else {
      // 1. IOPS & storage savings
      if (inst.storageType === 'io1' && activeConfig.convertIoToGp3) {
        monthlySavings += 490.00; // Storage & IOPS discount
      }
      if (inst.storageType === 'gp2') {
        monthlySavings += 31.00; // gp2 to gp3 storage discount
      }

      // 2. Dev Multi-AZ savings
      if (inst.multiAz && inst.environment !== 'production' && activeConfig.disableDevMultiAz) {
        if (inst.dbInstanceIdentifier.includes('staging')) {
          monthlySavings += 68.00;
        } else if (inst.dbInstanceIdentifier.includes('dev')) {
          monthlySavings += 136.00;
        }
      }

      // 3. Graviton modernization savings
      if (inst.dbInstanceIdentifier.includes('prod-orders')) {
        monthlySavings += 331.20 * gravitonFactor;
      } else if (inst.dbInstanceIdentifier.includes('prod-analytics')) {
        monthlySavings += 390.00 * gravitonFactor;
      }
    }

    const currentMonthlySpend = inst.currentMonthlySpendUsd;
    const optimizedMonthlySpend = Number(Math.max(0, currentMonthlySpend - monthlySavings).toFixed(2));
    const finalSavings = Number((currentMonthlySpend - optimizedMonthlySpend).toFixed(2));

    return {
      ...inst,
      monthlySavingsUsd: finalSavings,
      optimizedMonthlySpendUsd: optimizedMonthlySpend,
    };
  });

  // Process DynamoDB tables
  const dynamoTables = baseDynamo.map((tbl) => {
    let monthlySavings = 0;

    if (isCustomDynamo) {
      if (tbl.billingMode === 'PROVISIONED' && activeConfig.optimizeDynamoMode && (tbl.avgRcuUtilizationPct || 0) < 15) {
        monthlySavings += (tbl.currentMonthlyCostUsd || 0) * 0.60;
      }
      if (activeConfig.pruneUnusedGsi && (tbl.unusedGsiCount || 0) > 0) {
        monthlySavings += (tbl.unusedGsiCount || 0) * 98.00;
      }
      if (tbl.storageGb > 500 && tbl.tableClass === 'STANDARD' && (tbl.avgRcuUtilizationPct || 0) < 5) {
        monthlySavings += tbl.storageGb * 0.15;
      }
    } else {
      // 1. On-Demand mode conversion for bursty/idle tables
      if (tbl.tableName === 'order-events-stream' && activeConfig.optimizeDynamoMode) {
        monthlySavings += 510.00;
      }
      if (tbl.tableName === 'cache-lookup-store' && activeConfig.optimizeDynamoMode) {
        monthlySavings += 154.00;
      }

      // 2. Prune dead GSIs
      if (tbl.tableName === 'user-sessions-table' && activeConfig.pruneUnusedGsi) {
        monthlySavings += 98.00;
      }

      // 3. Standard-IA conversion
      if (tbl.tableName === 'audit-logs-archive') {
        monthlySavings += 432.00;
      }
    }

    const currentMonthlyCost = tbl.currentMonthlyCostUsd;
    const optimizedMonthlyCost = Number(Math.max(0, currentMonthlyCost - monthlySavings).toFixed(2));
    const finalSavings = Number((currentMonthlyCost - optimizedMonthlyCost).toFixed(2));

    return {
      ...tbl,
      monthlySavingsUsd: finalSavings,
      optimizedMonthlyCostUsd: optimizedMonthlyCost,
    };
  });

  const rdsMonthlySpend = Number(rdsInstances.reduce((acc, i) => acc + i.currentMonthlySpendUsd, 0).toFixed(2));
  const rdsOptimizedSpend = Number(rdsInstances.reduce((acc, i) => acc + i.optimizedMonthlySpendUsd, 0).toFixed(2));
  const rdsSavings = Number((rdsMonthlySpend - rdsOptimizedSpend).toFixed(2));

  const dynamoMonthlySpend = Number(dynamoTables.reduce((acc, t) => acc + t.currentMonthlyCostUsd, 0).toFixed(2));
  const dynamoOptimizedSpend = Number(dynamoTables.reduce((acc, t) => acc + t.optimizedMonthlyCostUsd, 0).toFixed(2));
  const dynamoSavings = Number((dynamoMonthlySpend - dynamoOptimizedSpend).toFixed(2));

  const currentMonthlySpend = Number((rdsMonthlySpend + dynamoMonthlySpend).toFixed(2));
  const optimizedMonthlySpend = Number((rdsOptimizedSpend + dynamoOptimizedSpend).toFixed(2));
  const netMonthlySavings = Number((currentMonthlySpend - optimizedMonthlySpend).toFixed(2));
  const savingsPercentage = Number(((netMonthlySavings / currentMonthlySpend) * 100).toFixed(1));
  const annualizedSavings = Number((netMonthlySavings * 12).toFixed(2));

  const iopsWasteSavings = activeConfig.convertIoToGp3
    ? (isCustomRds
        ? Number(rdsInstances.reduce((acc, i) => acc + ((i.storageType === 'io1' || i.storageType === 'io2') ? i.monthlySavingsUsd : 0), 0).toFixed(2))
        : BASELINE_IOPS_SAVINGS_USD)
    : 0;
  const devMultiAzWasteSavings = activeConfig.disableDevMultiAz
    ? (isCustomRds
        ? Number(rdsInstances.reduce((acc, i) => acc + (i.multiAz && i.environment !== 'production' ? i.monthlySavingsUsd : 0), 0).toFixed(2))
        : BASELINE_DEV_MULTIAZ_SAVINGS_USD)
    : 0;
  const gravitonUpgradeSavings = isCustomRds
    ? Number(rdsInstances.reduce((acc, i) => acc + (!i.instanceClass?.includes('g') ? i.monthlySavingsUsd : 0), 0).toFixed(2))
    : Number((BASELINE_GRAVITON_SAVINGS_USD * gravitonFactor).toFixed(2));
  const dynamoOnDemandSavings = activeConfig.optimizeDynamoMode
    ? (isCustomDynamo
        ? Number(dynamoTables.reduce((acc, t) => acc + (t.billingMode === 'PROVISIONED' ? t.monthlySavingsUsd : 0), 0).toFixed(2))
        : BASELINE_DYNAMO_ON_DEMAND_SAVINGS_USD)
    : 0;
  const dynamoGsiWasteSavings = activeConfig.pruneUnusedGsi
    ? (isCustomDynamo
        ? Number(dynamoTables.reduce((acc, t) => acc + ((t.unusedGsiCount || 0) > 0 ? t.monthlySavingsUsd : 0), 0).toFixed(2))
        : BASELINE_DYNAMO_GSI_SAVINGS_USD)
    : 0;

  return {
    totalDatabasesCount: rdsInstances.length + dynamoTables.length,
    rdsInstancesCount: rdsInstances.length,
    dynamoTablesCount: dynamoTables.length,
    currentMonthlySpendUsd: currentMonthlySpend,
    optimizedMonthlySpendUsd: optimizedMonthlySpend,
    netMonthlySavingsUsd: netMonthlySavings,
    savingsPercentage: savingsPercentage,
    annualizedSavingsUsd: annualizedSavings,
    rdsMonthlySpendUsd: rdsMonthlySpend,
    rdsOptimizedSpendUsd: rdsOptimizedSpend,
    rdsSavingsUsd: rdsSavings,
    dynamoMonthlySpendUsd: dynamoMonthlySpend,
    dynamoOptimizedSpendUsd: dynamoOptimizedSpend,
    dynamoSavingsUsd: dynamoSavings,
    iopsWasteSavingsUsd: iopsWasteSavings,
    devMultiAzWasteSavingsUsd: devMultiAzWasteSavings,
    gravitonUpgradeSavingsUsd: gravitonUpgradeSavings,
    dynamoOnDemandSavingsUsd: dynamoOnDemandSavings,
    dynamoGsiWasteSavingsUsd: dynamoGsiWasteSavings,
    totalAllocatedStorageGb: rdsInstances.reduce((sum, r) => sum + (r.allocatedStorageGb || 0), 0),
    totalUsedStorageGb: rdsInstances.reduce((sum, r) => sum + (r.usedStorageGb || Math.round(r.allocatedStorageGb * 0.25)), 0),
    totalReclaimableStorageGb: rdsInstances.reduce((sum, r) => sum + (r.reclaimableStorageGb || 0), 0),
    overallocatedInstancesCount: rdsInstances.filter((r) => r.isOverallocatedStorage || (r.storageUtilizationPct !== undefined && r.storageUtilizationPct < 30)).length,
    potentialStorageReclaimMonthlySavingsUsd: Number(rdsInstances.reduce((sum, r) => sum + (r.storageReclaimSavingsUsd || 0), 0).toFixed(2)),
    config: activeConfig,
    rdsInstances,
    dynamoTables,
  };
}
