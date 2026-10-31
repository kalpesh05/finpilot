export type MysqlEngineType = 'aurora-mysql' | 'mysql';

export type AuroraStorageType = 'aurora-standard' | 'aurora-iopt1' | 'gp3' | 'gp2' | 'io1' | 'io2';

export type ClusterMode = 'provisioned' | 'serverless_v2' | 'global' | 'multimaster';

export type InstanceRole = 'writer' | 'reader';

export interface AuroraMysqlInstance {
  instanceIdentifier: string;
  role: InstanceRole;
  instanceClass: string;
  isGraviton: boolean;
  promotionTier: number; // 0 to 15
  status: 'available' | 'modifying' | 'rebooting' | 'upgrading';
  az: string;
  cpuUtilizationPct: number;
  replicaLagMs: number;
  bufferPoolHitRatio: number;
  freeableMemoryBytes: number;
  threadsConnected: number;
  threadsRunning: number;
  currentMonthlyCostUsd: number;
  isServerlessV2: boolean;
  minAcu?: number;
  maxAcu?: number;
  currentAcu?: number;
}

export interface AuroraMysqlCluster {
  clusterIdentifier: string;
  engine: MysqlEngineType;
  engineVersion: string;
  isAurora: boolean;
  clusterMode: ClusterMode;
  environment: 'production' | 'staging' | 'development';
  region: string;
  writerEndpoint: string;
  readerEndpoint?: string;
  customEndpoints?: { name: string; type: string; targetInstances: string[] }[];
  storageType: AuroraStorageType;
  allocatedStorageGb: number;
  storageUsedGb: number;
  backupRetentionDays: number;
  deletionProtection: boolean;
  hasProxy: boolean;
  proxyEndpoint?: string;
  hasOptimizedReads: boolean;
  hasOptimizedWrites: boolean;
  hasParallelQuery: boolean;
  hasBacktrack: boolean;
  parameterGroupName: string;
  instances: AuroraMysqlInstance[];
  totalMonthlyCostUsd: number;
  potentialSavingsUsd: number;
  recommendations: {
    category: 'cost' | 'performance' | 'reliability' | 'security';
    title: string;
    description: string;
    impact: string;
    savingsUsd?: number;
    cliCommand?: string;
  }[];
}

export interface ExplainPlanStep {
  id: number;
  selectType: string;
  table: string;
  partitions?: string;
  type: 'ALL' | 'index' | 'range' | 'ref' | 'eq_ref' | 'const' | 'system' | 'NULL';
  possibleKeys: string[];
  key: string | null;
  keyLen: string | null;
  ref: string | null;
  rows: number;
  filtered: number;
  extra: string[];
}

export interface DbaFinding {
  severity: 'critical' | 'warning' | 'info' | 'good';
  title: string;
  issue: string;
  impact: string;
  recommendation: string;
}

export interface RecommendedIndex {
  tableName: string;
  indexName: string;
  columns: string[];
  isCovering: boolean;
  ddl: string;
  estimatedSpeedup: string;
  rationale: string;
}

export interface MysqlQueryAnalysis {
  rawQuery: string;
  parsedQueryType: 'SELECT' | 'UPDATE' | 'DELETE' | 'INSERT' | 'OTHER';
  targetTables: string[];
  explainPlan: ExplainPlanStep[];
  dbaFindings: DbaFinding[];
  recommendedIndexes: RecommendedIndex[];
  rewrittenQuery?: string;
  rewriteRationale?: string;
  queryHints?: string[];
  estimatedExecutionTimeBeforeMs: number;
  estimatedExecutionTimeAfterMs: number;
  estimatedRowsScannedBefore: number;
  estimatedRowsScannedAfter: number;
}

export interface MysqlParameterTuning {
  parameterName: string;
  currentDefault: string;
  recommendedValue: string;
  unit?: string;
  dynamic: boolean; // can change without reboot
  category: 'buffer_pool' | 'redo_log' | 'connections' | 'temp_tables' | 'replication_binlog' | 'query_cache_or_logging' | 'aurora_special';
  engineSupport: 'both' | 'aurora_only' | 'rds_mysql_only';
  rationale: string;
  impact: string;
}

export interface WaitEventDiagnostic {
  eventName: string;
  category: 'CPU' | 'InnoDB Buffer' | 'Lock Contention' | 'I/O Disk' | 'Aurora Storage / Redo Log';
  description: string;
  commonCauses: string[];
  dbaFixAction: string;
  activeSessionsPercentage: number;
}

export interface AuroraVsRdsComparison {
  topic: string;
  category: 'Storage' | 'Replication' | 'High Availability' | 'Scaling' | 'Cost & Architecture';
  auroraBehavior: string;
  rdsMysqlBehavior: string;
  dbaRecommendation: string;
  badge: string;
}

export interface RdsMysqlFleetSummary {
  totalClusters: number;
  totalInstances: number;
  auroraClustersCount: number;
  rdsMysqlInstancesCount: number;
  serverlessV2ClustersCount: number;
  totalMonthlyCostUsd: number;
  totalPotentialSavingsUsd: number;
  averageReplicaLagMs: number;
  fleetBufferPoolHitRatio: number;
  instancesWithoutProxy: number;
  instancesOnOldGeneration: number; // e.g. non-Graviton
  auroraIoOptimizedCandidates: number;
}

// ─── 7. DDL & Schema Change Safety Types ─────────────────────────────────────

export type DdlAlgorithm = 'INSTANT' | 'INPLACE' | 'COPY';
export type DdlLock = 'NONE' | 'SHARED' | 'EXCLUSIVE';

export interface DdlSafetyAssessment {
  rawSql: string;
  tableName: string;
  operationType: string;
  algorithm: DdlAlgorithm;
  lock: DdlLock;
  isSafeForProduction: boolean;
  tempDiskSpaceNeededGb: number;
  estimatedDuration: string;
  replicaLagRisk: 'None (Instant)' | 'Low (< 5s)' | 'High (Lag Spike)';
  recommendedApproach: 'NATIVE_INSTANT' | 'NATIVE_INPLACE' | 'ONLINE_TOOL_GHOST';
  generatedCommand: string;
  rationale: string;
  warnings: string[];
}

// ─── 8. InnoDB Deadlock Analyzer Types ───────────────────────────────────────

export interface DeadlockTransaction {
  txNumber: number;
  threadId: number;
  activeSeconds: number;
  sqlQuery: string;
  locksHeldSummary: string;
  waitingLockSummary: string;
  targetTable: string;
  targetIndex: string;
}

export interface DeadlockAnalysis {
  tx1: DeadlockTransaction;
  tx2: DeadlockTransaction;
  deadlockCycleDescription: string;
  rootCause: string;
  applicationRemediation: string;
  databaseSchemaRemediation: string;
  isolationLevelAdvice: string;
}

// ─── 9. Emergency Processlist & Lock Blocker Types ───────────────────────────

export interface ProcesslistEntry {
  id: number;
  user: string;
  host: string;
  db: string;
  command: string;
  timeSec: number;
  state: string;
  info: string;
  isRootBlocker: boolean;
  isBlockedByMetadataLock: boolean;
  severity: 'critical' | 'warning' | 'normal';
}

export interface ProcesslistTriage {
  totalThreads: number;
  activeQueriesCount: number;
  blockedThreadsCount: number;
  longestRunningTimeSec: number;
  rootBlockerThreads: ProcesslistEntry[];
  longRunningQueries: ProcesslistEntry[];
  triageSummary: string;
  recommendedAction: string;
  emergencyKillCommands: string[];
}

// ─── 10. Metric Trends, Past vs Present & Incident Detective ─────────────────

export interface MetricDataPoint {
  timestamp: string; // e.g. "14:00"
  timeLabel: string; // e.g. "14:00:00"
  cpuPct: number;
  connections: number;
  threadsRunning: number;
  freeableMemoryGb: number;
  bufferPoolHitRatio: number;
  readIops: number;
  writeIops: number;
  activeSessionsAas: number;
  isAnomaly?: boolean;
  annotation?: string;
}

export interface MetricTrendScenario {
  id: string;
  title: string;
  category: 'High Connections & CPU' | 'Idle Connection Leak' | 'Memory Collapse (OOM)' | 'Metadata Lock Freeze';
  symptomSummary: string;
  signatureBadge: string;
  rootCause: string;
  timeRange: '1h' | '24h' | '7d';
  metrics: MetricDataPoint[];
  triageWorkflow: {
    step: number;
    title: string;
    finding: string;
    platformTool: string;
    tabTarget: string;
  }[];
  resolutionCommands: {
    title: string;
    language: 'sql' | 'bash';
    code: string;
    impact: string;
  }[];
}

// ─── 11. Fragmentation, Redundant Indexes & Undo HLL Types ───────────────────

export interface TableFragmentationInsight {
  tableName: string;
  totalSizeGb: number;
  dataLengthGb: number;
  indexLengthGb: number;
  dataFreeGb: number;
  fragmentationPct: number;
  reclaimableGb: number;
  monthlyCostWastedUsd: number;
  tempDiskNeededGb: number;
  defragCommand: string;
  rationale: string;
}

export interface RedundantIndexInsight {
  tableName: string;
  redundantIndexName: string;
  redundantColumns: string[];
  dominantIndexName: string;
  dominantColumns: string[];
  redundantIndexSizeMb: number;
  writePenaltyPct: number;
  reason: string;
  testInvisibleCommand: string;
  dropCommand: string;
}

export interface UndoLogHllInsight {
  clusterIdentifier: string;
  currentHll: number;
  hllStatus: 'HEALTHY' | 'ELEVATED' | 'CRITICAL';
  undoTablespaceSizeGb: number;
  oldestActiveTransactionSeconds: number;
  oldestTrxThreadId: number;
  oldestTrxQuery: string;
  isTruncateEnabled: boolean;
  impactDescription: string;
  remediationQuery: string;
}
