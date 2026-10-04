export type OpenSearchStorageTier = 'hot' | 'ultrawarm' | 'cold';

export interface OpenSearchNodeTopology {
  dataNodeType: string;
  dataNodeCount: number;
  isDataGraviton: boolean;
  masterNodeType?: string;
  masterNodeCount: number;
  isMasterGraviton: boolean;
  warmNodeType?: string;
  warmNodeCount: number;
}

export interface OpenSearchStorageAllocation {
  hotStorageGb: number;
  hotStorageCostPerGbMonth: number;
  warmStorageGb: number;
  warmStorageCostPerGbMonth: number;
  coldStorageGb: number;
  coldStorageCostPerGbMonth: number;
  totalStorageGb: number;
}

export interface OpenSearchDomain {
  domainId: string;
  domainName: string;
  domainArn?: string;
  environment: 'production' | 'staging' | 'development';
  engineVersion: string;
  topology: OpenSearchNodeTopology;
  storage: OpenSearchStorageAllocation;
  hasIsmPolicy: boolean;
  monthlyCostUsd: number;
  region: string;
}

export interface OpenSearchRecommendation {
  type: 'ultrawarm_migration' | 'cold_storage' | 'graviton_upgrade' | 'master_downsize';
  title: string;
  description: string;
  monthlySavingsUsd: number;
  savingsPercent: number;
  risk: 'Zero Downtime' | 'Low Risk' | 'Requires Planning';
  cliPlaybook: string;
  terraformPlaybook: string;
  ismJsonPolicy?: string;
}

export interface OpenSearchOptimization {
  domainId: string;
  domainName: string;
  currentMonthlyCostUsd: number;
  recommendations: OpenSearchRecommendation[];
  totalPotentialMonthlySavingsUsd: number;
}

export interface OpenSearchFleetSummary {
  totalDomains: number;
  totalNodes: number;
  totalStorageTb: number;
  totalMonthlySpendUsd: number;
  gravitonAdoptionPercent: number;
  ultraWarmAdoptionPercent: number;
  potentialMonthlySavingsUsd: number;
  potentialAnnualSavingsUsd: number;
}
