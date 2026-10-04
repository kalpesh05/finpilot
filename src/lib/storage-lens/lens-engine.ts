import {
  S3BucketInsight,
  StorageClassDistribution,
  LifecycleRuleConfig,
  StorageSimulationParams,
  StorageLensSummary,
} from './types';

export const BASELINE_TOTAL_STORAGE_TB = 0.0;
export const BASELINE_TOTAL_SPEND_USD = 0.00;
export const BASELINE_RECOVERABLE_SAVINGS_USD = 0.00;
export const BASELINE_SAVINGS_PERCENT = 0.0;
export const BASELINE_MPU_WASTE_GB = 0;
export const BASELINE_NONCURRENT_WASTE_TB = 0.0;

export const DEFAULT_LIFECYCLE_CONFIG: LifecycleRuleConfig = {
  transitionIaDays: 30,
  transitionGlacierDays: 90,
  transitionDeepArchiveDays: 180,
  expireNoncurrentVersionDays: 30,
  abortIncompleteMpuDays: 7,
};

// Default empty buckets - real S3 buckets are discovered live from AWS account
export const INITIAL_BUCKETS: S3BucketInsight[] = [];

export const STORAGE_CLASS_DISTRIBUTION: StorageClassDistribution[] = [];

export function runStorageLensSimulation(
  params: StorageSimulationParams = {},
  inputBuckets: S3BucketInsight[] = INITIAL_BUCKETS
): StorageLensSummary {
  const lifecycleConfig: LifecycleRuleConfig = {
    transitionIaDays: params.transitionIaDays !== undefined ? params.transitionIaDays : DEFAULT_LIFECYCLE_CONFIG.transitionIaDays,
    transitionGlacierDays: params.transitionGlacierDays !== undefined ? params.transitionGlacierDays : DEFAULT_LIFECYCLE_CONFIG.transitionGlacierDays,
    transitionDeepArchiveDays: params.transitionDeepArchiveDays !== undefined ? params.transitionDeepArchiveDays : DEFAULT_LIFECYCLE_CONFIG.transitionDeepArchiveDays,
    expireNoncurrentVersionDays: params.expireNoncurrentVersionDays !== undefined ? params.expireNoncurrentVersionDays : DEFAULT_LIFECYCLE_CONFIG.expireNoncurrentVersionDays,
    abortIncompleteMpuDays: params.abortIncompleteMpuDays !== undefined ? params.abortIncompleteMpuDays : DEFAULT_LIFECYCLE_CONFIG.abortIncompleteMpuDays,
  };

  const buckets = inputBuckets || [];

  if (buckets.length === 0) {
    return {
      totalBucketsCount: 0,
      totalStorageTb: 0,
      totalObjectsCount: 0,
      currentMonthlySpendUsd: 0,
      optimizedMonthlySpendUsd: 0,
      netMonthlySavingsUsd: 0,
      savingsPercentage: 0,
      annualizedSavingsUsd: 0,
      incompleteMpuWasteGb: 0,
      incompleteMpuCostUsd: 0,
      noncurrentVersionsWasteTb: 0,
      noncurrentVersionsCostUsd: 0,
      storageClassDistribution: [],
      buckets: [],
      lifecycleConfig,
      terraformLifecycleSnippet: '# No buckets detected in active AWS account',
      terraformIntelligentTieringSnippet: '# No buckets detected in active AWS account',
      cliLifecycleCommand: '# No buckets detected in active AWS account',
    };
  }

  const totalStorageTb = Number(buckets.reduce((acc, b) => acc + b.totalStorageTb, 0).toFixed(2));
  const currentMonthlySpendUsd = Number(buckets.reduce((acc, b) => acc + b.currentMonthlySpendUsd, 0).toFixed(2));
  const netMonthlySavingsUsd = Number(buckets.reduce((acc, b) => acc + b.monthlySavingsUsd, 0).toFixed(2));
  const optimizedMonthlySpendUsd = Number((currentMonthlySpendUsd - netMonthlySavingsUsd).toFixed(2));
  const savingsPercentage = currentMonthlySpendUsd > 0 ? Number(((netMonthlySavingsUsd / currentMonthlySpendUsd) * 100).toFixed(1)) : 0;
  const annualizedSavingsUsd = Number((netMonthlySavingsUsd * 12).toFixed(2));

  const incompleteMpuWasteGb = buckets.reduce((acc, b) => acc + b.incompleteMpuWasteGb, 0);
  const incompleteMpuCostUsd = Number(buckets.reduce((acc, b) => acc + b.incompleteMpuCostUsd, 0).toFixed(2));
  const noncurrentVersionsWasteTb = Number(buckets.reduce((acc, b) => acc + b.noncurrentVersionsTb, 0).toFixed(2));
  const noncurrentVersionsCostUsd = Number(buckets.reduce((acc, b) => acc + b.noncurrentVersionsCostUsd, 0).toFixed(2));

  const firstBucketName = buckets[0]?.bucketName || 'my-bucket';

  return {
    totalBucketsCount: buckets.length,
    totalStorageTb,
    totalObjectsCount: buckets.reduce((acc, b) => acc + b.totalObjectsCount, 0),
    currentMonthlySpendUsd,
    optimizedMonthlySpendUsd,
    netMonthlySavingsUsd,
    savingsPercentage,
    annualizedSavingsUsd,
    incompleteMpuWasteGb,
    incompleteMpuCostUsd,
    noncurrentVersionsWasteTb,
    noncurrentVersionsCostUsd,
    storageClassDistribution: STORAGE_CLASS_DISTRIBUTION,
    buckets,
    lifecycleConfig,
    terraformLifecycleSnippet: generateTerraformLifecycleRules(lifecycleConfig, firstBucketName),
    terraformIntelligentTieringSnippet: generateTerraformIntelligentTiering(firstBucketName),
    cliLifecycleCommand: generateCliLifecycleCommand(firstBucketName),
  };
}

export function generateTerraformLifecycleRules(config: LifecycleRuleConfig, bucketName: string = 'my-bucket'): string {
  return `# Production AWS S3 Lifecycle Configuration with MPU Abort & Dual Transitions
resource "aws_s3_bucket_lifecycle_configuration" "optimized_lifecycle" {
  bucket = "${bucketName}"

  rule {
    id     = "finops-intelligent-transitions"
    status = "Enabled"

    filter {}

    transition {
      days          = ${config.transitionIaDays}
      storage_class = "STANDARD_IA"
    }

    transition {
      days          = ${config.transitionGlacierDays}
      storage_class = "GLACIER_IR"
    }

    transition {
      days          = ${config.transitionDeepArchiveDays}
      storage_class = "DEEP_ARCHIVE"
    }

    noncurrent_version_expiration {
      noncurrent_days = ${config.expireNoncurrentVersionDays}
    }

    abort_incomplete_multipart_upload {
      days_after_initiation = ${config.abortIncompleteMpuDays}
    }
  }
}`;
}

export function generateTerraformIntelligentTiering(bucketName: string = 'my-bucket'): string {
  return `# S3 Intelligent-Tiering Configuration
resource "aws_s3_bucket_intelligent_tiering_configuration" "entire_bucket" {
  bucket = "${bucketName}"
  name   = "EntireBucketAutoTiering"
  status = "Enabled"

  tiering {
    access_tier = "ARCHIVE_ACCESS"
    days        = 90
  }

  tiering {
    access_tier = "DEEP_ARCHIVE_ACCESS"
    days        = 180
  }
}`;
}

export function generateCliLifecycleCommand(bucketName: string = 'my-bucket'): string {
  return `aws s3api put-bucket-lifecycle-configuration \\
  --bucket ${bucketName} \\
  --lifecycle-configuration file://lifecycle-policy.json`;
}
