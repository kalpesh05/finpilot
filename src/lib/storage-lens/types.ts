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
  noncurrentVersionsTb: number;
  noncurrentVersionsCostUsd: number;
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
  totalStorageTb: number;
  totalObjectsCount: number;
  currentMonthlySpendUsd: number;
  optimizedMonthlySpendUsd: number;
  netMonthlySavingsUsd: number;
  savingsPercentage: number;
  annualizedSavingsUsd: number;
  incompleteMpuWasteGb: number;
  incompleteMpuCostUsd: number;
  noncurrentVersionsWasteTb: number;
  noncurrentVersionsCostUsd: number;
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
