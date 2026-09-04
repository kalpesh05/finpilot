import {
  getProductionWorkloadProfiles,
  calculateKarpenterBinPacking,
  simulateAutoscaling,
  getClusterAutoscaleReport,
  generateHpaYaml,
  generateVpaYaml,
  generateHelmValues,
  generateKarpenterCrds,
} from '../src/lib/kubernetes/autoscale-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runK8sAutoscaleTests() {
  console.log('  🧪 Running Kubernetes Autoscaling & Right-Sizing Simulator Tests...');

  // 1. Test Workload Profiles & Bloat Calculation
  const workloads = getProductionWorkloadProfiles();
  assert(workloads.length >= 5, `Expected at least 5 workloads, got ${workloads.length}`);

  const checkout = workloads.find((w) => w.deploymentName === 'checkout-service');
  assert(!!checkout, 'Expected checkout-service workload');
  assert(checkout!.cpuBloatPercent > 70, `Expected >70% CPU bloat on checkout-service, got ${checkout!.cpuBloatPercent}%`);
  assert(checkout!.status === 'severely_overprovisioned', 'Expected severely_overprovisioned status for checkout-service');
  assert(checkout!.recommendedReplicasMin >= 2, 'High-availability min replicas must be >= 2');
  assert(checkout!.recommendedCpuRequestCores < checkout!.cpuRequestCores, 'Recommended CPU must be lower than overprovisioned request');

  const indexer = workloads.find((w) => w.deploymentName === 'search-indexer');
  assert(!!indexer, 'Expected search-indexer workload');
  assert(indexer!.status === 'underprovisioned_oom_risk', 'Expected OOM risk status for search-indexer running near limits');

  // 2. Test Karpenter Bin-Packing & Graviton Spot Consolidation
  const binPacking = calculateKarpenterBinPacking(workloads);
  assert(binPacking.currentFleet.nodeCount === 10, 'Expected 10 current static nodes');
  assert(binPacking.recommendedFleet.nodeCount < binPacking.currentFleet.nodeCount, 'Karpenter node count must be smaller');
  assert(binPacking.monthlySavingsUsd > 1500, `Expected >$1500 monthly savings, got $${binPacking.monthlySavingsUsd}`);
  assert(binPacking.consolidationReductionPercent >= 50, `Expected >=50% cost reduction, got ${binPacking.consolidationReductionPercent}%`);

  // 3. Test Dynamic Traffic Simulation Logic
  const baselineSim = simulateAutoscaling(
    {
      trafficMultiplier: 1.0,
      spotPercentage: 70,
      enableOffPeakScaleDown: true,
      targetCpuUtilization: 75,
    },
    workloads
  );

  assert(baselineSim.monthlyNetSavingsUsd > 1000, `Expected >$1000 net savings at 1.0x baseline, got ${baselineSim.monthlyNetSavingsUsd}`);
  assert(baselineSim.annualizedSavingsUsd === baselineSim.monthlyNetSavingsUsd * 12, 'Annualized savings must equal 12x monthly');

  // Test surge traffic (3x)
  const surgeSim = simulateAutoscaling(
    {
      trafficMultiplier: 3.0,
      spotPercentage: 70,
      enableOffPeakScaleDown: true,
      targetCpuUtilization: 75,
    },
    workloads
  );
  assert(surgeSim.simulatedNodeCount > baselineSim.simulatedNodeCount, 'Surge traffic must scale node count up');
  assert(surgeSim.simulatedVcpusRequired > baselineSim.simulatedVcpusRequired, 'Surge traffic must require more vCPUs');

  // Test Spot vs On-Demand differential
  const pureOnDemand = simulateAutoscaling(
    {
      trafficMultiplier: 1.0,
      spotPercentage: 0,
      enableOffPeakScaleDown: false,
      targetCpuUtilization: 75,
    },
    workloads
  );
  const pureSpot = simulateAutoscaling(
    {
      trafficMultiplier: 1.0,
      spotPercentage: 100,
      enableOffPeakScaleDown: false,
      targetCpuUtilization: 75,
    },
    workloads
  );
  assert(pureSpot.simulatedMonthlySpendUsd < pureOnDemand.simulatedMonthlySpendUsd, 'Pure spot must be cheaper than pure on-demand');

  // Test Off-Peak Scale Down effect
  const withOffPeak = simulateAutoscaling(
    {
      trafficMultiplier: 1.0,
      spotPercentage: 50,
      enableOffPeakScaleDown: true,
      targetCpuUtilization: 75,
    },
    workloads
  );
  const withoutOffPeak = simulateAutoscaling(
    {
      trafficMultiplier: 1.0,
      spotPercentage: 50,
      enableOffPeakScaleDown: false,
      targetCpuUtilization: 75,
    },
    workloads
  );
  assert(withOffPeak.simulatedMonthlySpendUsd < withoutOffPeak.simulatedMonthlySpendUsd, 'Off-peak scale-down must reduce monthly spend');

  // 4. Test Cluster Report Generation
  const report = getClusterAutoscaleReport();
  assert(report.totalMonthlySpendUsd > 4000, 'Expected cluster spend > $4000/mo');
  assert(report.totalPodWasteUsd > 500, 'Expected pod waste > $500/mo');
  assert(report.totalAchievableSavingsUsd > 2000, 'Expected total achievable savings > $2000/mo');
  assert(report.workloads.length === workloads.length, 'Report workloads count must match');

  // 5. Test Manifest Generators Syntax & Schema
  const hpaYaml = generateHpaYaml(checkout!, 75);
  assert(hpaYaml.includes('apiVersion: autoscaling/v2'), 'HPA must use autoscaling/v2');
  assert(hpaYaml.includes('kind: HorizontalPodAutoscaler'), 'HPA must have kind HorizontalPodAutoscaler');
  assert(hpaYaml.includes('averageUtilization: 75'), 'HPA must have target utilization 75');
  assert(hpaYaml.includes('stabilizationWindowSeconds: 300'), 'HPA must include 300s scale-down stabilization');

  const vpaYaml = generateVpaYaml(checkout!, 'Off');
  assert(vpaYaml.includes('apiVersion: autoscaling.k8s.io/v1'), 'VPA must use autoscaling.k8s.io/v1');
  assert(vpaYaml.includes('updateMode: "Off"'), 'VPA must respect Off updateMode');
  assert(vpaYaml.includes('containerPolicies'), 'VPA must define containerPolicies');

  const helmValues = generateHelmValues(checkout!);
  assert(helmValues.includes('resources:'), 'Helm values must define resources');
  assert(helmValues.includes('requests:'), 'Helm values must define requests');
  assert(helmValues.includes('limits:'), 'Helm values must define limits');
  assert(helmValues.includes('autoscaling:'), 'Helm values must define autoscaling');

  const karpenterYaml = generateKarpenterCrds();
  assert(karpenterYaml.includes('apiVersion: karpenter.sh/v1beta1'), 'Karpenter must use v1beta1');
  assert(karpenterYaml.includes('consolidationPolicy: WhenUnderutilized'), 'Karpenter must enable WhenUnderutilized consolidation');
  assert(karpenterYaml.includes('kind: EC2NodeClass'), 'Karpenter must define EC2NodeClass');

  console.log('    ✓ Workload P95 telemetry & CPU/RAM bloat math validated');
  console.log('    ✓ OOMKilled risk detection validated');
  console.log('    ✓ Karpenter Spot consolidation economics validated');
  console.log('    ✓ Dynamic surge traffic multiplier simulator validated');
  console.log('    ✓ HPA v2, VPA v1, Helm, and Karpenter CRD schemas validated');
}
