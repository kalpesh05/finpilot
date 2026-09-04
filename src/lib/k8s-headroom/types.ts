export interface NodePoolHeadroom {
  poolName: string;
  instanceType: string;
  nodeCount: number;
  arch: 'x86_64' | 'arm64';
  totalCpuCores: number;
  totalMemoryGib: number;
  requestedCpuCores: number;
  requestedMemoryGib: number;
  actualP95CpuCores: number;
  actualP95MemoryGib: number;
  cpuUtilizationPercent: number;
  memoryUtilizationPercent: number;
  allocatableCpuSlackPercent: number;
  allocatableMemorySlackPercent: number;
  monthlyCostUsd: number;
  wastedSlackSpendUsd: number;
  binPackingEfficiencyScorePercent: number;
}

export interface DrainStep {
  stepNumber: number;
  targetNode: string;
  nodePool: string;
  podsToEvacuate: number;
  monthlySavingsDelta: number;
  safetyStatus: 'safe' | 'requires_pdb_check';
}

export interface ConsolidationRecommendation {
  targetInstanceTypes: string[];
  currentNodeCount: number;
  targetNodeCount: number;
  currentMonthlyCostUsd: number;
  newMonthlyCostUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  nodesReduced: number;
  drainOrderSequence: DrainStep[];
  disruptionSafetyNotes: string;
}

export interface ClusterHeadroomSummary {
  clusterName: string;
  region: string;
  kubernetesVersion: string;
  totalNodes: number;
  totalMonthlyComputeUsd: number;
  totalWastedHeadroomUsd: number;
  overallBinPackingEfficiencyPercent: number;
  safeBufferPercent: number;
  excessDrainableNodes: number;
  nodePools: NodePoolHeadroom[];
  consolidation: ConsolidationRecommendation;
  karpenterNodePoolYaml: string;
  clusterAutoscalerFlags: string;
}
