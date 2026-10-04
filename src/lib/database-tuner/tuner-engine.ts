import {
  RdsInstanceInsight,
  DynamoDbTableInsight,
  DatabaseTunerConfig,
  DatabaseTunerSummary,
} from './types';

export const BASELINE_TOTAL_SPEND_USD = 0.00;
export const BASELINE_OPTIMIZED_SPEND_USD = 0.00;
export const BASELINE_NET_SAVINGS_USD = 0.00;
export const BASELINE_SAVINGS_PERCENT = 0.0;
export const BASELINE_ANNUALIZED_SAVINGS_USD = 0.00;

export const BASELINE_RDS_SPEND_USD = 0.00;
export const BASELINE_RDS_SAVINGS_USD = 0.00;

export const BASELINE_DYNAMO_SPEND_USD = 0.00;
export const BASELINE_DYNAMO_SAVINGS_USD = 0.00;

export const BASELINE_IOPS_SAVINGS_USD = 0.00;
export const BASELINE_DEV_MULTIAZ_SAVINGS_USD = 0.00;
export const BASELINE_GRAVITON_SAVINGS_USD = 0.00;
export const BASELINE_DYNAMO_ON_DEMAND_SAVINGS_USD = 0.00;
export const BASELINE_DYNAMO_GSI_SAVINGS_USD = 0.00;
export const BASELINE_DYNAMO_IA_SAVINGS_USD = 0.00;

// Default empty fleet - real instances are discovered live from AWS account
export const INITIAL_RDS_INSTANCES: RdsInstanceInsight[] = [];
export const INITIAL_DYNAMO_TABLES: DynamoDbTableInsight[] = [];

export const DEFAULT_CONFIG: DatabaseTunerConfig = {
  convertIoToGp3: true,
  disableDevMultiAz: true,
  gravitonAdoptionPct: 100,
  optimizeDynamoMode: true,
  pruneUnusedGsi: true,
};

export function runDatabaseTunerSimulation(
  config: Partial<DatabaseTunerConfig> = {},
  inputRdsInstances: RdsInstanceInsight[] = INITIAL_RDS_INSTANCES,
  inputDynamoTables: DynamoDbTableInsight[] = INITIAL_DYNAMO_TABLES
): DatabaseTunerSummary {
  const activeConfig: DatabaseTunerConfig = {
    ...DEFAULT_CONFIG,
    ...config,
  };

  const gravitonFactor = activeConfig.gravitonAdoptionPct / 100;

  // Process RDS instances dynamically based on their actual specifications
  const rdsInstances = (inputRdsInstances || []).map((inst) => {
    let monthlySavings = 0;

    // 1. Storage savings (io1 / gp2 -> gp3)
    if ((inst.storageType === 'io1' || inst.storageType === 'io2') && activeConfig.convertIoToGp3) {
      const iopsSavings = Math.max(0, (inst.provisionedIops || 0) * 0.06);
      const storageSavings = inst.allocatedStorageGb * 0.01;
      monthlySavings += (iopsSavings + storageSavings);
    } else if (inst.storageType === 'gp2' && activeConfig.convertIoToGp3) {
      monthlySavings += inst.allocatedStorageGb * 0.023;
    }

    // 2. Non-production Multi-AZ savings
    if (inst.multiAz && inst.environment !== 'production' && activeConfig.disableDevMultiAz) {
      monthlySavings += (inst.currentMonthlySpendUsd * 0.45);
    }

    // 3. Graviton modernization savings
    const isX86 = /db\.(t3|m5|r5|c5|m6i|r6i)\./i.test(inst.instanceClass);
    if (isX86 && gravitonFactor > 0) {
      monthlySavings += (inst.currentMonthlySpendUsd * 0.18 * gravitonFactor);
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

  // Process DynamoDB tables dynamically based on their actual billing mode and utilization
  const dynamoTables = (inputDynamoTables || []).map((tbl) => {
    let monthlySavings = 0;

    // 1. On-Demand mode conversion for bursty or idle tables
    if (tbl.billingMode === 'PROVISIONED' && tbl.avgWcuUtilizationPct < 20 && activeConfig.optimizeDynamoMode) {
      monthlySavings += (tbl.currentMonthlyCostUsd * 0.5);
    }

    // 2. Prune unused secondary indexes
    if (tbl.unusedGsiCount > 0 && activeConfig.pruneUnusedGsi) {
      const gsiWaste = (tbl.globalSecondaryIndexes || [])
        .filter((g) => g.isUnused)
        .reduce((sum, g) => sum + (g.monthlyWastedCostUsd || 0), 0);
      monthlySavings += (gsiWaste > 0 ? gsiWaste : tbl.currentMonthlyCostUsd * 0.15);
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
  const savingsPercentage = currentMonthlySpend > 0 ? Number(((netMonthlySavings / currentMonthlySpend) * 100).toFixed(1)) : 0;
  const annualizedSavings = Number((netMonthlySavings * 12).toFixed(2));

  return {
    totalDatabasesCount: rdsInstances.length + dynamoTables.length,
    rdsInstancesCount: rdsInstances.length,
    dynamoTablesCount: dynamoTables.length,
    currentMonthlySpendUsd: currentMonthlySpend,
    optimizedMonthlySpendUsd: optimizedMonthlySpend,
    netMonthlySavingsUsd: netMonthlySavings,
    savingsPercentage,
    annualizedSavingsUsd: annualizedSavings,
    rdsMonthlySpendUsd: rdsMonthlySpend,
    rdsOptimizedSpendUsd: rdsOptimizedSpend,
    rdsSavingsUsd: rdsSavings,
    dynamoMonthlySpendUsd: dynamoMonthlySpend,
    dynamoOptimizedSpendUsd: dynamoOptimizedSpend,
    dynamoSavingsUsd: dynamoSavings,
    iopsWasteSavingsUsd: Number((rdsInstances.filter(r => r.storageType === 'io1' || r.storageType === 'gp2').reduce((s, r) => s + r.monthlySavingsUsd, 0)).toFixed(2)),
    devMultiAzWasteSavingsUsd: Number((rdsInstances.filter(r => r.multiAz && r.environment !== 'production').reduce((s, r) => s + r.monthlySavingsUsd, 0)).toFixed(2)),
    gravitonUpgradeSavingsUsd: Number((rdsInstances.filter(r => /db\.(t3|m5|r5|c5|m6i|r6i)\./i.test(r.instanceClass)).reduce((s, r) => s + r.monthlySavingsUsd, 0)).toFixed(2)),
    dynamoOnDemandSavingsUsd: Number((dynamoTables.filter(t => t.billingMode === 'PROVISIONED' && t.avgWcuUtilizationPct < 20).reduce((s, t) => s + t.monthlySavingsUsd, 0)).toFixed(2)),
    dynamoGsiWasteSavingsUsd: Number((dynamoTables.filter(t => t.unusedGsiCount > 0).reduce((s, t) => s + t.monthlySavingsUsd, 0)).toFixed(2)),
    rdsInstances,
    dynamoTables,
    config: activeConfig,
  };
}
