export interface SystemMemoryInfo {
  rssMb: number;
  heapTotalMb: number;
  heapUsedMb: number;
  externalMb: number;
  heapUsedPercentage: number;
}

export interface SystemTelemetry {
  nodeVersion: string;
  platform: string;
  arch: string;
  pid: number;
  uptimeSeconds: number;
  formattedUptime: string;
  memory: SystemMemoryInfo;
  cpuCount: number;
  environment: string;
  activeHttpPort: number;
  serverStatus: 'healthy' | 'degraded' | 'maintenance';
}

export interface TableRowStats {
  tableName: string;
  rowCount: number;
  category: 'core' | 'billing' | 'monitoring' | 'security' | 'intelligence';
}

export interface DatabaseHealth {
  databaseType: 'SQLite 3 (WAL Mode)';
  filePath: string;
  fileSizeBytes: number;
  fileSizeMb: number;
  pageSizeBytes: number;
  pageCount: number;
  journalMode: string;
  integrityStatus: string;
  tableStats: TableRowStats[];
  totalRecordsCount: number;
  lastVacuumTimestamp: string;
  walCheckpointStatus: string;
}

export interface DatabaseOperationResult {
  operation: 'vacuum' | 'wal_checkpoint' | 'integrity_check' | 'reindex';
  success: boolean;
  executionTimeMs: number;
  details: string;
  bytesReclaimedMb?: number;
  timestamp: string;
}

export interface DeadLetterMessage {
  id: string;
  eventType: 'cost_spike' | 'budget_alarm' | 'drift_detected' | 'policy_violation' | 'digest_dispatch';
  channelType: 'slack' | 'pagerduty' | 'teams' | 'discord' | 'webhook';
  destinationUrl: string;
  payloadSummary: string;
  retryCount: number;
  maxRetries: number;
  lastError: string;
  httpStatus?: number;
  failedAt: string;
  status: 'pending_retry' | 'retrying' | 'resolved' | 'abandoned';
}

export interface PrismaMigrationRecord {
  id: string;
  migrationName: string;
  checksum: string;
  appliedAt: string;
  executionTimeMs: number;
  status: 'APPLIED_HEALTHY' | 'PENDING' | 'ROLLED_BACK';
}

export interface EnvVariableCheck {
  key: string;
  isSet: boolean;
  maskedValue: string;
  required: boolean;
  description: string;
  status: 'configured' | 'missing' | 'optional_empty';
}

export interface PlatformAuditItem {
  id: string;
  timestamp: string;
  actorEmail: string;
  action: string;
  resource: string;
  ipAddress: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
}

export interface UserDirectoryItem {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'finops_lead' | 'viewer';
  tenantId: string;
  tenantName: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string;
  lastActiveAt: string;
  lastIpAddress: string;
  actionsCount: number;
  connectedAccountsCount: number;
}

export interface UserActivityItem {
  id: string;
  timestamp: string;
  actorEmail: string;
  actorName: string;
  action: string;
  actionCategory: 'auth' | 'remediation' | 'governance' | 'ai' | 'account' | 'settings';
  resource: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
  ipAddress: string;
  details?: string;
}

export interface UserDirectoryMetrics {
  totalUsers: number;
  activeUsers: number;
  adminCount: number;
  finopsLeadCount: number;
  viewerCount: number;
  totalTenants: number;
  activeTodayCount: number;
  actionsLast24hCount: number;
}

export interface AdminConsoleSummary {
  telemetry: SystemTelemetry;
  database: DatabaseHealth;
  dlq: DeadLetterMessage[];
  pendingDlqCount: number;
  migrations: PrismaMigrationRecord[];
  envChecks: EnvVariableCheck[];
  recentAuditLogs: PlatformAuditItem[];
  users: UserDirectoryItem[];
  userMetrics: UserDirectoryMetrics;
  userActivities: UserActivityItem[];
}

