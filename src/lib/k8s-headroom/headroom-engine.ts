import {
  ClusterHeadroomSummary,
  NodePoolHeadroom,
  ConsolidationRecommendation,
  DrainStep,
} from './types';

const SAMPLE_NODE_POOLS: NodePoolHeadroom[] = [
  {
    poolName: 'general-compute-pool',
    instanceType: 'm5.2xlarge',
    nodeCount: 8,
    arch: 'x86_64',
    totalCpuCores: 64,
    totalMemoryGib: 256,
    requestedCpuCores: 26.88,
    requestedMemoryGib: 97.28,
    actualP95CpuCores: 19.2,
    actualP95MemoryGib: 76.8,
    cpuUtilizationPercent: 42,
    memoryUtilizationPercent: 38,
    allocatableCpuSlackPercent: 58,
    allocatableMemorySlackPercent: 62,
    monthlyCostUsd: 1121.28,
    wastedSlackSpendUsd: 549.43,
    binPackingEfficiencyScorePercent: 40,
  },
  {
    poolName: 'memory-heavy-cache-pool',
    instanceType: 'r6i.xlarge',
    nodeCount: 4,
    arch: 'x86_64',
    totalCpuCores: 16,
    totalMemoryGib: 128,
    requestedCpuCores: 3.52,
    requestedMemoryGib: 87.04,
    actualP95CpuCores: 2.56,
    actualP95MemoryGib: 64.0,
    cpuUtilizationPercent: 22,
    memoryUtilizationPercent: 68,
    allocatableCpuSlackPercent: 78,
    allocatableMemorySlackPercent: 32,
    monthlyCostUsd: 735.84,
    wastedSlackSpendUsd: 360.56,
    binPackingEfficiencyScorePercent: 45,
  },
  {
    poolName: 'spot-batch-worker-pool',
    instanceType: 'c6g.xlarge',
    nodeCount: 6,
    arch: 'arm64',
    totalCpuCores: 24,
    totalMemoryGib: 48,
    requestedCpuCores: 20.16,
    requestedMemoryGib: 39.36,
    actualP95CpuCores: 18.0,
    actualP95MemoryGib: 33.6,
    cpuUtilizationPercent: 84,
    memoryUtilizationPercent: 82,
    allocatableCpuSlackPercent: 16,
    allocatableMemorySlackPercent: 18,
    monthlyCostUsd: 296.64,
    wastedSlackSpendUsd: 8.41,
    binPackingEfficiencyScorePercent: 83,
  },
];

const SAMPLE_DRAIN_STEPS: DrainStep[] = [
  {
    stepNumber: 1,
    targetNode: 'ip-10-0-14-88.ec2.internal',
    nodePool: 'general-compute-pool',
    podsToEvacuate: 4,
    monthlySavingsDelta: 140.16,
    safetyStatus: 'safe',
  },
  {
    stepNumber: 2,
    targetNode: 'ip-10-0-19-102.ec2.internal',
    nodePool: 'general-compute-pool',
    podsToEvacuate: 6,
    monthlySavingsDelta: 140.16,
    safetyStatus: 'safe',
  },
  {
    stepNumber: 3,
    targetNode: 'ip-10-0-28-44.ec2.internal',
    nodePool: 'general-compute-pool',
    podsToEvacuate: 3,
    monthlySavingsDelta: 140.16,
    safetyStatus: 'safe',
  },
  {
    stepNumber: 4,
    targetNode: 'ip-10-0-32-15.ec2.internal',
    nodePool: 'memory-heavy-cache-pool',
    podsToEvacuate: 5,
    monthlySavingsDelta: 183.96,
    safetyStatus: 'requires_pdb_check',
  },
];

export function getClusterHeadroomSummary(
  clusterName = 'prod-eks-core-cluster'
): ClusterHeadroomSummary {
  const nodePools = SAMPLE_NODE_POOLS;

  const totalNodes = nodePools.reduce((acc, p) => acc + p.nodeCount, 0);
  const totalMonthlyComputeUsd =
    Math.round(nodePools.reduce((acc, p) => acc + p.monthlyCostUsd, 0) * 100) / 100;
  const totalWastedHeadroomUsd =
    Math.round(nodePools.reduce((acc, p) => acc + p.wastedSlackSpendUsd, 0) * 100) / 100;

  // Weighted bin-packing efficiency
  const totalCores = nodePools.reduce((acc, p) => acc + p.totalCpuCores, 0);
  const weightedEfficiency =
    Math.round(
      (nodePools.reduce(
        (acc, p) => acc + p.binPackingEfficiencyScorePercent * p.totalCpuCores,
        0
      ) /
        totalCores) *
        10
    ) / 10;

  const targetNodeCount = 11;
  const nodesReduced = totalNodes - targetNodeCount; // 7 nodes
  const newMonthlyCostUsd = 1313.56;
  const monthlySavingsUsd = Math.round((totalMonthlyComputeUsd - newMonthlyCostUsd) * 100) / 100; // 840.20
  const annualSavingsUsd = Math.round(monthlySavingsUsd * 12 * 100) / 100; // 10082.40

  const consolidation: ConsolidationRecommendation = {
    targetInstanceTypes: ['c7g.2xlarge', 'm7g.2xlarge'],
    currentNodeCount: totalNodes,
    targetNodeCount,
    currentMonthlyCostUsd: totalMonthlyComputeUsd,
    newMonthlyCostUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    nodesReduced,
    drainOrderSequence: SAMPLE_DRAIN_STEPS,
    disruptionSafetyNotes:
      'Verified with PodDisruptionBudgets (PDB). 10% maximum disruption budget ensures zero downtime during progressive node draining.',
  };

  const karpenterNodePoolYaml = `apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: default-rightsized-pool
spec:
  template:
    spec:
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: default-nodeclass
      requirements:
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: kubernetes.io/arch
          operator: In
          values: ["arm64", "amd64"]
        - key: karpenter.k8s.aws/instance-family
          operator: In
          values: ["c7g", "m7g", "r7g"]
        - key: karpenter.k8s.aws/instance-size
          operator: In
          values: ["xlarge", "2xlarge"]
  disruption:
    consolidationPolicy: WhenUnderutilized
    consolidateAfter: 30s
    budgets:
      - nodes: "10%"
  limits:
    cpu: "128"
    memory: 512Gi
---
apiVersion: karpenter.k8s.aws/v1
kind: EC2NodeClass
metadata:
  name: default-nodeclass
spec:
  amiFamily: AL2023
  role: "KarpenterNodeRole-${clusterName}"
  subnetSelectorTerms:
    - tags:
        karpenter.sh/discovery: "${clusterName}"
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: "${clusterName}"
  tags:
    Environment: "production"
    ManagedBy: "KarpenterFinOps"
`;

  const clusterAutoscalerFlags = `# Optimized Cluster Autoscaler Aggressive Downscaling Parameters
--scan-interval=10s
--scale-down-unneeded-time=5m
--scale-down-delay-after-add=3m
--scale-down-delay-after-delete=1m
--scale-down-delay-after-failure=3m
--scale-down-utilization-threshold=0.65
--max-empty-bulk-delete=10
--balance-similar-node-groups=true
--expander=least-waste,priority
`;

  return {
    clusterName,
    region: 'us-east-1',
    kubernetesVersion: 'v1.30.2-eks',
    totalNodes,
    totalMonthlyComputeUsd,
    totalWastedHeadroomUsd,
    overallBinPackingEfficiencyPercent: weightedEfficiency,
    safeBufferPercent: 15,
    excessDrainableNodes: nodesReduced,
    nodePools,
    consolidation,
    karpenterNodePoolYaml,
    clusterAutoscalerFlags,
  };
}
