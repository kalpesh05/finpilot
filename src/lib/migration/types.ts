export type CloudProvider = 'aws' | 'gcp' | 'azure';
export type WorkloadCommitment = 'on_demand' | '1_year' | '3_year';
export type WorkloadCategory =
  | 'general_purpose'
  | 'compute_optimized'
  | 'memory_optimized'
  | 'arm_graviton'
  | 'storage_optimized';

export interface InstancePricing {
  instanceType: string;
  onDemandHourlyUsd: number;
  oneYearHourlyUsd: number;
  threeYearHourlyUsd: number;
}

export interface InstanceMapping {
  id: string;
  category: WorkloadCategory;
  categoryDisplayName: string;
  vCpu: number;
  ramGb: number;
  aws: InstancePricing;
  gcp: InstancePricing;
  azure: InstancePricing;
  description: string;
}

export interface StorageParity {
  category: 'block_gp' | 'block_io' | 'object_standard' | 'object_archive';
  name: string;
  aws: { tierName: string; costPerGbMonthUsd: number };
  gcp: { tierName: string; costPerGbMonthUsd: number };
  azure: { tierName: string; costPerGbMonthUsd: number };
}

export interface WorkloadProfile {
  instanceCount: number;
  instanceMappingId: string;
  blockStorageTb: number;
  objectStorageTb: number;
  internetEgressTbMonth: number;
  commitmentPeriod: WorkloadCommitment;
}

export interface ProviderTcoBreakdown {
  provider: CloudProvider;
  providerDisplayName: string;
  computeMonthlyUsd: number;
  storageMonthlyUsd: number;
  networkMonthlyUsd: number;
  totalMonthlyUsd: number;
  threeYearTcoUsd: number;
  variancePercentageVsAws: number; // e.g. -14% means 14% cheaper than AWS
}

export interface MigrationEconomics {
  targetProvider: 'gcp' | 'azure';
  targetProviderName: string;
  dataTransferEgressCostUsd: number;
  parallelRunBufferCostUsd: number;
  estimatedEngineeringCostUsd: number;
  totalMigrationFrictionCostUsd: number;
  monthlyGrossSavingsUsd: number;
  threeYearNetSavingsUsd: number;
  paybackMonths: number;
  isEconomicallyViable: boolean;
}

export interface CrossCloudTerraformCode {
  gcpHcl: string;
  azureHcl: string;
}

export interface TcoComparisonSummary {
  tenantId: string;
  analyzedAt: string;
  workload: WorkloadProfile;
  instanceDetails: InstanceMapping;
  providers: {
    aws: ProviderTcoBreakdown;
    gcp: ProviderTcoBreakdown;
    azure: ProviderTcoBreakdown;
  };
  migrationEconomics: {
    gcp: MigrationEconomics;
    azure: MigrationEconomics;
  };
  catalog: InstanceMapping[];
  storageParity: StorageParity[];
  terraform: CrossCloudTerraformCode;
}
