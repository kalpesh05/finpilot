import {
  calculateTransferMetrics,
  generateMySQLMigrationBlueprint,
} from '../src/lib/migration/mysql-migration-engine';
import { MySQLMigrationRequest } from '../src/lib/migration/types';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runMySQLMigrationTests() {
  console.log('  🧪 Running MySQL Zero-Loss Migration & Replication Tests...');

  // 1. Transfer metrics & Egress calculation
  const metricsSmall = calculateTransferMetrics(50);
  assert(metricsSmall.transferHours > 1 && metricsSmall.transferHours < 2, '50GB should take ~1.4h');
  assert(metricsSmall.egressCostUsd === 4.5, '50GB * $0.09 = $4.50');
  assert(metricsSmall.retentionHours === 48, 'Small DB should use 48h retention');

  const metricsLarge = calculateTransferMetrics(300);
  assert(metricsLarge.retentionHours === 72, 'DB > 200GB should use 72h retention');
  assert(metricsLarge.egressCostUsd === 27, '300GB * $0.09 = $27.00');
  console.log('    ✓ Transfer metrics, AWS egress cost & binlog retention calculation verified');

  // 2. AWS RDS MySQL -> GCP Cloud SQL
  const rdsRequest: MySQLMigrationRequest = {
    sourceType: 'rds_mysql',
    targetType: 'gcp_cloud_sql',
    mysqlVersion: '8.0',
    databaseSizeGb: 100,
    averageWriteRateMbPerSec: 2.0,
    databaseName: 'ecom_production',
    sourceHost: 'rds-prod.c9xyz.us-east-1.rds.amazonaws.com',
    targetHost: 'cloudsql.c.myproject.internal',
  };

  const rdsBlueprint = generateMySQLMigrationBlueprint(rdsRequest);
  assert(rdsBlueprint.steps.length === 7, 'Blueprint should contain 7 zero-loss runbook steps across all phases');

  // Validate Phase 1: RDS parameter group and binlog retention procedures
  const step1 = rdsBlueprint.steps.find((s) => s.id === 'step-1-params');
  assert(!!step1, 'Step 1 params must exist');
  assert(step1!.codeSnippet.includes('binlog retention hours'), 'Must set binlog retention via rds stored procedure');
  assert(step1!.codeSnippet.includes('binlog_format,ParameterValue=ROW'), 'Must enforce binlog_format=ROW');

  // Validate Phase 2: Mydumper used for DB >= 80GB
  const step2 = rdsBlueprint.steps.find((s) => s.id === 'step-3-dump');
  assert(!!step2, 'Step 2 snapshot must exist');
  assert(step2!.codeSnippet.includes('mydumper'), '100GB DB should use multi-threaded mydumper');

  // Validate Phase 3: GCP Cloud SQL CDC replication
  const step3 = rdsBlueprint.steps.find((s) => s.id === 'step-4-cdc');
  assert(!!step3, 'Step 3 CDC must exist');
  assert(step3!.codeSnippet.includes('gcloud sql instances create') || step3!.codeSnippet.includes('CHANGE REPLICATION SOURCE'), 'GCP CDC replication syntax required');

  // Validate Phase 4: Reconciliation script
  const step4 = rdsBlueprint.steps.find((s) => s.id === 'step-5-verify');
  assert(!!step4, 'Step 4 verify must exist');
  assert(step4!.codeSnippet.includes('verify_mysql_divergence.py'), 'Includes automated python divergence check');

  // Validate Phase 5: Zero-loss Cutover
  const step5 = rdsBlueprint.steps.find((s) => s.id === 'step-6-cutover');
  assert(!!step5, 'Step 5 cutover must exist');
  assert(step5!.codeSnippet.includes('SET GLOBAL read_only = ON'), 'Must flush writes before cutover');
  assert(step5!.codeSnippet.includes('Seconds_Behind_Source: 0'), 'Must wait for 0 replication lag');

  // Validate Phase 6: Reverse Replication for instant rollback
  const step6 = rdsBlueprint.steps.find((s) => s.id === 'step-7-rollback');
  assert(!!step6, 'Step 6 rollback must exist');
  assert(step6!.codeSnippet.includes('CALL mysql.rds_set_external_source'), 'RDS must have reverse replication configured');
  console.log('    ✓ RDS MySQL -> GCP Cloud SQL complete 6-stage runbook validated');

  // 3. AWS Aurora MySQL -> Azure Database for MySQL Flexible Server
  const auroraRequest: MySQLMigrationRequest = {
    sourceType: 'aurora_mysql',
    targetType: 'azure_flexible',
    mysqlVersion: '8.0',
    databaseSizeGb: 40,
    averageWriteRateMbPerSec: 1.0,
    databaseName: 'fintech_core',
    sourceHost: 'aurora-cluster.cluster-cxyz.us-east-1.rds.amazonaws.com',
    targetHost: 'az-mysql-flex.privatelink.mysql.database.azure.com',
  };

  const auroraBlueprint = generateMySQLMigrationBlueprint(auroraRequest);
  // <80GB should use mysqldump single transaction
  const dumpStepAurora = auroraBlueprint.steps.find((s) => s.id === 'step-3-dump');
  assert(dumpStepAurora!.codeSnippet.includes('mysqldump'), '40GB DB should use single-transaction mysqldump');
  assert(dumpStepAurora!.codeSnippet.includes('--single-transaction'), 'mysqldump must have --single-transaction');
  assert(dumpStepAurora!.codeSnippet.includes('--set-gtid-purged=ON'), 'mysqldump must have --set-gtid-purged=ON');

  // Check Azure replication procedure
  const azureCdc = auroraBlueprint.steps.find((s) => s.id === 'step-4-cdc');
  assert(azureCdc!.codeSnippet.includes('mysql.az_replication_change_master'), 'Azure Data-in replication stored procedure required');
  console.log('    ✓ Aurora MySQL -> Azure Flexible Server replication & mysqldump validated');

  // 4. EC2 Self-Hosted MySQL -> Bare-Metal / Hetzner VPS
  const ec2Request: MySQLMigrationRequest = {
    sourceType: 'ec2_mysql',
    targetType: 'bare_metal_vps',
    mysqlVersion: '8.4',
    databaseSizeGb: 250,
    averageWriteRateMbPerSec: 5.0,
    databaseName: 'analytics_db',
    sourceHost: 'ec2-54-1-2-3.compute-1.amazonaws.com',
    targetHost: 'hetzner-dedicated-node1.eu.net',
  };

  const ec2Blueprint = generateMySQLMigrationBlueprint(ec2Request);
  const ec2Step1 = ec2Blueprint.steps.find((s) => s.id === 'step-1-params');
  assert(ec2Step1!.codeSnippet.includes('/etc/mysql/my.cnf'), 'EC2 MySQL must configure my.cnf');

  const ec2Rollback = ec2Blueprint.steps.find((s) => s.id === 'step-7-rollback');
  assert(ec2Rollback!.codeSnippet.includes('CHANGE REPLICATION SOURCE TO'), 'Standard MySQL reverse replication syntax required');
  console.log('    ✓ EC2 MySQL -> Bare-Metal Hetzner my.cnf & standard replication validated');

  // 5. Verification python script check
  assert(rdsBlueprint.verificationScriptPython.includes('def verify_tables():'), 'Verification script must define verify_tables()');
  assert(rdsBlueprint.verificationScriptPython.includes('FinPilot Zero-Loss Migration'), 'Script header check');
  console.log('    ✓ Python automated data reconciliation script validated');
}
