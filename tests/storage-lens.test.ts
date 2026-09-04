import {
  runStorageLensSimulation,
  generateTerraformLifecycleRules,
  generateTerraformIntelligentTiering,
  generateCliLifecycleCommand,
  BASELINE_TOTAL_STORAGE_TB,
  BASELINE_TOTAL_SPEND_USD,
  BASELINE_RECOVERABLE_SAVINGS_USD,
  BASELINE_MPU_WASTE_GB,
  BASELINE_NONCURRENT_WASTE_TB,
  INITIAL_BUCKETS,
  STORAGE_CLASS_DISTRIBUTION,
} from '../src/lib/storage-lens/lens-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runStorageLensTests() {
  console.log('  🧪 Running S3 Storage Class Analysis & Lifecycle Autopilot Tests...');

  // 1. Validate Baseline Storage Totals & Spend Figures
  assert(BASELINE_TOTAL_STORAGE_TB === 142.8, `Expected 142.8 TB storage, got ${BASELINE_TOTAL_STORAGE_TB}`);
  assert(BASELINE_TOTAL_SPEND_USD === 3284.50, `Expected $3,284.50 spend, got ${BASELINE_TOTAL_SPEND_USD}`);
  assert(BASELINE_RECOVERABLE_SAVINGS_USD === 1428.60, `Expected $1,428.60 savings, got ${BASELINE_RECOVERABLE_SAVINGS_USD}`);
  assert(BASELINE_MPU_WASTE_GB === 5800.0, `Expected 5,800 GB MPU waste, got ${BASELINE_MPU_WASTE_GB}`);
  assert(BASELINE_NONCURRENT_WASTE_TB === 18.4, `Expected 18.4 TB noncurrent version waste, got ${BASELINE_NONCURRENT_WASTE_TB}`);

  const defaultSummary = runStorageLensSimulation();
  assert(defaultSummary.totalBucketsCount === 8, `Expected 8 buckets, got ${defaultSummary.totalBucketsCount}`);
  assert(defaultSummary.totalStorageTb === 142.8, 'Total storage must match 142.8 TB');
  assert(defaultSummary.currentMonthlySpendUsd === 3284.50, 'Current spend must match $3,284.50');
  assert(defaultSummary.netMonthlySavingsUsd === 1428.60, 'Net savings must match $1,428.60');
  assert(defaultSummary.savingsPercentage === 43.5, 'Savings percentage must match 43.5%');
  assert(defaultSummary.annualizedSavingsUsd === 17143.20, 'Annualized savings must match $17,143.20');
  console.log('    ✓ Baseline S3 totals (142.8 TB, $3,284.50/mo, $1,428.60/mo savings / 43.5% cut) verified');

  // 2. Validate Storage Class Distribution Breakdown
  assert(STORAGE_CLASS_DISTRIBUTION.length === 5, 'Must have 5 storage class distribution tiers');
  const standard = STORAGE_CLASS_DISTRIBUTION.find((d) => d.storageClass === 'STANDARD');
  const ia = STORAGE_CLASS_DISTRIBUTION.find((d) => d.storageClass === 'STANDARD_IA');
  const glacierIr = STORAGE_CLASS_DISTRIBUTION.find((d) => d.storageClass === 'GLACIER_IR');
  const deepArchive = STORAGE_CLASS_DISTRIBUTION.find((d) => d.storageClass === 'DEEP_ARCHIVE');

  assert(!!standard && standard.volumeTb === 97.8 && standard.percentage === 68.5, 'Standard storage must be 97.8 TB (68.5%)');
  assert(!!ia && ia.volumeTb === 20.3 && ia.percentage === 14.2, 'IA storage must be 20.3 TB (14.2%)');
  assert(!!glacierIr && glacierIr.volumeTb === 14.0 && glacierIr.percentage === 9.8, 'Glacier IR must be 14.0 TB (9.8%)');
  assert(!!deepArchive && deepArchive.volumeTb === 5.0 && deepArchive.percentage === 3.5, 'Deep Archive must be 5.0 TB (3.5%)');

  const totalDistVolume = STORAGE_CLASS_DISTRIBUTION.reduce((acc, d) => acc + d.volumeTb, 0);
  assert(Math.abs(totalDistVolume - 142.8) < 0.01, `Distribution volumes sum must equal 142.8 TB, got ${totalDistVolume}`);
  console.log('    ✓ Storage class distribution percentages (68.5% Standard, 14.2% IA, 9.8% Glacier IR, 3.5% Deep Archive) verified');

  // 3. Validate Incomplete Multipart Uploads (MPU) & Version Bloat
  assert(defaultSummary.incompleteMpuWasteGb === 5800, 'MPU waste must be 5,800 GB');
  assert(defaultSummary.incompleteMpuCostUsd === 133.40, 'MPU waste cost must be $133.40/mo');
  assert(defaultSummary.noncurrentVersionsWasteTb === 18.4, 'Noncurrent version waste must be 18.4 TB');
  assert(defaultSummary.noncurrentVersionsCostUsd === 423.20, 'Noncurrent version cost must be $423.20/mo');
  console.log('    ✓ Ghost multipart upload waste (5.8 TB / $133/mo) and noncurrent version bloat (18.4 TB / $423/mo) verified');

  // 4. Validate Specific Bucket Inventory Checks
  const dataLake = INITIAL_BUCKETS.find((b) => b.bucketName === 'prod-data-lake-raw-telemetry');
  assert(!!dataLake, 'Data lake bucket must exist');
  assert(dataLake!.totalStorageTb === 48.2, 'Data lake must be 48.2 TB');
  assert(dataLake!.monthlySavingsUsd === 580.40, 'Data lake savings must be $580.40/mo');
  assert(dataLake!.recommendedTier === 'GLACIER_IR', 'Data lake recommendation must be GLACIER_IR');

  const emrScratch = INITIAL_BUCKETS.find((b) => b.bucketName === 'analytics-emr-scratch-exports');
  assert(!!emrScratch, 'EMR scratch bucket must exist');
  assert(emrScratch!.incompleteMpuWasteGb === 3400, 'EMR scratch must have 3,400 GB MPU waste');

  const dbBackups = INITIAL_BUCKETS.find((b) => b.bucketName === 'db-backups-daily-snapshots');
  assert(!!dbBackups, 'DB backups bucket must exist');
  assert(dbBackups!.savingsPercent === 75.1, 'DB backups savings percent must be 75.1%');
  assert(dbBackups!.recommendedTier === 'DEEP_ARCHIVE', 'DB backups recommendation must be DEEP_ARCHIVE');
  console.log('    ✓ Bucket inventory checks (Data Lake 48.2 TB, EMR Scratch 3.4 TB MPU, DB Backups 75% savings) verified');

  // 5. Validate Dynamic Simulator Tuning
  const aggressiveSim = runStorageLensSimulation({
    transitionIaDays: 15,
    transitionGlacierDays: 60,
    abortIncompleteMpuDays: 1,
  });
  assert(
    aggressiveSim.netMonthlySavingsUsd > defaultSummary.netMonthlySavingsUsd,
    'Aggressive transition timeline must increase net monthly savings'
  );

  const conservativeSim = runStorageLensSimulation({
    transitionIaDays: 60,
    transitionGlacierDays: 180,
    abortIncompleteMpuDays: 14,
  });
  assert(
    conservativeSim.netMonthlySavingsUsd < defaultSummary.netMonthlySavingsUsd,
    'Conservative transition timeline must yield lower savings'
  );
  console.log('    ✓ Dynamic lifecycle simulator adjustments and sensitivity response verified');

  // 6. Validate Terraform Lifecycle Rules Generator
  const tfLifecycle = generateTerraformLifecycleRules({
    transitionIaDays: 30,
    transitionGlacierDays: 90,
    transitionDeepArchiveDays: 180,
    expireNoncurrentVersionDays: 30,
    abortIncompleteMpuDays: 7,
  });
  assert(tfLifecycle.includes('resource "aws_s3_bucket_lifecycle_configuration"'), 'Must define lifecycle resource');
  assert(tfLifecycle.includes('storage_class = "STANDARD_IA"'), 'Must transition to STANDARD_IA');
  assert(tfLifecycle.includes('storage_class = "GLACIER_IR"'), 'Must transition to GLACIER_IR');
  assert(tfLifecycle.includes('storage_class = "DEEP_ARCHIVE"'), 'Must transition to DEEP_ARCHIVE');
  assert(tfLifecycle.includes('abort_incomplete_multipart_upload {'), 'Must include abort_incomplete_multipart_upload');
  assert(tfLifecycle.includes('days_after_initiation = 7'), 'Must abort MPUs after 7 days');

  const tfTiering = generateTerraformIntelligentTiering();
  assert(tfTiering.includes('resource "aws_s3_bucket_intelligent_tiering_configuration"'), 'Must define Intelligent-Tiering resource');
  assert(tfTiering.includes('access_tier = "ARCHIVE_ACCESS"'), 'Must include ARCHIVE_ACCESS tier');

  const cliCmd = generateCliLifecycleCommand();
  assert(cliCmd.includes('aws s3api put-bucket-lifecycle-configuration'), 'Must generate CLI command');
  console.log('    ✓ Declarative Terraform S3 lifecycle with MPU abort, Intelligent-Tiering, and CLI commands verified');

  console.log('  ✅ S3 Storage Class Analysis & Lifecycle Autopilot Engine: ALL 6 TEST SUITES PASSED!\n');
}
