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
  getUserDirectoryAndMetrics,
  getUserActivities,
  toggleAdminUserStatus,
  updateAdminUserRole,
  recordAdminUserActivity,
  getAdminConsoleSummary,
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

  // 7. Validate User Directory & Metrics
  const { users, metrics } = await getUserDirectoryAndMetrics();
  assert(users.length >= 5, 'User directory must have at least 5 registered members');
  assert(metrics.totalUsers >= 5, 'Total users metric must be >= 5');
  assert(metrics.activeUsers >= 4, 'Active users metric must be >= 4');
  assert(metrics.adminCount >= 1, 'Admin count must be >= 1');
  assert(metrics.totalTenants >= 2, 'Total tenants must reflect multi-tenancy (>= 2)');
  const adminUser = users.find((u) => u.email === 'admin@finpilot.internal');
  assert(!!adminUser, 'admin@finpilot.internal must be present in directory');
  assert(adminUser.role === 'admin', 'Default admin must hold admin role');
  assert(adminUser.lastActiveAt.length > 0, 'Last active timestamp must be recorded');
  console.log('    ✓ User directory, tenant affiliations, and KPI metrics verified');

  // 8. Validate User Status and Role Modifications
  const targetUser = users.find((u) => u.email === 'alex.viewer@partner.internal');
  assert(!!targetUser, 'alex.viewer must exist');
  await updateAdminUserRole(targetUser.id, 'finops_lead');
  assert(targetUser.role === 'finops_lead', 'Role must update to finops_lead');

  await toggleAdminUserStatus(targetUser.id, false);
  assert(targetUser.isActive === false, 'User status must toggle to suspended (isActive: false)');
  await toggleAdminUserStatus(targetUser.id, true);
  assert(targetUser.isActive === true, 'User status must toggle back to active');
  console.log('    ✓ User role elevation and active/suspension toggles verified');

  // 9. Validate Audit-Grade User Activity Stream
  const activities = getUserActivities();
  assert(activities.length >= 10, 'Activity stream must contain at least 10 logged operations');
  const loginAct = activities.find((a) => a.action === 'USER_LOGIN');
  assert(!!loginAct, 'Must contain USER_LOGIN activity');
  assert(loginAct.status === 'SUCCESS', 'Login status must be SUCCESS');

  // Test custom activity recording
  const recorded = recordAdminUserActivity({
    actorEmail: 'test-auditor@company.internal',
    actorName: 'Audit Inspector',
    action: 'POLICY_OVERRIDE_APPROVED',
    actionCategory: 'governance',
    resource: 'Policy: FIN-004',
    status: 'SUCCESS',
    ipAddress: '10.0.99.1',
    details: 'Temporary cost threshold exception granted',
  });
  assert(recorded.id.startsWith('act-'), 'Recorded item must receive act- ID');
  const filtered = getUserActivities({ userEmail: 'test-auditor@company.internal' });
  assert(filtered.length >= 1, 'Filtered user activities must return newly recorded event');
  console.log('    ✓ Audit-grade user activity stream, filtering, and event recording verified');

  // 10. Validate Master Aggregator (Summary)
  const masterSummary = await getAdminConsoleSummary();
  assert(masterSummary.users.length >= 5, 'Master summary must include users list');
  assert(masterSummary.userActivities.length >= 10, 'Master summary must include user activities');
  assert(masterSummary.userMetrics.totalUsers >= 5, 'Master summary must include user metrics');
  console.log('    ✓ Master AdminConsoleSummary aggregation verified');

  console.log('  ✅ FinPilot Internal Admin & Platform Operations tests passed successfully!\n');
}
