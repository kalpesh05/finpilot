export type WasteCategory =
  | 'ebs_volume'
  | 'elastic_ip'
  | 'ebs_snapshot'
  | 'load_balancer'
  | 'security_group'
  | 'log_group'
  | 'rds_proxy'
  | 'nat_gateway'
  | 'dynamodb_table'
  | 'elasticache_cluster'
  | 'rds_instance';

export type WasteRiskLevel = 'safe' | 'low' | 'medium';

export interface EvidenceProof {
  signalsVerified: string[];
  daysInactive: number;
  confidencePercent: number;
  dependencyCheck: string;
  monthlyCostLeakUsd: number;
  preDeletionSafetyHold: string;
}

export interface CloudWasteItem {
  id: string;
  resourceId: string;
  resourceType: WasteCategory;
  resourceName: string;
  region: string;
  status: string;
  ageDays: number;
  sizeGb?: number;
  monthlyWasteCostUsd: number;
  annualWasteCostUsd: number;
  detectionReason: string;
  riskLevel: WasteRiskLevel;
  preDeletionBackupCommand: string;
  cliDeleteCommand: string;
  terraformSnippet: string;
  rollbackCommand: string;
  tags: Record<string, string>;
  evidenceProof?: EvidenceProof;
}

export interface CleanupPolicy {
  id: string;
  name: string;
  environment: 'development' | 'staging' | 'production';
  targetType: WasteCategory | 'all';
  maxAgeDays: number;
  requireSnapshot: boolean;
  autoTagDaysBeforeDelete: number;
  enabled: boolean;
}

export interface CleanupScanSummary {
  tenantId: string;
  scannedAt: string;
  totalWasteItems: number;
  totalMonthlyWasteUsd: number;
  totalAnnualWasteUsd: number;
  wasteCountByType: Record<WasteCategory, number>;
  wasteCostByType: Record<WasteCategory, number>;
  items: CloudWasteItem[];
  policies: CleanupPolicy[];
}

export interface CleanupExecutionResult {
  success: boolean;
  action: 'dry_run' | 'simulate_cleanup';
  itemsTargeted: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  auditLogId: string;
  timestamp: string;
  batchScript: string;
  safetyGuarantee: string;
}
