export interface WorkloadProfile {
  id: string;
  namespace: string;
  deploymentName: string;
  currentReplicas: number;
  cpuRequestCores: number;
  cpuP95UsageCores: number;
  memoryRequestMb: number;
  memoryP95UsageMb: number;
  monthlyCostUsd: number;
  // Evaluated metrics
  cpuBloatPercent: number;
  memoryBloatPercent: number;
  status: 'severely_overprovisioned' | 'moderate_bloat' | 'optimal' | 'underprovisioned_oom_risk';
  // Recommendations
  recommendedReplicasMin: number;
  recommendedReplicasMax: number;
  recommendedCpuRequestCores: number;
  recommendedCpuLimitCores: number;
  recommendedMemoryRequestMb: number;
  recommendedMemoryLimitMb: number;
  monthlySavingsUsd: number;
}

export interface KarpenterBinPackComparison {
  currentFleet: {
    nodeFamily: string;
    nodeCount: number;
    totalVcpus: number;
    totalMemoryGb: number;
    purchaseOption: 'on_demand';
    monthlyCostUsd: number;
  };
  recommendedFleet: {
    nodeFamily: string;
    nodeCount: number;
    totalVcpus: number;
    totalMemoryGb: number;
    purchaseOption: 'spot_graviton_mixed';
    monthlyCostUsd: number;
  };
  monthlySavingsUsd: number;
  consolidationReductionPercent: number;
}

export interface AutoscaleSimulationParams {
  trafficMultiplier: number; // 0.5 to 10.0
  spotPercentage: number; // 0 to 100
  enableOffPeakScaleDown: boolean;
  targetCpuUtilization: number; // 50 to 90 (default 75)
}

export interface AutoscaleSimulationResult {
  trafficMultiplier: number;
  simulatedVcpusRequired: number;
  simulatedMemoryGbRequired: number;
  simulatedNodeCount: number;
  simulatedMonthlySpendUsd: number;
  baselineMonthlySpendUsd: number;
  monthlyNetSavingsUsd: number;
  annualizedSavingsUsd: number;
  savingsPercentage: number;
  spotShareUsd: number;
  onDemandShareUsd: number;
  offPeakReductionUsd: number;
}

export interface ClusterAutoscaleReport {
  clusterName: string;
  totalMonthlySpendUsd: number;
  totalPodWasteUsd: number;
  totalAchievableSavingsUsd: number;
  annualizedSavingsUsd: number;
  averageCpuEfficiencyPercent: number;
  averageMemoryEfficiencyPercent: number;
  workloads: WorkloadProfile[];
  binPacking: KarpenterBinPackComparison;
  defaultSimulation: AutoscaleSimulationResult;
}

/**
 * Returns baseline production EKS workloads with real-world microservice profiles
 */
export function getProductionWorkloadProfiles(): WorkloadProfile[] {
  const workloadsRaw = [
    {
      id: 'wkld-checkout-api',
      namespace: 'production',
      deploymentName: 'checkout-service',
      currentReplicas: 12,
      cpuRequestCores: 2.0,
      cpuP95UsageCores: 0.35,
      memoryRequestMb: 4096,
      memoryP95UsageMb: 1280,
      monthlyCostUsd: 780,
    },
    {
      id: 'wkld-payment-gw',
      namespace: 'production',
      deploymentName: 'payment-gateway',
      currentReplicas: 8,
      cpuRequestCores: 1.5,
      cpuP95UsageCores: 0.28,
      memoryRequestMb: 3072,
      memoryP95UsageMb: 950,
      monthlyCostUsd: 490,
    },
    {
      id: 'wkld-search-indexer',
      namespace: 'production',
      deploymentName: 'search-indexer',
      currentReplicas: 6,
      cpuRequestCores: 4.0,
      cpuP95UsageCores: 3.85,
      memoryRequestMb: 8192,
      memoryP95UsageMb: 7950,
      monthlyCostUsd: 820,
    },
    {
      id: 'wkld-auth-service',
      namespace: 'production',
      deploymentName: 'auth-jwt-service',
      currentReplicas: 10,
      cpuRequestCores: 1.0,
      cpuP95UsageCores: 0.22,
      memoryRequestMb: 2048,
      memoryP95UsageMb: 520,
      monthlyCostUsd: 420,
    },
    {
      id: 'wkld-analytics-worker',
      namespace: 'batch-jobs',
      deploymentName: 'analytics-aggregator',
      currentReplicas: 4,
      cpuRequestCores: 4.0,
      cpuP95UsageCores: 1.10,
      memoryRequestMb: 16384,
      memoryP95UsageMb: 4200,
      monthlyCostUsd: 640,
    },
    {
      id: 'wkld-notification-svc',
      namespace: 'messaging',
      deploymentName: 'notification-sender',
      currentReplicas: 5,
      cpuRequestCores: 0.5,
      cpuP95UsageCores: 0.08,
      memoryRequestMb: 1024,
      memoryP95UsageMb: 240,
      monthlyCostUsd: 180,
    },
  ];

  return workloadsRaw.map((w) => {
    const cpuBloat = Math.round(((w.cpuRequestCores - w.cpuP95UsageCores) / w.cpuRequestCores) * 100);
    const memBloat = Math.round(((w.memoryRequestMb - w.memoryP95UsageMb) / w.memoryRequestMb) * 100);

    let status: WorkloadProfile['status'] = 'optimal';
    if (w.cpuP95UsageCores > w.cpuRequestCores * 0.9 || w.memoryP95UsageMb > w.memoryRequestMb * 0.92) {
      status = 'underprovisioned_oom_risk';
    } else if (cpuBloat > 65 || memBloat > 65) {
      status = 'severely_overprovisioned';
    } else if (cpuBloat > 35 || memBloat > 35) {
      status = 'moderate_bloat';
    }

    // Recommendation logic with 20% headroom
    const recCpuReq = Math.max(0.1, Math.round(w.cpuP95UsageCores * 1.25 * 100) / 100);
    const recCpuLim = Math.max(0.25, Math.round(recCpuReq * 2.0 * 100) / 100);
    const recMemReq = Math.max(128, Math.round((w.memoryP95UsageMb * 1.2) / 64) * 64);
    const recMemLim = Math.max(256, Math.round((recMemReq * 1.5) / 64) * 64);

    // HPA replica range: min 2 for HA, max scaled by headroom
    const recReplicasMin = Math.max(2, Math.round(w.currentReplicas * (1 - cpuBloat / 150)));
    const recReplicasMax = Math.max(recReplicasMin * 3, Math.round(w.currentReplicas * 1.8));

    // Calculate dollar savings
    const wasteFactor = Math.max(0, (cpuBloat + memBloat) / 200);
    const monthlySavingsUsd = Math.round(w.monthlyCostUsd * wasteFactor * 0.72);

    return {
      ...w,
      cpuBloatPercent: Math.max(0, cpuBloat),
      memoryBloatPercent: Math.max(0, memBloat),
      status,
      recommendedReplicasMin: recReplicasMin,
      recommendedReplicasMax: recReplicasMax,
      recommendedCpuRequestCores: recCpuReq,
      recommendedCpuLimitCores: recCpuLim,
      recommendedMemoryRequestMb: recMemReq,
      recommendedMemoryLimitMb: recMemLim,
      monthlySavingsUsd,
    };
  });
}

/**
 * Calculates current vs Karpenter bin-packed node fleet comparison
 */
export function calculateKarpenterBinPacking(workloads: WorkloadProfile[]): KarpenterBinPackComparison {
  // Current static on-demand node group: 10 x m5.2xlarge (8 vCPU, 32GB RAM, ~$280/mo each)
  const currentNodeCount = 10;
  const currentMonthlyCost = 2803; // 10 * $280.32/mo

  // Calculate actual aggregate requested vs actual utilized cores
  const totalReqCpu = workloads.reduce((sum, w) => sum + w.recommendedCpuRequestCores * w.recommendedReplicasMin, 0);
  const totalReqMemMb = workloads.reduce((sum, w) => sum + w.recommendedMemoryRequestMb * w.recommendedReplicasMin, 0);

  // With Karpenter bin-packing & Graviton3 Spot (c6g.2xlarge / m6g.xlarge):
  // Average Karpenter Graviton node costs ~$72/mo on Spot
  const neededNodes = Math.max(3, Math.ceil(totalReqCpu / 6)); // Bin-packed to ~75% density
  const recMonthlyCost = Math.round(neededNodes * 72 * 100) / 100 + 120; // 120 buffer for system pods

  const monthlySavingsUsd = Math.round((currentMonthlyCost - recMonthlyCost) * 100) / 100;
  const reductionPercent = Math.round((monthlySavingsUsd / currentMonthlyCost) * 100);

  return {
    currentFleet: {
      nodeFamily: 'm5.2xlarge (x86_64)',
      nodeCount: currentNodeCount,
      totalVcpus: currentNodeCount * 8,
      totalMemoryGb: currentNodeCount * 32,
      purchaseOption: 'on_demand',
      monthlyCostUsd: currentMonthlyCost,
    },
    recommendedFleet: {
      nodeFamily: 'c6g.2xlarge / m6g.xlarge (Graviton3 ARM64)',
      nodeCount: neededNodes,
      totalVcpus: neededNodes * 8,
      totalMemoryGb: neededNodes * 32,
      purchaseOption: 'spot_graviton_mixed',
      monthlyCostUsd: recMonthlyCost,
    },
    monthlySavingsUsd,
    consolidationReductionPercent: reductionPercent,
  };
}

/**
 * Simulates autoscaling cluster cost based on user-defined dynamic load parameters
 */
export function simulateAutoscaling(
  params: AutoscaleSimulationParams,
  workloads: WorkloadProfile[]
): AutoscaleSimulationResult {
  const baselineMonthly = 3330; // Workloads + EC2 node baseline
  const baseVcpus = 48;
  const baseMemGb = 192;

  // Scale requirement proportionally to traffic multiplier and target CPU utilization
  // Lower target CPU (e.g. 50%) requires more replicas/nodes; higher (e.g. 80%) requires fewer
  const targetScaleFactor = 75 / Math.max(40, Math.min(95, params.targetCpuUtilization));
  const effectiveTraffic = params.trafficMultiplier * targetScaleFactor;

  const simulatedVcpus = Math.round(baseVcpus * effectiveTraffic * 0.7); // 30% reduction from right-sizing
  const simulatedMemGb = Math.round(baseMemGb * effectiveTraffic * 0.75);

  // Compute node count with 8-vCPU node units
  const baseNodeCount = Math.max(2, Math.ceil(simulatedVcpus / 6));

  // Off-peak scale down: if enabled, saves ~35% of daily run-time (10 hrs/night + weekends)
  const offPeakMultiplier = params.enableOffPeakScaleDown ? 0.68 : 1.0;

  // Spot discount: Spot nodes are ~68% cheaper than On-Demand
  const spotShare = Math.min(100, Math.max(0, params.spotPercentage)) / 100;
  const onDemandShare = 1 - spotShare;

  const costPerNodeOnDemand = 280;
  const costPerNodeSpot = 88;

  const blendedNodeCost = onDemandShare * costPerNodeOnDemand + spotShare * costPerNodeSpot;
  const rawSpend = baseNodeCount * blendedNodeCost * offPeakMultiplier;

  const simulatedMonthlySpendUsd = Math.round(rawSpend);
  const monthlyNetSavingsUsd = Math.max(0, Math.round(baselineMonthly - simulatedMonthlySpendUsd));
  const annualizedSavingsUsd = monthlyNetSavingsUsd * 12;
  const savingsPercentage = Math.round((monthlyNetSavingsUsd / baselineMonthly) * 100);

  return {
    trafficMultiplier: params.trafficMultiplier,
    simulatedVcpusRequired: simulatedVcpus,
    simulatedMemoryGbRequired: simulatedMemGb,
    simulatedNodeCount: baseNodeCount,
    simulatedMonthlySpendUsd,
    baselineMonthlySpendUsd: baselineMonthly,
    monthlyNetSavingsUsd,
    annualizedSavingsUsd,
    savingsPercentage,
    spotShareUsd: Math.round(simulatedMonthlySpendUsd * spotShare),
    onDemandShareUsd: Math.round(simulatedMonthlySpendUsd * onDemandShare),
    offPeakReductionUsd: params.enableOffPeakScaleDown ? Math.round(rawSpend * 0.32) : 0,
  };
}

/**
 * Builds the complete cluster autoscale and right-sizing report
 */
export function getClusterAutoscaleReport(): ClusterAutoscaleReport {
  const workloads = getProductionWorkloadProfiles();
  const binPacking = calculateKarpenterBinPacking(workloads);

  const totalMonthlySpend = workloads.reduce((sum, w) => sum + w.monthlyCostUsd, 0) + binPacking.currentFleet.monthlyCostUsd;
  const totalPodWaste = workloads.reduce((sum, w) => sum + w.monthlySavingsUsd, 0);
  const totalAchievableSavings = totalPodWaste + binPacking.monthlySavingsUsd;

  const avgCpuEff = Math.round(
    workloads.reduce((sum, w) => sum + (100 - w.cpuBloatPercent), 0) / workloads.length
  );
  const avgMemEff = Math.round(
    workloads.reduce((sum, w) => sum + (100 - w.memoryBloatPercent), 0) / workloads.length
  );

  const defaultSimulation = simulateAutoscaling(
    {
      trafficMultiplier: 1.0,
      spotPercentage: 70,
      enableOffPeakScaleDown: true,
      targetCpuUtilization: 75,
    },
    workloads
  );

  return {
    clusterName: 'eks-production-us-east-1',
    totalMonthlySpendUsd: totalMonthlySpend,
    totalPodWasteUsd: totalPodWaste,
    totalAchievableSavingsUsd: totalAchievableSavings,
    annualizedSavingsUsd: totalAchievableSavings * 12,
    averageCpuEfficiencyPercent: avgCpuEff,
    averageMemoryEfficiencyPercent: avgMemEff,
    workloads,
    binPacking,
    defaultSimulation,
  };
}

/**
 * Generates Kubernetes HPA v2 Manifest
 */
export function generateHpaYaml(workload: WorkloadProfile, targetCpuPercent: number = 75): string {
  return `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ${workload.deploymentName}-hpa
  namespace: ${workload.namespace}
  labels:
    app.kubernetes.io/name: ${workload.deploymentName}
    app.kubernetes.io/managed-by: aws-manager-finops
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ${workload.deploymentName}
  minReplicas: ${workload.recommendedReplicasMin}
  maxReplicas: ${workload.recommendedReplicasMax}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: ${targetCpuPercent}
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
        - type: Percent
          value: 20
          periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
        - type: Percent
          value: 100
          periodSeconds: 15
`;
}

/**
 * Generates Kubernetes VPA Manifest
 */
export function generateVpaYaml(workload: WorkloadProfile, updateMode: 'Off' | 'Auto' = 'Off'): string {
  return `apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: ${workload.deploymentName}-vpa
  namespace: ${workload.namespace}
  labels:
    app.kubernetes.io/name: ${workload.deploymentName}
    finops.managed: "true"
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ${workload.deploymentName}
  updatePolicy:
    updateMode: "${updateMode}"
  resourcePolicy:
    containerPolicies:
      - containerName: "*"
        minAllowed:
          cpu: "${Math.max(0.05, Math.round(workload.recommendedCpuRequestCores * 0.5 * 100) / 100)}m"
          memory: "${Math.round(workload.recommendedMemoryRequestMb * 0.6)}Mi"
        maxAllowed:
          cpu: "${workload.recommendedCpuLimitCores}"
          memory: "${workload.recommendedMemoryLimitMb}Mi"
        controlledResources: ["cpu", "memory"]
`;
}

/**
 * Generates Helm Values resource patch
 */
export function generateHelmValues(workload: WorkloadProfile): string {
  return `# Right-sized Helm values for ${workload.deploymentName}
# Calculated based on P95 telemetry with 20% safe burst margin
resources:
  requests:
    cpu: "${workload.recommendedCpuRequestCores}"
    memory: "${workload.recommendedMemoryRequestMb}Mi"
  limits:
    cpu: "${workload.recommendedCpuLimitCores}"
    memory: "${workload.recommendedMemoryLimitMb}Mi"

autoscaling:
  enabled: true
  minReplicas: ${workload.recommendedReplicasMin}
  maxReplicas: ${workload.recommendedReplicasMax}
  targetCPUUtilizationPercentage: 75
  targetMemoryUtilizationPercentage: 80
`;
}

/**
 * Generates Karpenter NodePool and EC2NodeClass YAML
 */
export function generateKarpenterCrds(): string {
  return `apiVersion: karpenter.sh/v1beta1
kind: NodePool
metadata:
  name: finops-spot-consolidated
spec:
  template:
    spec:
      requirements:
        - key: karpenter.k8s.aws/instance-category
          operator: In
          values: ["c", "m", "r"]
        - key: karpenter.k8s.aws/instance-cpu
          operator: In
          values: ["4", "8", "16"]
        - key: kubernetes.io/arch
          operator: In
          values: ["arm64", "amd64"]
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
      nodeClassRef:
        apiVersion: karpenter.k8s.aws/v1beta1
        kind: EC2NodeClass
        name: default
  disruption:
    consolidationPolicy: WhenUnderutilized
    expireAfter: 720h # 30 days
  limits:
    cpu: 200
    memory: 800Gi
---
apiVersion: karpenter.k8s.aws/v1beta1
kind: EC2NodeClass
metadata:
  name: default
spec:
  amiFamily: AL2023
  role: "KarpenterNodeRole-eks-production"
  subnetSelectorTerms:
    - tags:
        karpenter.sh/discovery: "eks-production-us-east-1"
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: "eks-production-us-east-1"
`;
}
