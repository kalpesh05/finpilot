import { getClusterHeadroomSummary } from '../src/lib/k8s-headroom/headroom-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runK8sHeadroomTests() {
  console.log('  🧪 Running Container Fleet Rightsizing & K8s Headroom Tests...');

  // 1. Validate Node Pool Capacity & Headroom Calculations
  const summary = getClusterHeadroomSummary('test-eks-cluster');
  assert(summary.totalNodes === 18, 'Expected 18 total worker nodes');
  assert(summary.totalMonthlyComputeUsd > 2000, 'Total monthly compute must exceed $2,000');
  assert(summary.nodePools.length === 3, 'Must define 3 node pools');

  const generalPool = summary.nodePools.find((p) => p.poolName === 'general-compute-pool');
  const memoryPool = summary.nodePools.find((p) => p.poolName === 'memory-heavy-cache-pool');
  const spotPool = summary.nodePools.find((p) => p.poolName === 'spot-batch-worker-pool');

  assert(!!generalPool, 'general-compute-pool must exist');
  assert(generalPool!.allocatableCpuSlackPercent > 50, 'General pool CPU slack must be > 50%');
  assert(generalPool!.wastedSlackSpendUsd > 400, 'General pool wasted slack must exceed $400');

  assert(!!memoryPool, 'memory-heavy-cache-pool must exist');
  assert(memoryPool!.allocatableCpuSlackPercent > 70, 'Memory pool should show stranded CPU capacity (> 70%)');

  assert(!!spotPool, 'spot-batch-worker-pool must exist');
  assert(spotPool!.binPackingEfficiencyScorePercent > 80, 'Spot pool should be well packed (> 80%)');

  assert(summary.overallBinPackingEfficiencyPercent > 40 && summary.overallBinPackingEfficiencyPercent < 80, 'Cluster efficiency must be 40-80%');
  assert(summary.totalWastedHeadroomUsd > 800, 'Total wasted headroom must exceed $800/mo');
  console.log('    ✓ Worker node pool capacity, slack headroom, and stranded cores validated');

  // 2. Validate Bin-Packing Consolidation & Progressive Drain Sequence
  const consolidation = summary.consolidation;
  assert(consolidation.currentNodeCount === 18, 'Current node count must be 18');
  assert(consolidation.targetNodeCount === 11, 'Target node count must be 11');
  assert(consolidation.nodesReduced === 7, 'Nodes reduced must be 7');
  assert(consolidation.monthlySavingsUsd > 800, 'Monthly savings must exceed $800');
  assert(
    Math.abs(consolidation.annualSavingsUsd - consolidation.monthlySavingsUsd * 12) < 0.05,
    'Annual savings must equal 12x monthly savings'
  );

  assert(consolidation.drainOrderSequence.length === 4, 'Drain sequence must have 4 steps');
  for (const step of consolidation.drainOrderSequence) {
    assert(step.monthlySavingsDelta > 0, `Step ${step.stepNumber} must provide positive monthly savings`);
    assert(!!step.targetNode, `Step ${step.stepNumber} must designate a target worker node`);
  }
  console.log('    ✓ Bin-packing consolidation, node reduction (18 -> 11), and drain sequence verified');

  // 3. Validate Karpenter v1 & Cluster Autoscaler Manifests
  assert(summary.karpenterNodePoolYaml.includes('apiVersion: karpenter.sh/v1'), 'Must use Karpenter v1 API');
  assert(summary.karpenterNodePoolYaml.includes('kind: NodePool'), 'Must define NodePool kind');
  assert(summary.karpenterNodePoolYaml.includes('consolidationPolicy: WhenUnderutilized'), 'Must enable WhenUnderutilized consolidation');
  assert(summary.karpenterNodePoolYaml.includes('EC2NodeClass'), 'Must define EC2NodeClass');

  assert(summary.clusterAutoscalerFlags.includes('--scale-down-unneeded-time=5m'), 'Cluster Autoscaler flags must specify scale-down time');
  assert(summary.clusterAutoscalerFlags.includes('--max-empty-bulk-delete=10'), 'Cluster Autoscaler flags must specify bulk delete');
  console.log('    ✓ Karpenter v1 CRDs and Cluster Autoscaler tuning flags verified');

  console.log('  ✅ Container Fleet Rightsizing & K8s Headroom tests passed successfully!\n');
}
