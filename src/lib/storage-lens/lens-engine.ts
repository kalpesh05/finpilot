import {
  S3StorageClass,
  S3BucketInsight,
  StorageClassDistribution,
  LifecycleRuleConfig,
  StorageLensSummary,
  StorageSimulationParams,
} from './types';

export const BASELINE_TOTAL_STORAGE_TB = 142.8;
export const BASELINE_TOTAL_SPEND_USD = 3284.50;
export const BASELINE_RECOVERABLE_SAVINGS_USD = 1428.60;
export const BASELINE_MPU_WASTE_GB = 5800.0;
export const BASELINE_NONCURRENT_WASTE_TB = 18.4;

export const DEFAULT_LIFECYCLE_CONFIG: LifecycleRuleConfig = {
  transitionIaDays: 30,
  transitionGlacierDays: 90,
  transitionDeepArchiveDays: 180,
  expireNoncurrentVersionDays: 30,
  abortIncompleteMpuDays: 7,
};

export const INITIAL_BUCKETS: S3BucketInsight[] = [
  {
    bucketName: 'prod-data-lake-raw-telemetry',
    region: 'us-east-1',
    awsAccountId: '111122223333',
    totalStorageTb: 48.2,
    totalObjectsCount: 4820000,
    currentMonthlySpendUsd: 1108.60,
    optimizedMonthlySpendUsd: 528.20,
    monthlySavingsUsd: 580.40,
    savingsPercent: 52.4,
    standardStorageTb: 48.2,
    infrequentAccessTb: 0.0,
    glacierInstantTb: 0.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 1200,
    incompleteMpuCostUsd: 27.60,
    noncurrentVersionsTb: 4.8,
    noncurrentVersionsCostUsd: 110.40,
    hasLifecyclePolicy: false,
    hasMpuAbortRule: false,
    recommendedTier: 'GLACIER_IR',
    primaryOptimizationAction: 'Transition raw telemetry older than 90 days to S3 Glacier Instant Retrieval',
    remediationSnippet: 'aws s3api put-bucket-lifecycle-configuration --bucket prod-data-lake-raw-telemetry --lifecycle-configuration file://lifecycle.json',
  },
  {
    bucketName: 'prod-customer-documents-v2',
    region: 'us-east-1',
    awsAccountId: '111122223333',
    totalStorageTb: 28.5,
    totalObjectsCount: 3150000,
    currentMonthlySpendUsd: 655.50,
    optimizedMonthlySpendUsd: 512.90,
    monthlySavingsUsd: 142.60,
    savingsPercent: 21.8,
    standardStorageTb: 22.3,
    infrequentAccessTb: 6.2,
    glacierInstantTb: 0.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 450,
    incompleteMpuCostUsd: 10.35,
    noncurrentVersionsTb: 6.2,
    noncurrentVersionsCostUsd: 142.60,
    hasLifecyclePolicy: true,
    hasMpuAbortRule: false,
    recommendedTier: 'STANDARD_IA',
    primaryOptimizationAction: 'Expire superseded noncurrent object versions older than 30 days',
    remediationSnippet: 'aws s3api put-bucket-lifecycle-configuration --bucket prod-customer-documents-v2 --lifecycle-configuration file://versioning-lifecycle.json',
  },
  {
    bucketName: 'analytics-emr-scratch-exports',
    region: 'us-east-1',
    awsAccountId: '444455556666',
    totalStorageTb: 19.4,
    totalObjectsCount: 1420000,
    currentMonthlySpendUsd: 446.20,
    optimizedMonthlySpendUsd: 368.00,
    monthlySavingsUsd: 78.20,
    savingsPercent: 17.5,
    standardStorageTb: 16.0,
    infrequentAccessTb: 3.4,
    glacierInstantTb: 0.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 3400,
    incompleteMpuCostUsd: 78.20,
    noncurrentVersionsTb: 0.0,
    noncurrentVersionsCostUsd: 0.0,
    hasLifecyclePolicy: false,
    hasMpuAbortRule: false,
    recommendedTier: 'STANDARD',
    primaryOptimizationAction: 'Configure 7-day AbortIncompleteMultipartUpload rule to purge 3.4 TB in ghost chunks',
    remediationSnippet: 'aws s3api put-bucket-lifecycle-configuration --bucket analytics-emr-scratch-exports --lifecycle-configuration file://mpu-abort.json',
  },
  {
    bucketName: 'db-backups-daily-snapshots',
    region: 'us-east-1',
    awsAccountId: '111122223333',
    totalStorageTb: 22.0,
    totalObjectsCount: 650000,
    currentMonthlySpendUsd: 506.00,
    optimizedMonthlySpendUsd: 126.00,
    monthlySavingsUsd: 380.00,
    savingsPercent: 75.1,
    standardStorageTb: 22.0,
    infrequentAccessTb: 0.0,
    glacierInstantTb: 0.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 150,
    incompleteMpuCostUsd: 3.45,
    noncurrentVersionsTb: 3.2,
    noncurrentVersionsCostUsd: 73.60,
    hasLifecyclePolicy: false,
    hasMpuAbortRule: false,
    recommendedTier: 'DEEP_ARCHIVE',
    primaryOptimizationAction: 'Transition database dumps older than 14 days to Glacier Deep Archive ($0.00099/GB)',
    remediationSnippet: 'aws s3api put-bucket-lifecycle-configuration --bucket db-backups-daily-snapshots --lifecycle-configuration file://backup-lifecycle.json',
  },
  {
    bucketName: 'frontend-static-assets-cdn',
    region: 'us-east-1',
    awsAccountId: '222233334444',
    totalStorageTb: 6.5,
    totalObjectsCount: 890000,
    currentMonthlySpendUsd: 149.60,
    optimizedMonthlySpendUsd: 137.60,
    monthlySavingsUsd: 12.00,
    savingsPercent: 8.0,
    standardStorageTb: 4.5,
    infrequentAccessTb: 2.0,
    glacierInstantTb: 0.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 50,
    incompleteMpuCostUsd: 1.15,
    noncurrentVersionsTb: 0.5,
    noncurrentVersionsCostUsd: 11.50,
    hasLifecyclePolicy: true,
    hasMpuAbortRule: true,
    recommendedTier: 'INTELLIGENT_TIERING',
    primaryOptimizationAction: 'Enable S3 Intelligent-Tiering to auto-classify dynamic web assets without retrieval fees',
    remediationSnippet: 'aws s3api put-bucket-intelligent-tiering-configuration --bucket frontend-static-assets-cdn --id EntireBucket --intelligent-tiering-configuration file://tiering.json',
  },
  {
    bucketName: 'security-cloudtrail-vpc-logs',
    region: 'us-east-1',
    awsAccountId: '555566667777',
    totalStorageTb: 12.4,
    totalObjectsCount: 2450000,
    currentMonthlySpendUsd: 285.20,
    optimizedMonthlySpendUsd: 135.20,
    monthlySavingsUsd: 150.00,
    savingsPercent: 52.6,
    standardStorageTb: 3.4,
    infrequentAccessTb: 4.0,
    glacierInstantTb: 5.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 250,
    incompleteMpuCostUsd: 5.75,
    noncurrentVersionsTb: 1.8,
    noncurrentVersionsCostUsd: 41.40,
    hasLifecyclePolicy: true,
    hasMpuAbortRule: false,
    recommendedTier: 'DEEP_ARCHIVE',
    primaryOptimizationAction: 'Transition compliance logs older than 180 days to Deep Archive; expire at 730 days',
    remediationSnippet: 'aws s3api put-bucket-lifecycle-configuration --bucket security-cloudtrail-vpc-logs --lifecycle-configuration file://logs-lifecycle.json',
  },
  {
    bucketName: 'staging-test-artifacts-ephemeral',
    region: 'us-east-1',
    awsAccountId: '333344445555',
    totalStorageTb: 3.8,
    totalObjectsCount: 520000,
    currentMonthlySpendUsd: 87.40,
    optimizedMonthlySpendUsd: 22.00,
    monthlySavingsUsd: 65.40,
    savingsPercent: 74.8,
    standardStorageTb: 3.8,
    infrequentAccessTb: 0.0,
    glacierInstantTb: 0.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 280,
    incompleteMpuCostUsd: 6.44,
    noncurrentVersionsTb: 1.2,
    noncurrentVersionsCostUsd: 27.60,
    hasLifecyclePolicy: false,
    hasMpuAbortRule: false,
    recommendedTier: 'STANDARD',
    primaryOptimizationAction: 'Add 14-day absolute expiration lifecycle rule to purge ephemeral test artifacts',
    remediationSnippet: 'aws s3api put-bucket-lifecycle-configuration --bucket staging-test-artifacts-ephemeral --lifecycle-configuration file://ephemeral-lifecycle.json',
  },
  {
    bucketName: 'ml-model-checkpoints-us-east-1',
    region: 'us-east-1',
    awsAccountId: '333344445555',
    totalStorageTb: 2.0,
    totalObjectsCount: 350000,
    currentMonthlySpendUsd: 46.00,
    optimizedMonthlySpendUsd: 26.00,
    monthlySavingsUsd: 20.00,
    savingsPercent: 43.5,
    standardStorageTb: 2.0,
    infrequentAccessTb: 0.0,
    glacierInstantTb: 0.0,
    deepArchiveTb: 0.0,
    incompleteMpuWasteGb: 70,
    incompleteMpuCostUsd: 1.61,
    noncurrentVersionsTb: 0.7,
    noncurrentVersionsCostUsd: 16.10,
    hasLifecyclePolicy: false,
    hasMpuAbortRule: false,
    recommendedTier: 'STANDARD_IA',
    primaryOptimizationAction: 'Transition weights older than 30 days to Standard-IA ($0.0125/GB)',
    remediationSnippet: 'aws s3api put-bucket-lifecycle-configuration --bucket ml-model-checkpoints-us-east-1 --lifecycle-configuration file://ml-lifecycle.json',
  },
];

export const STORAGE_CLASS_DISTRIBUTION: StorageClassDistribution[] = [
  {
    storageClass: 'STANDARD',
    label: 'S3 Standard',
    volumeTb: 97.8,
    percentage: 68.5,
    ratePerGbUsd: 0.023,
    monthlyCostUsd: 2249.40,
  },
  {
    storageClass: 'STANDARD_IA',
    label: 'Standard - Infrequent Access',
    volumeTb: 20.3,
    percentage: 14.2,
    ratePerGbUsd: 0.0125,
    monthlyCostUsd: 253.75,
  },
  {
    storageClass: 'GLACIER_IR',
    label: 'Glacier Instant Retrieval',
    volumeTb: 14.0,
    percentage: 9.8,
    ratePerGbUsd: 0.004,
    monthlyCostUsd: 56.00,
  },
  {
    storageClass: 'DEEP_ARCHIVE',
    label: 'Glacier Deep Archive',
    volumeTb: 5.0,
    percentage: 3.5,
    ratePerGbUsd: 0.00099,
    monthlyCostUsd: 4.95,
  },
  {
    storageClass: 'ONEZONE_IA',
    label: 'Incomplete MPU & Version Waste',
    volumeTb: 5.7,
    percentage: 4.0,
    ratePerGbUsd: 0.023,
    monthlyCostUsd: 131.10,
  },
];

function formatBytesHuman(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  if (bytes < 1024 ** 4) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  return `${(bytes / 1024 ** 4).toFixed(2)} TB`;
}

export function runStorageLensSimulation(
  params: StorageSimulationParams = {},
  inputBuckets?: S3BucketInsight[]
): StorageLensSummary {
  const lifecycleConfig: LifecycleRuleConfig = {
    transitionIaDays: params.transitionIaDays !== undefined ? params.transitionIaDays : DEFAULT_LIFECYCLE_CONFIG.transitionIaDays,
    transitionGlacierDays: params.transitionGlacierDays !== undefined ? params.transitionGlacierDays : DEFAULT_LIFECYCLE_CONFIG.transitionGlacierDays,
    transitionDeepArchiveDays: params.transitionDeepArchiveDays !== undefined ? params.transitionDeepArchiveDays : DEFAULT_LIFECYCLE_CONFIG.transitionDeepArchiveDays,
    expireNoncurrentVersionDays: params.expireNoncurrentVersionDays !== undefined ? params.expireNoncurrentVersionDays : DEFAULT_LIFECYCLE_CONFIG.expireNoncurrentVersionDays,
    abortIncompleteMpuDays: params.abortIncompleteMpuDays !== undefined ? params.abortIncompleteMpuDays : DEFAULT_LIFECYCLE_CONFIG.abortIncompleteMpuDays,
  };

  const isCustom = inputBuckets !== undefined;
  const buckets = isCustom ? inputBuckets : INITIAL_BUCKETS;

  // Dynamic multiplier based on user simulation sliders:
  // Aggressive transition (e.g. 15 days vs 30 days) yields slightly higher savings
  const iaSliderFactor = 30 / (lifecycleConfig.transitionIaDays || 1);
  const glacierSliderFactor = 90 / (lifecycleConfig.transitionGlacierDays || 1);
  const mpuSliderFactor = 7 / (lifecycleConfig.abortIncompleteMpuDays || 1);

  // Normalize factor around 1.0
  const combinedFactor = Math.min(1.25, Math.max(0.75, (iaSliderFactor * 0.3 + glacierSliderFactor * 0.4 + mpuSliderFactor * 0.3)));

  const totalStorageBytes = isCustom
    ? buckets.reduce((acc, b) => acc + (b.totalStorageBytes ?? Math.round((b.totalStorageTb || 0) * 1024 ** 4)), 0)
    : Math.round(BASELINE_TOTAL_STORAGE_TB * 1024 ** 4);
  const totalStorageGb = Number((totalStorageBytes / 1024 ** 3).toFixed(2));
  const totalStorageTb = isCustom ? Number((totalStorageBytes / 1024 ** 4).toFixed(3)) : BASELINE_TOTAL_STORAGE_TB;
  const formattedTotalStorage = isCustom ? formatBytesHuman(totalStorageBytes) : `${BASELINE_TOTAL_STORAGE_TB} TB`;
  const emptyBucketsCount = buckets.filter(
    (b) => b.isEmpty || ((b.totalStorageBytes ?? b.totalStorageTb) <= 0 && b.totalObjectsCount === 0)
  ).length;

  const currentMonthlySpendUsd = isCustom ? Number(buckets.reduce((acc, b) => acc + b.currentMonthlySpendUsd, 0).toFixed(2)) : BASELINE_TOTAL_SPEND_USD;
  const rawSavings = isCustom ? buckets.reduce((acc, b) => acc + b.monthlySavingsUsd, 0) : BASELINE_RECOVERABLE_SAVINGS_USD;
  const netMonthlySavingsUsd = Number(Math.min(currentMonthlySpendUsd, rawSavings * combinedFactor).toFixed(2));
  const optimizedMonthlySpendUsd = Number(Math.max(0, currentMonthlySpendUsd - netMonthlySavingsUsd).toFixed(2));
  const savingsPercentage = currentMonthlySpendUsd > 0 ? Number(((netMonthlySavingsUsd / currentMonthlySpendUsd) * 100).toFixed(1)) : 0;
  const annualizedSavingsUsd = Number((netMonthlySavingsUsd * 12).toFixed(2));

  const incompleteMpuWasteGb = isCustom ? Number(buckets.reduce((acc, b) => acc + b.incompleteMpuWasteGb, 0).toFixed(2)) : BASELINE_MPU_WASTE_GB;
  const incompleteMpuCostUsd = isCustom ? Number(buckets.reduce((acc, b) => acc + b.incompleteMpuCostUsd, 0).toFixed(2)) : 133.40;
  const totalIncompleteMpuCount = isCustom ? buckets.reduce((acc, b) => acc + (b.incompleteMpuCount || 0), 0) : 412;
  const noncurrentVersionsWasteTb = isCustom ? Number(buckets.reduce((acc, b) => acc + b.noncurrentVersionsTb, 0).toFixed(4)) : BASELINE_NONCURRENT_WASTE_TB;
  const noncurrentVersionsCostUsd = isCustom ? Number(buckets.reduce((acc, b) => acc + b.noncurrentVersionsCostUsd, 0).toFixed(2)) : 423.20;

  const totalWasteBytes = Math.round(incompleteMpuWasteGb * 1024 ** 3 + noncurrentVersionsWasteTb * 1024 ** 4);
  const formattedTotalWaste = isCustom ? formatBytesHuman(totalWasteBytes) : '24.2 TB';

  // Compute dynamic Storage Class Distribution when using live custom buckets
  const storageClassDistribution: StorageClassDistribution[] = isCustom
    ? (() => {
        const stdBytes = Math.max(0, totalStorageBytes);
        const wasteBytes = totalWasteBytes;
        const grandTotalBytes = Math.max(1, stdBytes + wasteBytes);
        const stdPct = Number(((stdBytes / grandTotalBytes) * 100).toFixed(1));
        const wastePct = Number(Math.max(0, 100 - stdPct).toFixed(1));
        return [
          {
            storageClass: 'STANDARD',
            label: 'S3 Standard',
            volumeTb: Number((stdBytes / 1024 ** 4).toFixed(3)),
            volumeGb: Number((stdBytes / 1024 ** 3).toFixed(2)),
            formattedVolume: formatBytesHuman(stdBytes),
            percentage: stdPct,
            ratePerGbUsd: 0.025,
            monthlyCostUsd: Number(Math.max(0, currentMonthlySpendUsd - incompleteMpuCostUsd - noncurrentVersionsCostUsd).toFixed(2)),
          },
          {
            storageClass: 'STANDARD_IA',
            label: 'Standard - Infrequent Access',
            volumeTb: 0,
            volumeGb: 0,
            formattedVolume: '0 B',
            percentage: 0,
            ratePerGbUsd: 0.0125,
            monthlyCostUsd: 0,
          },
          {
            storageClass: 'GLACIER_IR',
            label: 'Glacier Instant Retrieval',
            volumeTb: 0,
            volumeGb: 0,
            formattedVolume: '0 B',
            percentage: 0,
            ratePerGbUsd: 0.004,
            monthlyCostUsd: 0,
          },
          {
            storageClass: 'DEEP_ARCHIVE',
            label: 'Glacier Deep Archive',
            volumeTb: 0,
            volumeGb: 0,
            formattedVolume: '0 B',
            percentage: 0,
            ratePerGbUsd: 0.00099,
            monthlyCostUsd: 0,
          },
          {
            storageClass: 'ONEZONE_IA',
            label: 'Incomplete MPU & Version Waste',
            volumeTb: Number((wasteBytes / 1024 ** 4).toFixed(4)),
            volumeGb: Number((wasteBytes / 1024 ** 3).toFixed(2)),
            formattedVolume: formatBytesHuman(wasteBytes),
            percentage: wastePct,
            ratePerGbUsd: 0.025,
            monthlyCostUsd: Number((incompleteMpuCostUsd + noncurrentVersionsCostUsd).toFixed(2)),
          },
        ];
      })()
    : STORAGE_CLASS_DISTRIBUTION;

  const firstBucket = buckets[0]?.bucketName || 'prod-data-lake-raw-telemetry';
  const terraformLifecycleSnippet = generateTerraformLifecycleRules(lifecycleConfig, firstBucket);
  const terraformIntelligentTieringSnippet = generateTerraformIntelligentTiering(firstBucket);
  const cliLifecycleCommand = generateCliLifecycleCommand(firstBucket);

  return {
    totalBucketsCount: buckets.length,
    emptyBucketsCount,
    totalStorageTb,
    totalStorageGb,
    totalStorageBytes,
    formattedTotalStorage,
    totalObjectsCount: isCustom ? buckets.reduce((acc, b) => acc + b.totalObjectsCount, 0) : 14250000,
    currentMonthlySpendUsd,
    optimizedMonthlySpendUsd,
    netMonthlySavingsUsd,
    savingsPercentage,
    annualizedSavingsUsd,
    incompleteMpuWasteGb,
    incompleteMpuCostUsd,
    totalIncompleteMpuCount,
    noncurrentVersionsWasteTb,
    noncurrentVersionsCostUsd,
    formattedTotalWaste,
    storageClassDistribution,
    buckets,
    lifecycleConfig,
    terraformLifecycleSnippet,
    terraformIntelligentTieringSnippet,
    cliLifecycleCommand,
  };
}

// ─── Declarative Terraform Generators ─────────────────────────────────────────
export function generateTerraformLifecycleRules(config: LifecycleRuleConfig, bucketName: string = 'prod-data-lake-raw-telemetry'): string {
  return `# Production AWS S3 Lifecycle Configuration with MPU Abort & Dual Transitions
resource "aws_s3_bucket_lifecycle_configuration" "optimized_lifecycle" {
  bucket = "${bucketName}"

  rule {
    id     = "finpilot-cold-storage-transitions"
    status = "Enabled"

    # Step 1: Transition to Standard-IA after ${config.transitionIaDays} days ($0.0125/GB)
    transition {
      days          = ${config.transitionIaDays}
      storage_class = "STANDARD_IA"
    }

    # Step 2: Transition to Glacier Instant Retrieval after ${config.transitionGlacierDays} days ($0.004/GB)
    transition {
      days          = ${config.transitionGlacierDays}
      storage_class = "GLACIER_IR"
    }

    # Step 3: Transition long-term archives to Glacier Deep Archive after ${config.transitionDeepArchiveDays} days ($0.00099/GB)
    transition {
      days          = ${config.transitionDeepArchiveDays}
      storage_class = "DEEP_ARCHIVE"
    }

    # Expire superseded noncurrent object versions after ${config.expireNoncurrentVersionDays} days
    noncurrent_version_expiration {
      noncurrent_days = ${config.expireNoncurrentVersionDays}
    }

    # CRITICAL: Clean up ghost incomplete multipart uploads after ${config.abortIncompleteMpuDays} days
    abort_incomplete_multipart_upload {
      days_after_initiation = ${config.abortIncompleteMpuDays}
    }
  }
}`;
}

export function generateTerraformIntelligentTiering(bucketName: string = 'frontend-static-assets-cdn'): string {
  return `# S3 Intelligent-Tiering Configuration (Zero Retrieval Fees)
resource "aws_s3_bucket_intelligent_tiering_configuration" "entire_bucket" {
  bucket = "${bucketName}"
  name   = "EntireBucketAutomatedTiering"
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

export function generateCliLifecycleCommand(bucketName: string = 'prod-data-lake-raw-telemetry'): string {
  return `aws s3api put-bucket-lifecycle-configuration \\
  --bucket ${bucketName} \\
  --lifecycle-configuration file://s3-lifecycle-policy.json`;
}
