import assert from 'assert';
import { analyzeKubernetesCluster } from '../src/lib/aws/kubernetes-engine';

export async function runKubernetesTests() {
  console.log('  🧪 Running Kubernetes & Container Cost Allocation Tests...');

  const totalEc2Spend = 2000;
  const cluster = analyzeKubernetesCluster(totalEc2Spend);

  assert(cluster !== null, 'Cluster summary must not be null');
  assert.strictEqual(cluster.clusterName, 'production-eks-cluster');
  assert.strictEqual(cluster.nodeCount, 6);
  assert(cluster.totalMonthlySpendUsd > 0, 'Total spend must be > 0');
  assert(cluster.idleWasteUsd > 0, 'Idle waste must be > 0');
  assert.strictEqual(cluster.allocatedSpendUsd + cluster.idleWasteUsd, cluster.totalMonthlySpendUsd);

  // Test Namespaces
  assert(cluster.namespaces.length >= 5, 'Must break down at least 5 namespaces');
  const prodNs = cluster.namespaces.find((n) => n.name === 'production');
  assert(prodNs, 'production namespace must exist');
  assert(prodNs.monthlyCostUsd > 0, 'production cost must be > 0');
  assert(prodNs.efficiencyScorePercent > 0, 'efficiency score must be > 0');

  // Test Workload Rightsizing
  assert(cluster.topWorkloads.length > 0, 'Must have top workloads');
  const overprovisioned = cluster.topWorkloads.find((w) => w.status === 'overprovisioned');
  assert(overprovisioned, 'Must identify overprovisioned workloads');
  assert(overprovisioned.monthlySavingsUsd > 0, 'Overprovisioned workload must offer savings');
  assert(overprovisioned.yamlPatch.includes('resources:'), 'Must generate valid YAML patch');

  // Test Karpenter
  assert(cluster.karpenterOptimization.estimatedMonthlySavingsUsd > 0, 'Karpenter must estimate positive savings');
  assert(cluster.karpenterOptimization.karpenterNodePoolYaml.includes('karpenter.sh/v1beta1'), 'Must provide v1beta1 NodePool manifest');

  // Test Live Container Insights overlay
  const mockLiveInsights = {
    nodeCount: 12,
    allocatedSpendUsd: 1800,
    idleWasteUsd: 600,
    efficiencyScorePercent: 75,
  };
  const liveCluster = analyzeKubernetesCluster(3000, 'prod-live-k8s', '1.31.0', mockLiveInsights);
  assert.strictEqual(liveCluster.clusterName, 'prod-live-k8s');
  assert.strictEqual(liveCluster.kubernetesVersion, '1.31.0');
  assert.strictEqual(liveCluster.nodeCount, 12);
  assert.strictEqual(liveCluster.allocatedSpendUsd, 1800);
  assert.strictEqual(liveCluster.idleWasteUsd, 600);
  assert.strictEqual(liveCluster.overallClusterEfficiencyPercent, 75);
  assert.strictEqual(liveCluster.karpenterOptimization.eligibleNodes, 8);

  console.log('  ✅ Kubernetes Cost Allocation Tests Passed!');
}
