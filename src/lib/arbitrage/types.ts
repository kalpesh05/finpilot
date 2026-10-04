export type ArbitrageCategory = 's3_egress' | 'dev_compute' | 'logging' | 'gpu_compute';

export type MigrationComplexity = 'EASY_DROP_IN' | 'MODERATE' | 'ADVANCED';

export type TargetProvider =
  | 'Cloudflare R2'
  | 'Hetzner Cloud'
  | 'DigitalOcean'
  | 'Grafana Cloud'
  | 'RunPod'
  | 'Lambda Labs';

export interface ProviderArbitrageOption {
  id: string;
  category: ArbitrageCategory;
  title: string;
  sourceAwsService: string;
  recommendedProvider: TargetProvider;
  currentAwsMonthlyUsd: number;
  projectedProviderMonthlyUsd: number;
  monthlySavingsUsd: number;
  savingsPercent: number;
  complexity: MigrationComplexity;
  apiCompatibilityNote: string;
  whyThisWins: string;
  keyTradeoff: string;
  cliMigrationSnippet: string;
  terraformSnippet: string;
  runbookSteps: string[];
}

export interface ArbitrageScanSummary {
  tenantId: string;
  scannedAt: string;
  totalAwsSpendAnalyzedUsd: number;
  totalProjectedProviderSpendUsd: number;
  totalMonthlySavingsUsd: number;
  totalAnnualSavingsUsd: number;
  averageSavingsPercent: number;
  easyDropInSavingsUsd: number;
  opportunities: ProviderArbitrageOption[];
}
