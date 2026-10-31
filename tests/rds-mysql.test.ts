import {
  getSampleAuroraMysqlFleet,
  calculateRdsMysqlFleetSummary,
  analyzeMysqlQuery,
  getRecommendedParameters,
  QUERY_PRESETS,
  AURORA_VS_RDS_KNOWLEDGE,
  MYSQL_WAIT_EVENTS,
  analyzeDdlSafety,
  analyzeDeadlockLog,
  triageProcesslist,
  DDL_PRESETS,
  DEADLOCK_PRESETS,
  PROCESSLIST_PRESETS,
  getSampleTableFragmentation,
  getSampleRedundantIndexes,
  getSampleUndoLogHll,
} from '../src/lib/rds-mysql/mysql-engine';
import { DBA_RUNBOOKS } from '../src/lib/rds-mysql/playbooks';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runRdsMysqlStudioTests() {
  console.log('  🧪 Running Amazon Aurora & RDS MySQL DBA Studio Tests...');

  // 1. Validate Fleet & Clusters
  const fleet = getSampleAuroraMysqlFleet();
  assert(fleet.length >= 4, `Expected at least 4 clusters, got ${fleet.length}`);

  const auroraClusters = fleet.filter((c) => c.isAurora);
  const rdsClusters = fleet.filter((c) => !c.isAurora);
  assert(auroraClusters.length >= 2, 'Expected at least 2 Aurora MySQL clusters');
  assert(rdsClusters.length >= 2, 'Expected at least 2 RDS MySQL standalone instances');

  const summary = calculateRdsMysqlFleetSummary(fleet);
  assert(summary.totalClusters === fleet.length, 'Cluster count must match');
  assert(summary.totalMonthlyCostUsd > 0, 'Total cost must be positive');
  assert(summary.totalPotentialSavingsUsd > 0, 'Potential savings must be positive');
  assert(summary.fleetBufferPoolHitRatio > 95, 'Buffer pool hit ratio must be high');
  console.log('    ✓ Aurora & RDS MySQL fleet topology & summary metrics verified');

  // 2. Validate Query Analyzer on Deep Offset Query
  const deepOffsetPreset = QUERY_PRESETS.find((p) => p.id === 'high-offset-pagination')!;
  const offsetAnalysis = analyzeMysqlQuery(deepOffsetPreset.sql);
  assert(offsetAnalysis.parsedQueryType === 'SELECT', 'Parsed query type must be SELECT');
  assert(offsetAnalysis.targetTables.includes('products'), 'Target table must be products');
  assert(offsetAnalysis.estimatedExecutionTimeAfterMs < offsetAnalysis.estimatedExecutionTimeBeforeMs, 'Optimized query must be faster');
  assert(offsetAnalysis.recommendedIndexes.length > 0, 'Must produce recommended index');
  assert(offsetAnalysis.recommendedIndexes[0].ddl.includes('ALGORITHM=INPLACE'), 'Index must use ALGORITHM=INPLACE');
  assert(Boolean(offsetAnalysis.rewrittenQuery), 'Must generate rewritten keyset pagination query');
  console.log('    ✓ Query Tuner: Deep OFFSET pagination -> Keyset seek rewrite verified');

  // 3. Validate Query Analyzer on Non-Sargable Function Query
  const sargablePreset = QUERY_PRESETS.find((p) => p.id === 'non-sargable-function')!;
  const sargableAnalysis = analyzeMysqlQuery(sargablePreset.sql);
  assert(sargableAnalysis.dbaFindings.some((f) => f.title.includes('Non-Sargable')), 'Must flag non-sargable function');
  assert(Boolean(sargableAnalysis.rewrittenQuery), 'Must provide range-based rewritten query');
  console.log('    ✓ Query Tuner: Non-sargable function detection & range rewrite verified');

  // 4. Validate Query Analyzer on Filesort
  const filesortPreset = QUERY_PRESETS.find((p) => p.id === 'unindexed-filter-filesort')!;
  const filesortAnalysis = analyzeMysqlQuery(filesortPreset.sql);
  assert(filesortAnalysis.explainPlan.some((p) => p.extra.includes('Using filesort')), 'Must detect Using filesort');
  assert(filesortAnalysis.recommendedIndexes[0].ddl.includes('idx_orders_cust_status_created'), 'Must generate composite index');
  console.log('    ✓ Query Tuner: Filesort detection & ESR composite index generator verified');

  // 5. Validate DDL & Schema Change Safety Inspector
  const instantDdl = DDL_PRESETS.find((p) => p.id === 'add-column-default')!;
  const instantAssessment = analyzeDdlSafety(instantDdl.sql, instantDdl.tableSizeGb);
  assert(instantAssessment.algorithm === 'INSTANT', 'Adding column with default must be INSTANT');
  assert(instantAssessment.isSafeForProduction === true, 'Must be flagged as safe for production');
  assert(instantAssessment.tempDiskSpaceNeededGb === 0, 'Instant DDL requires 0 temp disk space');

  const dangerousDdl = DDL_PRESETS.find((p) => p.id === 'modify-column-type')!;
  const copyAssessment = analyzeDdlSafety(dangerousDdl.sql, dangerousDdl.tableSizeGb);
  assert(copyAssessment.algorithm === 'COPY', 'Modifying data type must be flagged as COPY');
  assert(copyAssessment.isSafeForProduction === false, 'Dangerous data type change must NOT be flagged safe');
  assert(copyAssessment.recommendedApproach === 'ONLINE_TOOL_GHOST', 'Must recommend gh-ost / pt-osc');
  console.log('    ✓ DDL Safety Inspector: INSTANT vs COPY classification & gh-ost generator verified');

  // 6. Validate Deadlock Analyzer
  const deadlockPreset = DEADLOCK_PRESETS[0];
  const deadlockAnalysis = analyzeDeadlockLog(deadlockPreset.logText);
  assert(deadlockAnalysis.tx1.threadId > 0, 'Must extract Tx 1 thread ID');
  assert(deadlockAnalysis.tx2.threadId > 0, 'Must extract Tx 2 thread ID');
  assert(Boolean(deadlockAnalysis.deadlockCycleDescription), 'Must describe lock cycle');
  assert(Boolean(deadlockAnalysis.applicationRemediation), 'Must provide application code ordering fix');
  console.log('    ✓ InnoDB Deadlock Analyzer: Lock cycle parser & application ordering fix verified');

  // 7. Validate Emergency Processlist & Lock Blocker Triage
  const processlistPreset = PROCESSLIST_PRESETS[0];
  const triageResult = triageProcesslist(processlistPreset.entries);
  assert(triageResult.rootBlockerThreads.length > 0, 'Must identify root blocker thread');
  assert(triageResult.rootBlockerThreads[0].id === 1042, 'Thread 1042 must be identified as the root blocker');
  assert(triageResult.emergencyKillCommands[0].includes('CALL mysql.rds_kill_query(1042)'), 'Must generate exact RDS kill procedure');
  console.log('    ✓ Processlist Triage: Metadata lock cascade root blocker & RDS kill procedure verified');

  // 8. Validate Parameter Group Calculator
  const params32Gb = getRecommendedParameters(32, true);
  const bufferPoolParam = params32Gb.find((p) => p.parameterName === 'innodb_buffer_pool_size')!;
  assert(bufferPoolParam.recommendedValue.includes('23.0 GB'), `Buffer pool for 32GB should be ~23GB, got ${bufferPoolParam.recommendedValue}`);

  const params64Gb = getRecommendedParameters(64, true);
  const bufferPool64 = params64Gb.find((p) => p.parameterName === 'innodb_buffer_pool_size')!;
  assert(bufferPool64.recommendedValue.includes('46.1 GB'), `Buffer pool for 64GB should be ~46GB, got ${bufferPool64.recommendedValue}`);
  console.log('    ✓ Parameter Group Calculator: Memory-proportional Buffer Pool sizing verified');

  // 10. Validate Table Fragmentation & Disk Reclaim
  const fragList = getSampleTableFragmentation();
  assert(fragList.length >= 4, 'Must return sample fragmented tables');
  const auditLogs = fragList.find((t) => t.tableName.includes('audit_event_logs'))!;
  assert(auditLogs.fragmentationPct > 70, 'Audit logs must have >70% fragmentation');
  assert(auditLogs.reclaimableGb > 50, 'Audit logs must have >50GB reclaimable');
  assert(auditLogs.defragCommand.includes('ALGORITHM=INPLACE'), 'Defrag command must use ALGORITHM=INPLACE');
  console.log('    ✓ Table Fragmentation: data_free calculation & online defragmentation verified');

  // 11. Validate Redundant Index Hunter
  const redundantIndexes = getSampleRedundantIndexes();
  assert(redundantIndexes.length >= 3, 'Must return redundant index insights');
  const redundantOrderIdx = redundantIndexes.find((i) => i.tableName === 'orders')!;
  assert(redundantOrderIdx.redundantColumns[0] === 'customer_id', 'Redundant column must be customer_id');
  assert(redundantOrderIdx.testInvisibleCommand.includes('INVISIBLE'), 'Must provide INVISIBLE testing command');
  assert(redundantOrderIdx.dropCommand.includes('DROP INDEX'), 'Must provide DROP INDEX command');
  console.log('    ✓ Redundant Index Hunter: Left-prefix duplicate detector & INVISIBLE testing verified');

  // 12. Validate Undo Log & HLL Sentinel
  const undoHll = getSampleUndoLogHll();
  const criticalCluster = undoHll.find((c) => c.hllStatus === 'CRITICAL')!;
  assert(criticalCluster.currentHll > 100000, 'Critical HLL must exceed 100k');
  assert(criticalCluster.oldestActiveTransactionSeconds > 3600, 'Oldest active transaction must be > 1 hour');
  assert(criticalCluster.remediationQuery.includes('CALL mysql.rds_kill_query'), 'Must output kill query for old transaction');
  console.log('    ✓ Undo Log & HLL Sentinel: History list length bloat & oldest open transaction kill verified');

  // 9. Validate Architecture Knowledge Base & Runbooks
  assert(AURORA_VS_RDS_KNOWLEDGE.length >= 6, 'Architecture topics must cover at least 6 core areas');
  assert(MYSQL_WAIT_EVENTS.length >= 5, 'Wait events catalog must cover top wait events');
  assert(DBA_RUNBOOKS.length >= 4, 'Must provide core DBA runbooks');
  console.log('    ✓ Architecture Knowledge Base & DBA Runbooks verified');

  console.log('  ✅ Amazon Aurora & RDS MySQL DBA Studio Tests Passed!\n');
}
