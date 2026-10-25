import {
  runDatabaseTunerSimulation,
  BASELINE_TOTAL_SPEND_USD,
  BASELINE_OPTIMIZED_SPEND_USD,
  BASELINE_NET_SAVINGS_USD,
  BASELINE_SAVINGS_PERCENT,
  BASELINE_ANNUALIZED_SAVINGS_USD,
  BASELINE_RDS_SPEND_USD,
  BASELINE_RDS_SAVINGS_USD,
  BASELINE_DYNAMO_SPEND_USD,
  BASELINE_DYNAMO_SAVINGS_USD,
  BASELINE_IOPS_SAVINGS_USD,
  BASELINE_DEV_MULTIAZ_SAVINGS_USD,
  BASELINE_GRAVITON_SAVINGS_USD,
  BASELINE_DYNAMO_ON_DEMAND_SAVINGS_USD,
  BASELINE_DYNAMO_GSI_SAVINGS_USD,
  INITIAL_RDS_INSTANCES,
  INITIAL_DYNAMO_TABLES,
} from '../src/lib/database-tuner/tuner-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runDatabaseTunerTests() {
  console.log('  🧪 Running Amazon RDS & DynamoDB Performance/Cost Tuner Tests...');

  // 1. Validate Baseline Spend & Savings Totals
  assert(BASELINE_TOTAL_SPEND_USD === 7420.00, `Expected $7,420.00 baseline spend, got ${BASELINE_TOTAL_SPEND_USD}`);
  assert(BASELINE_OPTIMIZED_SPEND_USD === 4779.80, `Expected $4,779.80 optimized spend, got ${BASELINE_OPTIMIZED_SPEND_USD}`);
  assert(BASELINE_NET_SAVINGS_USD === 2640.20, `Expected $2,640.20 net savings, got ${BASELINE_NET_SAVINGS_USD}`);
  assert(BASELINE_SAVINGS_PERCENT === 35.6, `Expected 35.6% savings, got ${BASELINE_SAVINGS_PERCENT}`);
  assert(BASELINE_ANNUALIZED_SAVINGS_USD === 31682.40, `Expected $31,682.40 annualized savings, got ${BASELINE_ANNUALIZED_SAVINGS_USD}`);

  const defaultSummary = runDatabaseTunerSimulation();
  assert(defaultSummary.totalDatabasesCount === 11, `Expected 11 total databases, got ${defaultSummary.totalDatabasesCount}`);
  assert(defaultSummary.rdsInstancesCount === 6, `Expected 6 RDS instances, got ${defaultSummary.rdsInstancesCount}`);
  assert(defaultSummary.dynamoTablesCount === 5, `Expected 5 DynamoDB tables, got ${defaultSummary.dynamoTablesCount}`);
  assert(defaultSummary.currentMonthlySpendUsd === 7420.00, 'Current spend must match $7,420.00');
  assert(defaultSummary.optimizedMonthlySpendUsd === 4779.80, 'Optimized spend must match $4,779.80');
  assert(defaultSummary.netMonthlySavingsUsd === 2640.20, 'Net savings must match $2,640.20');
  assert(defaultSummary.savingsPercentage === 35.6, 'Savings percentage must match 35.6%');
  console.log('    ✓ Baseline database totals ($7,420.00/mo spend, $2,640.20/mo savings / 35.6% cut) verified');

  // 2. Validate RDS Engine Split & IOPS Waste Reduction
  assert(defaultSummary.rdsMonthlySpendUsd === 4850.00, `Expected $4,850.00 RDS spend, got ${defaultSummary.rdsMonthlySpendUsd}`);
  assert(defaultSummary.rdsSavingsUsd === 1446.20, `Expected $1,446.20 RDS savings, got ${defaultSummary.rdsSavingsUsd}`);
  assert(defaultSummary.iopsWasteSavingsUsd === 490.00, `Expected $490.00 IOPS waste savings, got ${defaultSummary.iopsWasteSavingsUsd}`);

  const analyticsDw = defaultSummary.rdsInstances.find((r) => r.dbInstanceIdentifier === 'prod-analytics-dw');
  assert(!!analyticsDw, 'prod-analytics-dw must exist in RDS inventory');
  assert(analyticsDw!.storageType === 'io1', 'prod-analytics-dw must be io1 storage');
  assert(analyticsDw!.provisionedIops === 6000, 'prod-analytics-dw must have 6000 provisioned IOPS');
  assert(analyticsDw!.recommendedStorageType === 'gp3', 'Recommendation must be gp3');
  assert(analyticsDw!.monthlySavingsUsd === 880.00, `Expected $880.00 savings on prod-analytics-dw, got ${analyticsDw!.monthlySavingsUsd}`);
  console.log('    ✓ Over-provisioned IOPS (io1 -> gp3 eliminating $490/mo storage penalty) verified');

  // 3. Validate Dev / Staging Multi-AZ Standby Waste Detection
  assert(defaultSummary.devMultiAzWasteSavingsUsd === 204.00, `Expected $204.00 dev Multi-AZ savings, got ${defaultSummary.devMultiAzWasteSavingsUsd}`);

  const stagingAuth = defaultSummary.rdsInstances.find((r) => r.dbInstanceIdentifier === 'staging-auth-db');
  assert(!!stagingAuth && stagingAuth.multiAz === true, 'staging-auth-db must be Multi-AZ');
  assert(stagingAuth!.environment === 'staging', 'staging-auth-db must be staging environment');
  assert(stagingAuth!.recommendedMultiAz === false, 'staging-auth-db recommended Multi-AZ must be false');
  assert(stagingAuth!.monthlySavingsUsd === 68.00, `Expected $68.00 savings on staging-auth-db, got ${stagingAuth!.monthlySavingsUsd}`);

  const devCatalog = defaultSummary.rdsInstances.find((r) => r.dbInstanceIdentifier === 'dev-catalog-db');
  assert(!!devCatalog && devCatalog.multiAz === true, 'dev-catalog-db must be Multi-AZ');
  assert(devCatalog!.environment === 'development', 'dev-catalog-db must be development environment');
  assert(devCatalog!.recommendedMultiAz === false, 'dev-catalog-db recommended Multi-AZ must be false');
  assert(devCatalog!.monthlySavingsUsd === 136.00, `Expected $136.00 savings on dev-catalog-db, got ${devCatalog!.monthlySavingsUsd}`);
  console.log('    ✓ Non-production Multi-AZ standby de-provisioning ($204/mo savings across staging/dev) verified');

  // 4. Validate Graviton3 Modernization & Sensitivity Scaling
  assert(defaultSummary.gravitonUpgradeSavingsUsd === 721.20, `Expected $721.20 Graviton savings at 100%, got ${defaultSummary.gravitonUpgradeSavingsUsd}`);

  // Test partial Graviton adoption (50%)
  const halfGravitonSummary = runDatabaseTunerSimulation({ gravitonAdoptionPct: 50 });
  assert(halfGravitonSummary.gravitonUpgradeSavingsUsd === 360.60, `Expected $360.60 at 50% Graviton adoption, got ${halfGravitonSummary.gravitonUpgradeSavingsUsd}`);

  // Test zero Graviton adoption (0%)
  const zeroGravitonSummary = runDatabaseTunerSimulation({ gravitonAdoptionPct: 0 });
  assert(zeroGravitonSummary.gravitonUpgradeSavingsUsd === 0, 'Expected $0 at 0% Graviton adoption');
  console.log('    ✓ Graviton3 (db.r7g / db.m7g) modernization math and sensitivity scaling (0% - 100%) verified');

  // 5. Validate DynamoDB Fleet Optimization (On-Demand & Dead GSIs)
  assert(defaultSummary.dynamoMonthlySpendUsd === 2570.00, `Expected $2,570.00 DynamoDB spend, got ${defaultSummary.dynamoMonthlySpendUsd}`);
  assert(defaultSummary.dynamoSavingsUsd === 1194.00, `Expected $1,194.00 DynamoDB savings, got ${defaultSummary.dynamoSavingsUsd}`);
  assert(defaultSummary.dynamoOnDemandSavingsUsd === 664.00, `Expected $664.00 DynamoDB On-Demand savings, got ${defaultSummary.dynamoOnDemandSavingsUsd}`);
  assert(defaultSummary.dynamoGsiWasteSavingsUsd === 98.00, `Expected $98.00 GSI waste savings, got ${defaultSummary.dynamoGsiWasteSavingsUsd}`);

  const orderEvents = defaultSummary.dynamoTables.find((t) => t.tableName === 'order-events-stream');
  assert(!!orderEvents && orderEvents.billingMode === 'PROVISIONED', 'order-events-stream must be provisioned');
  assert(orderEvents!.recommendedBillingMode === 'PAY_PER_REQUEST', 'order-events-stream should recommend PAY_PER_REQUEST');
  assert(orderEvents!.monthlySavingsUsd === 510.00, `Expected $510.00 savings on order-events-stream, got ${orderEvents!.monthlySavingsUsd}`);

  const userSessions = defaultSummary.dynamoTables.find((t) => t.tableName === 'user-sessions-table');
  assert(!!userSessions && userSessions.unusedGsiCount === 1, 'user-sessions-table must have 1 unused GSI');
  const deadGsi = userSessions!.globalSecondaryIndexes.find((g) => g.indexName === 'gsi_legacy_auth_token');
  assert(!!deadGsi && deadGsi.isUnused === true && deadGsi.readCount30d === 0, 'gsi_legacy_auth_token must have 0 reads over 30/90 days');
  assert(deadGsi!.monthlyWastedCostUsd === 98.00, `Expected $98.00 waste on dead GSI, got ${deadGsi!.monthlyWastedCostUsd}`);

  const auditLogs = defaultSummary.dynamoTables.find((t) => t.tableName === 'audit-logs-archive');
  assert(!!auditLogs && auditLogs.recommendedTableClass === 'STANDARD_INFREQUENT_ACCESS', 'audit-logs-archive must recommend Standard-IA');
  assert(auditLogs!.monthlySavingsUsd === 432.00, `Expected $432.00 savings on Standard-IA archive, got ${auditLogs!.monthlySavingsUsd}`);
  console.log('    ✓ DynamoDB On-Demand conversion, Standard-IA, and zero-read GSI write mirroring waste verified');

  // 6. Validate Terraform HCL & CLI Remediation Generators
  for (const rds of defaultSummary.rdsInstances) {
    assert(rds.terraformSnippet.length > 20, `Terraform snippet missing for RDS instance ${rds.dbInstanceIdentifier}`);
    assert(rds.cliSnippet.length > 10, `CLI snippet missing for RDS instance ${rds.dbInstanceIdentifier}`);
  }
  for (const dynamo of defaultSummary.dynamoTables) {
    assert(dynamo.terraformSnippet.length > 20, `Terraform snippet missing for DynamoDB table ${dynamo.tableName}`);
    assert(dynamo.cliSnippet.length > 10, `CLI snippet missing for DynamoDB table ${dynamo.tableName}`);
  }
  console.log('    ✓ Declarative Terraform HCL and dry-run AWS CLI commands for RDS & DynamoDB verified');

  // 7. Validate RDS Storage Sizing, <30% Utilization Detection & Space Reclamation Playbook
  const { generateRdsStorageReclaimPlaybook } = await import('../src/lib/database-tuner/rds-storage-reclaim');
  assert(defaultSummary.totalAllocatedStorageGb === 3950, `Expected 3,950 GB allocated, got ${defaultSummary.totalAllocatedStorageGb}`);
  assert((defaultSummary.overallocatedInstancesCount ?? 0) >= 4, `Expected at least 4 overallocated instances, got ${defaultSummary.overallocatedInstancesCount}`);
  assert((defaultSummary.totalReclaimableStorageGb ?? 0) > 2000, `Expected >2000 GB reclaimable, got ${defaultSummary.totalReclaimableStorageGb}`);

  const analyticsDwInstance = defaultSummary.rdsInstances.find((r) => r.dbInstanceIdentifier === 'prod-analytics-dw')!;
  assert(analyticsDwInstance.allocatedStorageGb === 2000, 'prod-analytics-dw must have 2000 GB allocated');
  assert(analyticsDwInstance.usedStorageGb === 380, 'prod-analytics-dw must have 380 GB used');
  assert(analyticsDwInstance.storageUtilizationPct === 19.0, 'prod-analytics-dw must have 19% storage utilization');
  assert(analyticsDwInstance.isOverallocatedStorage === true, 'prod-analytics-dw must be flagged as overallocated');

  const playbook = generateRdsStorageReclaimPlaybook(analyticsDwInstance);
  assert(playbook.reclaimableStorageGb === 1500, `Expected 1500 GB reclaimable on prod-analytics-dw, got ${playbook.reclaimableStorageGb}`);
  assert(playbook.monthlySavingsUsd > 0, 'Monthly savings must be > 0');
  assert(playbook.strategies.blueGreen.cliCommands.includes('create-blue-green-deployment'), 'Playbook must include Blue/Green CLI');
  assert(playbook.strategies.dumpRestore.bashScript.includes('pg_dump'), 'Playbook must include pg_dump script for postgres');
  assert(playbook.strategies.inDatabaseVacuum.sqlQueries.includes('pg_stat_user_tables'), 'Playbook must include bloat inspection query');
  console.log('    ✓ RDS Storage sizing telemetry, <30% usage detection & Space Reclamation Playbook verified');

  console.log('  ✅ Amazon RDS & DynamoDB Performance/Cost Tuner Engine: ALL 7 TEST SUITES PASSED!\n');
}
