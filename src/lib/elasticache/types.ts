export type CacheEngine = 'redis' | 'memcached';
export type CacheNodeFamily = 'r5' | 'm5' | 'r6g' | 'm6g' | 'r7g' | 'm7g' | 'r7gd' | 't4g';

export interface ElastiCacheCluster {
  clusterId: string;
  name: string;
  environment: 'production' | 'staging' | 'development';
  engine: CacheEngine;
  engineVersion: string;
  nodeType: string;
  family: string;
  isGraviton: boolean;
  numNodes: number;
  multiAzEnabled: boolean;
  monthlyCostUsd: number;
  memoryGibPerNode: number;
  totalMemoryGib: number;
  peakMemoryPercent: number;
  peakCpuPercent: number;
  dataTieringEnabled: boolean;
  supportsDataTiering: boolean;
  region: string;
}

export interface ElastiCacheOptimization {
  clusterId: string;
  clusterName: string;
  currentMonthlyCostUsd: number;
  recommendations: {
    type: 'graviton_upgrade' | 'data_tiering' | 'remove_dev_standby' | 'rightsize_memory';
    title: string;
    description: string;
    targetNodeType?: string;
    monthlySavingsUsd: number;
    savingsPercent: number;
    risk: 'Zero Downtime' | 'Low Risk' | 'Maintenance Window';
    cliPlaybook: string;
    terraformPlaybook: string;
  }[];
  totalPotentialMonthlySavingsUsd: number;
}

export interface ElastiCacheFleetSummary {
  totalClusters: number;
  totalNodes: number;
  totalMonthlySpendUsd: number;
  gravitonAdoptionPercent: number;
  potentialMonthlySavingsUsd: number;
  potentialAnnualSavingsUsd: number;
  clusterDistribution: {
    redis: number;
    memcached: number;
  };
}
