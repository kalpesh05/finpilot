import {
  ElastiCacheCluster,
  ElastiCacheOptimization,
  ElastiCacheFleetSummary,
} from './types';

interface CacheNodeSpec {
  nodeType: string;
  hourlyUsd: number;
  memoryGib: number;
  isGraviton: boolean;
  supportsDataTiering: boolean;
}

const CACHE_NODE_CATALOG: Record<string, CacheNodeSpec> = {
  // Intel Memory-Optimized (r5)
  'cache.r5.large': { nodeType: 'cache.r5.large', hourlyUsd: 0.228, memoryGib: 13.07, isGraviton: false, supportsDataTiering: false },
  'cache.r5.xlarge': { nodeType: 'cache.r5.xlarge', hourlyUsd: 0.456, memoryGib: 26.32, isGraviton: false, supportsDataTiering: false },
  'cache.r5.2xlarge': { nodeType: 'cache.r5.2xlarge', hourlyUsd: 0.912, memoryGib: 52.82, isGraviton: false, supportsDataTiering: false },

  // Graviton3 Memory-Optimized (r7g - 20% cheaper)
  'cache.r7g.large': { nodeType: 'cache.r7g.large', hourlyUsd: 0.1824, memoryGib: 13.07, isGraviton: true, supportsDataTiering: false },
  'cache.r7g.xlarge': { nodeType: 'cache.r7g.xlarge', hourlyUsd: 0.3648, memoryGib: 26.32, isGraviton: true, supportsDataTiering: false },
  'cache.r7g.2xlarge': { nodeType: 'cache.r7g.2xlarge', hourlyUsd: 0.7296, memoryGib: 52.82, isGraviton: true, supportsDataTiering: false },

  // Graviton Data Tiering (r7gd - SSD NVMe + RAM, saves up to 60% on total memory)
  'cache.r7gd.xlarge': { nodeType: 'cache.r7gd.xlarge', hourlyUsd: 0.437, memoryGib: 105.0, isGraviton: true, supportsDataTiering: true },
  'cache.r7gd.2xlarge': { nodeType: 'cache.r7gd.2xlarge', hourlyUsd: 0.874, memoryGib: 210.0, isGraviton: true, supportsDataTiering: true },

  // Intel General Purpose (m5)
  'cache.m5.large': { nodeType: 'cache.m5.large', hourlyUsd: 0.136, memoryGib: 6.38, isGraviton: false, supportsDataTiering: false },
  'cache.m5.xlarge': { nodeType: 'cache.m5.xlarge', hourlyUsd: 0.272, memoryGib: 12.93, isGraviton: false, supportsDataTiering: false },

  // Graviton3 General Purpose (m7g - 20% cheaper)
  'cache.m7g.large': { nodeType: 'cache.m7g.large', hourlyUsd: 0.1088, memoryGib: 6.38, isGraviton: true, supportsDataTiering: false },
  'cache.m7g.xlarge': { nodeType: 'cache.m7g.xlarge', hourlyUsd: 0.2176, memoryGib: 12.93, isGraviton: true, supportsDataTiering: false },

  // Burstable Graviton2 (t4g)
  'cache.t4g.micro': { nodeType: 'cache.t4g.micro', hourlyUsd: 0.016, memoryGib: 0.5, isGraviton: true, supportsDataTiering: false },
  'cache.t4g.small': { nodeType: 'cache.t4g.small', hourlyUsd: 0.032, memoryGib: 1.37, isGraviton: true, supportsDataTiering: false },
  'cache.t4g.medium': { nodeType: 'cache.t4g.medium', hourlyUsd: 0.068, memoryGib: 3.09, isGraviton: true, supportsDataTiering: false },
};

export function getEquivalentGravitonNodeType(currentType: string): string {
  if (currentType.includes('.r5.')) return currentType.replace('.r5.', '.r7g.');
  if (currentType.includes('.m5.')) return currentType.replace('.m5.', '.m7g.');
  if (currentType.includes('.r6g.')) return currentType.replace('.r6g.', '.r7g.');
  if (currentType.includes('.m6g.')) return currentType.replace('.m6g.', '.m7g.');
  return currentType.replace('.r5.', '.r7g.').replace('.m5.', '.m7g.');
}

export function evaluateClusterOptimizations(cluster: ElastiCacheCluster): ElastiCacheOptimization {
  const recommendations: ElastiCacheOptimization['recommendations'] = [];
  let residualMonthlyCost = cluster.monthlyCostUsd;

  // 1. Graviton Modernization
  if (!cluster.isGraviton) {
    const targetType = getEquivalentGravitonNodeType(cluster.nodeType);
    const targetSpec = CACHE_NODE_CATALOG[targetType];
    const currentSpec = CACHE_NODE_CATALOG[cluster.nodeType];

    const currentHourly = (currentSpec?.hourlyUsd || (cluster.monthlyCostUsd / (730 * cluster.numNodes))) * cluster.numNodes;
    const targetHourly = (targetSpec?.hourlyUsd || currentHourly * 0.8) * cluster.numNodes;
    const rawMonthlySavings = Math.max((currentHourly - targetHourly) * 730, 0);
    const monthlySavings = Math.min(residualMonthlyCost, rawMonthlySavings);

    if (monthlySavings > 5) {
      residualMonthlyCost = Math.max(0, residualMonthlyCost - monthlySavings);
      recommendations.push({
        type: 'graviton_upgrade',
        title: `Modernize to Graviton3 (${targetType})`,
        description: `Upgrade from legacy Intel (${cluster.nodeType}) to AWS Graviton3 (${targetType}). Delivers 20% direct price reduction and up to 30% higher throughput with managed online modification.`,
        targetNodeType: targetType,
        monthlySavingsUsd: Math.round(monthlySavings * 100) / 100,
        savingsPercent: 20,
        risk: 'Zero Downtime',
        cliPlaybook: `aws elasticache modify-replication-group \\\n  --replication-group-id "${cluster.clusterId}" \\\n  --cache-node-type "${targetType}" \\\n  --apply-immediately`,
        terraformPlaybook: `resource "aws_elasticache_replication_group" "cache" {\n  replication_group_id = "${cluster.clusterId}"\n  node_type            = "${targetType}" # Graviton3\n}`,
      });
    }
  }

  // 2. Data Tiering (NVMe SSD) for Memory-Heavy Redis (applied to residual cost)
  if (
    cluster.engine === 'redis' &&
    !cluster.dataTieringEnabled &&
    parseFloat(cluster.engineVersion) >= 6.2 &&
    cluster.totalMemoryGib >= 50
  ) {
    // Data Tiering on r7gd cuts residual memory cost by ~45%
    const savings = residualMonthlyCost * 0.45;
    residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);

    recommendations.push({
      type: 'data_tiering',
      title: 'Enable ElastiCache Data Tiering (cache.r7gd NVMe)',
      description: `Cluster has ${cluster.totalMemoryGib}GB RAM. Data Tiering automatically keeps frequently accessed hot keys in memory while offloading colder keys to low-latency NVMe SSDs, slashing memory costs by ~45%.`,
      targetNodeType: 'cache.r7gd.2xlarge',
      monthlySavingsUsd: Math.round(savings * 100) / 100,
      savingsPercent: 45,
      risk: 'Maintenance Window',
      cliPlaybook: `aws elasticache modify-replication-group \\\n  --replication-group-id "${cluster.clusterId}" \\\n  --cache-node-type "cache.r7gd.2xlarge" \\\n  --data-tiering-enabled \\\n  --apply-immediately`,
      terraformPlaybook: `resource "aws_elasticache_replication_group" "cache" {\n  replication_group_id = "${cluster.clusterId}"\n  node_type            = "cache.r7gd.2xlarge"\n  data_tiering_enabled = true\n}`,
    });
  }

  // 3. Dev/Staging Multi-AZ Standby Removal (applied to residual cost)
  if (cluster.environment !== 'production' && cluster.multiAzEnabled && cluster.numNodes > 1) {
    // Removing standby cuts residual node cost by 50%
    const savings = residualMonthlyCost * 0.50;
    residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);
    recommendations.push({
      type: 'remove_dev_standby',
      title: 'Disable Multi-AZ Standby on Non-Prod Cluster',
      description: `${cluster.environment.toUpperCase()} cluster does not require Multi-AZ failover replicas. Removing redundant replica nodes saves 50% on instance node billing.`,
      monthlySavingsUsd: Math.round(savings * 100) / 100,
      savingsPercent: 50,
      risk: 'Zero Downtime',
      cliPlaybook: `aws elasticache decrease-replica-count \\\n  --replication-group-id "${cluster.clusterId}" \\\n  --new-replica-count 0 \\\n  --apply-immediately`,
      terraformPlaybook: `resource "aws_elasticache_replication_group" "cache" {\n  replication_group_id = "${cluster.clusterId}"\n  multi_az_enabled     = false\n  num_cache_clusters   = 1\n}`,
    });
  }

  // 4. Over-Provisioned Node Rightsizing (applied to residual cost)
  if (cluster.peakMemoryPercent < 30 && cluster.peakCpuPercent < 20) {
    const savings = residualMonthlyCost * 0.40;
    residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);
    recommendations.push({
      type: 'rightsize_memory',
      title: 'Rightsize Over-Provisioned Cache Cluster',
      description: `Cluster peak memory usage is only ${cluster.peakMemoryPercent}% and CPU is ${cluster.peakCpuPercent}%. Downsizing by one node tier cuts cost by 40% without memory eviction risk.`,
      monthlySavingsUsd: Math.round(savings * 100) / 100,
      savingsPercent: 40,
      risk: 'Low Risk',
      cliPlaybook: `aws elasticache modify-replication-group \\\n  --replication-group-id "${cluster.clusterId}" \\\n  --cache-node-type "cache.t4g.medium" \\\n  --apply-immediately`,
      terraformPlaybook: `resource "aws_elasticache_replication_group" "cache" {\n  replication_group_id = "${cluster.clusterId}"\n  node_type            = "cache.t4g.medium"\n}`,
    });
  }

  const totalSavings = Math.min(
    cluster.monthlyCostUsd,
    recommendations.reduce((acc, r) => acc + r.monthlySavingsUsd, 0)
  );

  return {
    clusterId: cluster.clusterId,
    clusterName: cluster.name,
    currentMonthlyCostUsd: cluster.monthlyCostUsd,
    recommendations,
    totalPotentialMonthlySavingsUsd: Math.round(totalSavings * 100) / 100,
  };
}

export function getSampleElastiCacheFleet(): ElastiCacheCluster[] {
  return [
    {
      clusterId: 'prod-redis-session-store',
      name: 'Production Session Store',
      environment: 'production',
      engine: 'redis',
      engineVersion: '7.0',
      nodeType: 'cache.r5.xlarge',
      family: 'r5',
      isGraviton: false,
      numNodes: 2,
      multiAzEnabled: true,
      monthlyCostUsd: 665.76, // 2 * $0.456 * 730
      memoryGibPerNode: 26.32,
      totalMemoryGib: 52.64,
      peakMemoryPercent: 68,
      peakCpuPercent: 24,
      dataTieringEnabled: false,
      supportsDataTiering: true,
      region: 'us-east-1',
    },
    {
      clusterId: 'prod-redis-large-catalog',
      name: 'Product Catalog Cache',
      environment: 'production',
      engine: 'redis',
      engineVersion: '7.0',
      nodeType: 'cache.r5.2xlarge',
      family: 'r5',
      isGraviton: false,
      numNodes: 2,
      multiAzEnabled: true,
      monthlyCostUsd: 1331.52, // 2 * $0.912 * 730
      memoryGibPerNode: 52.82,
      totalMemoryGib: 105.64,
      peakMemoryPercent: 82,
      peakCpuPercent: 35,
      dataTieringEnabled: false,
      supportsDataTiering: true,
      region: 'us-east-1',
    },
    {
      clusterId: 'staging-redis-cluster',
      name: 'Staging Application Cache',
      environment: 'staging',
      engine: 'redis',
      engineVersion: '7.0',
      nodeType: 'cache.r5.large',
      family: 'r5',
      isGraviton: false,
      numNodes: 2,
      multiAzEnabled: true, // Non-prod with redundant replica
      monthlyCostUsd: 332.88,
      memoryGibPerNode: 13.07,
      totalMemoryGib: 26.14,
      peakMemoryPercent: 22, // Underutilized memory
      peakCpuPercent: 8,
      dataTieringEnabled: false,
      supportsDataTiering: false,
      region: 'us-east-1',
    },
    {
      clusterId: 'prod-memcached-tokens',
      name: 'Auth Tokens Memcached',
      environment: 'production',
      engine: 'memcached',
      engineVersion: '1.6.17',
      nodeType: 'cache.m7g.large',
      family: 'm7g',
      isGraviton: true,
      numNodes: 2,
      multiAzEnabled: false,
      monthlyCostUsd: 158.85,
      memoryGibPerNode: 6.38,
      totalMemoryGib: 12.76,
      peakMemoryPercent: 54,
      peakCpuPercent: 19,
      dataTieringEnabled: false,
      supportsDataTiering: false,
      region: 'us-east-1',
    },
  ];
}

export function calculateElastiCacheSummary(fleet: ElastiCacheCluster[]): ElastiCacheFleetSummary {
  const totalSpend = fleet.reduce((acc, c) => acc + c.monthlyCostUsd, 0);
  const totalNodes = fleet.reduce((acc, c) => acc + c.numNodes, 0);
  const gravitonCount = fleet.filter((c) => c.isGraviton).length;
  const gravitonPct = Math.round((gravitonCount / fleet.length) * 100);

  const allOptimizations = fleet.map(evaluateClusterOptimizations);
  const totalMonthlySavings = allOptimizations.reduce(
    (acc, o) => acc + o.totalPotentialMonthlySavingsUsd,
    0
  );

  return {
    totalClusters: fleet.length,
    totalNodes,
    totalMonthlySpendUsd: Math.round(totalSpend * 100) / 100,
    gravitonAdoptionPercent: gravitonPct,
    potentialMonthlySavingsUsd: Math.round(totalMonthlySavings * 100) / 100,
    potentialAnnualSavingsUsd: Math.round(totalMonthlySavings * 12 * 100) / 100,
    clusterDistribution: {
      redis: fleet.filter((c) => c.engine === 'redis').length,
      memcached: fleet.filter((c) => c.engine === 'memcached').length,
    },
  };
}
