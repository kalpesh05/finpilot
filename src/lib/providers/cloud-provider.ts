export type CloudProviderId = 'aws' | 'gcp' | 'azure';

export interface CrossCloudServiceSpend {
  provider: CloudProviderId;
  serviceName: string;
  category: 'compute' | 'database' | 'storage' | 'network' | 'analytics' | 'ai';
  amountUsd: number;
  spendPercentage: number;
}

export interface CrossCloudRecommendation {
  id: string;
  provider: CloudProviderId;
  title: string;
  resourceTarget: string;
  estimatedMonthlySavingsUsd: number;
  rationale: string;
  actionType: 'commit' | 'rightsize' | 'terminate' | 'tiering';
}

export interface CrossCloudSummary {
  totalSpendUsd: number;
  providerTotals: {
    aws: number;
    gcp: number;
    azure: number;
  };
  providerPercentages: {
    aws: number;
    gcp: number;
    azure: number;
  };
  services: CrossCloudServiceSpend[];
  recommendations: CrossCloudRecommendation[];
}

export interface ICloudProvider {
  providerId: CloudProviderId;
  providerName: string;
  fetchMonthlySpend(): Promise<{ totalUsd: number; services: CrossCloudServiceSpend[] }>;
  fetchOptimizationRecommendations(): Promise<CrossCloudRecommendation[]>;
}
