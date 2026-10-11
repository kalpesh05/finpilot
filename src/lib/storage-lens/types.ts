export type S3StorageClass =
  | 'STANDARD'
  | 'STANDARD_IA'
  | 'ONEZONE_IA'
  | 'INTELLIGENT_TIERING'
  | 'GLACIER_IR'
  | 'GLACIER_FLEXIBLE'
  | 'DEEP_ARCHIVE';

export interface S3BucketInsight {
  bucketName: string;
  region: string;
  awsAccountId: string;
  totalStorageTb: number;
  totalStorageGb?: number;
  totalStorageBytes?: number;
  formattedSize?: string;
  totalObjectsCount: number;
  currentMonthlySpendUsd: number;
  optimizedMonthlySpendUsd: number;
  monthlySavingsUsd: number;
  savingsPercent: number;
  standardStorageTb: number;
  infrequentAccessTb: number;
  glacierInstantTb: number;
  deepArchiveTb: number;
  incompleteMpuWasteGb: number;
  incompleteMpuCostUsd: number;
  incompleteMpuCount?: number;
  noncurrentVersionsTb: number;
  noncurrentVersionsCostUsd: number;
  versioningStatus?: 'Enabled' | 'Suspended' | 'Disabled';
  isEmpty?: boolean;
  hasLifecyclePolicy: boolean;
  hasMpuAbortRule: boolean;
  recommendedTier: S3StorageClass;
  primaryOptimizationAction: string;
  remediationSnippet: string;
}

export interface StorageClassDistribution {
  storageClass: S3StorageClass;
  label: string;
  volumeTb: number;
  volumeGb?: number;
  formattedVolume?: string;
  percentage: number;
  ratePerGbUsd: number;
  monthlyCostUsd: number;
}

export interface LifecycleRuleConfig {
  transitionIaDays: number;
  transitionGlacierDays: number;
  transitionDeepArchiveDays: number;
  expireNoncurrentVersionDays: number;
  abortIncompleteMpuDays: number;
}

export interface StorageLensSummary {
  totalBucketsCount: number;
  emptyBucketsCount?: number;
  totalStorageTb: number;
  totalStorageGb?: number;
  totalStorageBytes?: number;
  formattedTotalStorage?: string;
  totalObjectsCount: number;
  currentMonthlySpendUsd: number;
  optimizedMonthlySpendUsd: number;
  netMonthlySavingsUsd: number;
  savingsPercentage: number;
  annualizedSavingsUsd: number;
  incompleteMpuWasteGb: number;
  incompleteMpuCostUsd: number;
  totalIncompleteMpuCount?: number;
  noncurrentVersionsWasteTb: number;
  noncurrentVersionsCostUsd: number;
  formattedTotalWaste?: string;
  storageClassDistribution: StorageClassDistribution[];
  buckets: S3BucketInsight[];
  lifecycleConfig: LifecycleRuleConfig;
  terraformLifecycleSnippet: string;
  terraformIntelligentTieringSnippet: string;
  cliLifecycleCommand: string;
}

export interface StorageSimulationParams {
  transitionIaDays?: number;
  transitionGlacierDays?: number;
  transitionDeepArchiveDays?: number;
  expireNoncurrentVersionDays?: number;
  abortIncompleteMpuDays?: number;
}
