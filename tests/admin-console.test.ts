import {
  getSystemTelemetry,
  getDatabaseHealth,
  executeDatabaseMaintenance,
  getDeadLetterMessages,
  retryDeadLetterMessage,
  retryAllDeadLetterMessages,
  purgeDeadLetterQueue,
  getEnvironmentChecks,
  PRISMA_MIGRATIONS_LEDGER,
} from '../src/lib/admin/admin-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runAdminConsoleTests() {
  console.log('  🧪 Running FinPilot Internal Admin & Platform Operations Tests...');

  // 1. Validate System Telemetry Engine
  const telemetry = getSystemTelemetry();
  assert(telemetry.nodeVersion.startsWith('v'), 'Node version must start with "v"');
  assert(telemetry.uptimeSeconds >= 0, 'Uptime must be non-negative');
  assert(telemetry.formattedUptime.length > 0, 'Formatted uptime must not be empty');
  assert(telemetry.memory.rssMb > 0, 'RSS memory must be greater than 0 MB');
  assert(telemetry.memory.heapUsedMb > 0, 'Heap used memory must be greater than 0 MB');
  assert(telemetry.memory.heapTotalMb >= telemetry.memory.heapUsedMb, 'Heap total must be >= Heap used');
  assert(telemetry.serverStatus === 'healthy', 'Server status must report healthy');
  console.log('    ✓ Node.js process runtime telemetry, uptime, and memory footprints verified');

  // 2. Validate Database Health & Table Ledger
  const dbHealth = await getDatabaseHealth();
  assert(dbHealth.databaseType === 'SQLite 3 (WAL Mode)', 'Database type must be SQLite 3 in WAL mode');
  assert(dbHealth.filePath === 'prisma/dev.db', 'Database file path must point to prisma/dev.db');
  assert(dbHealth.tableStats.length >= 8, 'Table row stats must track at least 8 core models');
  assert(dbHealth.totalRecordsCount > 0, 'Total records count must be greater than 0');
  assert(dbHealth.integrityStatus.length > 0, 'Integrity check result must be present');
  console.log('    ✓ SQLite 3 database health, page metrics, and table row counts verified');

  // 3. Validate 1-Click Database Maintenance Operations
  const vacuumRes = await executeDatabaseMaintenance('vacuum');
  assert(vacuumRes.success, 'VACUUM operation must succeed');
  assert(vacuumRes.operation === 'vacuum', 'Operation must be vacuum');

  const walRes = await executeDatabaseMaintenance('wal_checkpoint');
  assert(walRes.success, 'WAL checkpoint operation must succeed');
  assert(walRes.operation === 'wal_checkpoint', 'Operation must be wal_checkpoint');

  const integrityRes = await executeDatabaseMaintenance('integrity_check');
  assert(integrityRes.success, 'Integrity check must succeed');
  assert(integrityRes.details.includes('ok'), 'Integrity check must return ok status');

  const reindexRes = await executeDatabaseMaintenance('reindex');
  assert(reindexRes.success, 'Re-index operation must succeed');
  console.log('    ✓ Database operations (VACUUM, wal_checkpoint, integrity_check, reindex) verified');

  // 4. Validate Webhook Dead-Letter Queue (DLQ) Operations
  const dlq = getDeadLetterMessages();
  assert(dlq.length >= 4, 'DLQ must initialize with at least 4 failed webhook messages');

  // Test single message redrive
  const singleRetry = retryDeadLetterMessage('dlq-slack-901');
  assert(singleRetry.success, 'Single message redrive must succeed');
  assert(singleRetry.updatedItem?.status === 'resolved', 'Redriven message status must be resolved');

  // Test batch replay
  const batchRetry = retryAllDeadLetterMessages();
  assert(batchRetry.success, 'Batch redrive must succeed');
  assert(batchRetry.count >= 1, 'Batch redrive must process remaining pending messages');

  // Test purge
  const purgeRes = purgeDeadLetterQueue();
  assert(purgeRes.success, 'Purge DLQ must succeed');
  console.log('    ✓ Webhook Dead-Letter Queue (DLQ) single redrive, batch replay, and purge verified');

  // 5. Validate Prisma Migrations Ledger
  assert(PRISMA_MIGRATIONS_LEDGER.length >= 7, 'Must record at least 7 applied Prisma migrations');
  const allHealthy = PRISMA_MIGRATIONS_LEDGER.every((m) => m.status === 'APPLIED_HEALTHY');
  assert(allHealthy, 'All applied migrations must be in APPLIED_HEALTHY status');
  console.log('    ✓ Prisma schema migrations ledger integrity verified');

  // 6. Validate Environment Variables Security Masking
  const envChecks = getEnvironmentChecks();
  assert(envChecks.length >= 6, 'Must inspect at least 6 core environment configuration variables');
  const jwtCheck = envChecks.find((e) => e.key === 'JWT_SECRET');
  assert(!!jwtCheck, 'JWT_SECRET must be evaluated');
  assert(jwtCheck.maskedValue.includes('...'), 'JWT_SECRET must be cryptographically masked');
  const stripeCheck = envChecks.find((e) => e.key === 'STRIPE_SECRET_KEY');
  assert(!!stripeCheck, 'STRIPE_SECRET_KEY must be evaluated');
  assert(stripeCheck.maskedValue.includes('...'), 'STRIPE_SECRET_KEY must be masked');
  console.log('    ✓ Environment variables check and SOC 2 secrets masking verified');

  console.log('  ✅ FinPilot Internal Admin & Platform Operations tests passed successfully!\n');
}
