import {
  OpenSearchDomain,
  OpenSearchOptimization,
  OpenSearchRecommendation,
  OpenSearchFleetSummary,
} from './types';

// Storage pricing per GB-month (us-east-1)
const STORAGE_PRICING = {
  hotGp3PerGb: 0.122,
  ultraWarmPerGb: 0.024, // ~80% cheaper than hot
  coldStoragePerGb: 0.008, // ~93% cheaper than hot
};

export function getEquivalentGravitonSearchNodeType(currentType: string): string {
  return currentType
    .replace(/^r5\./, 'r7g.')
    .replace(/\.r5\./, '.r7g.')
    .replace(/^m5\./, 'm7g.')
    .replace(/\.m5\./, '.m7g.')
    .replace(/^c5\./, 'c7g.')
    .replace(/\.c5\./, '.c7g.')
    .replace(/^r6g\./, 'r7g.')
    .replace(/\.r6g\./, '.r7g.')
    .replace(/^m6g\./, 'm7g.')
    .replace(/\.m6g\./, '.m7g.');
}

export function generateIsmPolicy(hotDays: number = 7, warmDays: number = 30, deleteDays: number = 365): string {
  return JSON.stringify(
    {
      policy: {
        description: 'Autonomous FinPilot Index State Management (ISM) Tiering Policy',
        default_state: 'hot',
        states: [
          {
            name: 'hot',
            actions: [{ rollover: { min_index_age: `${hotDays}d` } }],
            transitions: [{ state_name: 'warm' }],
          },
          {
            name: 'warm',
            actions: [{ warm_migration: {} }],
            transitions: [{ state_name: 'cold', conditions: { min_index_age: `${warmDays}d` } }],
          },
          {
            name: 'cold',
            actions: [{ cold_migration: {} }],
            transitions: [{ state_name: 'delete', conditions: { min_index_age: `${deleteDays}d` } }],
          },
          {
            name: 'delete',
            actions: [{ delete: {} }],
            transitions: [],
          },
        ],
      },
    },
    null,
    2
  );
}

export function evaluateOpenSearchOptimizations(domain: OpenSearchDomain): OpenSearchOptimization {
  const recommendations: OpenSearchRecommendation[] = [];
  let residualMonthlyCost = domain.monthlyCostUsd;
  let remainingHotStorageGb = domain.storage.hotStorageGb;

  // 1. UltraWarm Storage Migration (for domains storing >1TB hot data without ISM)
  if (domain.storage.hotStorageGb >= 1000 && !domain.hasIsmPolicy) {
    // Migrate ~75% of historical hot data to UltraWarm (logs > 7 days)
    const historicalHotGb = Math.round(remainingHotStorageGb * 0.75);
    const currentHotCost = historicalHotGb * STORAGE_PRICING.hotGp3PerGb;
    const ultraWarmCost = (historicalHotGb * STORAGE_PRICING.ultraWarmPerGb) + (0.20 * 730 * 2); // 2 warm nodes
    const savings = Math.min(residualMonthlyCost, Math.max(currentHotCost - ultraWarmCost, 0));

    if (savings > 20) {
      residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);
      remainingHotStorageGb = Math.max(0, remainingHotStorageGb - historicalHotGb);
      recommendations.push({
        type: 'ultrawarm_migration',
        title: 'Migrate Historical Logs to UltraWarm Tier (80% Storage Cut)',
        description: `Domain stores ${Math.round(domain.storage.hotStorageGb / 1024)} TB on expensive hot SSD storage. Enabling UltraWarm and applying an ISM lifecycle policy moves logs older than 7 days to S3-backed UltraWarm nodes, slashing disk costs by 80% while keeping queries near-interactive.`,
        monthlySavingsUsd: Math.round(savings * 100) / 100,
        savingsPercent: Math.round((savings / domain.monthlyCostUsd) * 100),
        risk: 'Zero Downtime',
        cliPlaybook: `aws opensearch update-domain-config \\\n  --domain-name "${domain.domainName}" \\\n  --warm-enabled \\\n  --warm-type ultrawarm1.medium.search \\\n  --warm-count 2`,
        terraformPlaybook: `resource "aws_opensearch_domain" "search" {\n  domain_name = "${domain.domainName}"\n  cluster_config {\n    warm_enabled = true\n    warm_type    = "ultrawarm1.medium.search"\n    warm_count   = 2\n  }\n}`,
        ismJsonPolicy: generateIsmPolicy(7, 30, 365),
      });
    }
  }

  // 2. Cold Storage Tiering (for long-term compliance logs, applied to remaining storage & residual cost)
  if (domain.storage.hotStorageGb >= 2000 && domain.storage.coldStorageGb === 0) {
    const coldTargetGb = Math.min(remainingHotStorageGb, Math.round(domain.storage.hotStorageGb * 0.30));
    const currentHotCost = coldTargetGb * STORAGE_PRICING.hotGp3PerGb;
    const coldCost = coldTargetGb * STORAGE_PRICING.coldStoragePerGb;
    const savings = Math.min(residualMonthlyCost, Math.max(currentHotCost - coldCost, 0));
    residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);
    remainingHotStorageGb = Math.max(0, remainingHotStorageGb - coldTargetGb);

    recommendations.push({
      type: 'cold_storage',
      title: 'Enable Cold Storage for Compliance & Audit Logs (>90% Cut)',
      description: `Cold storage detaches compute from indices older than 30 days while keeping them fully searchable on demand. Moves ${Math.round(coldTargetGb / 1024)} TB to Cold Storage at only $0.008/GB-month.`,
      monthlySavingsUsd: Math.round(savings * 100) / 100,
      savingsPercent: Math.round((savings / domain.monthlyCostUsd) * 100),
      risk: 'Zero Downtime',
      cliPlaybook: `aws opensearch update-domain-config \\\n  --domain-name "${domain.domainName}" \\\n  --cold-storage-options "Enabled=true"`,
      terraformPlaybook: `resource "aws_opensearch_domain" "search" {\n  domain_name = "${domain.domainName}"\n  cluster_config {\n    cold_storage_options {\n      enabled = true\n    }\n  }\n}`,
    });
  }

  // 3. Graviton3 Data Node Modernization (applied to residual compute cost)
  if (!domain.topology.isDataGraviton) {
    const targetType = getEquivalentGravitonSearchNodeType(domain.topology.dataNodeType);
    const savings = residualMonthlyCost * 0.20; // 20% reduction on residual compute cost
    residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);

    recommendations.push({
      type: 'graviton_upgrade',
      title: `Modernize Data Nodes to Graviton3 (${targetType})`,
      description: `Switch data nodes from Intel (${domain.topology.dataNodeType}) to AWS Graviton3 (${targetType}). Delivers a 20% direct price reduction and up to 25% higher indexing throughput via blue/green deployment.`,
      monthlySavingsUsd: Math.round(savings * 100) / 100,
      savingsPercent: 20,
      risk: 'Zero Downtime',
      cliPlaybook: `aws opensearch update-domain-config \\\n  --domain-name "${domain.domainName}" \\\n  --cluster-config "InstanceType=${targetType}"`,
      terraformPlaybook: `resource "aws_opensearch_domain" "search" {\n  domain_name = "${domain.domainName}"\n  cluster_config {\n    instance_type = "${targetType}" # Graviton3\n  }\n}`,
    });
  }

  // 4. Dedicated Master Node Rightsizing (applied to residual cost)
  if (
    domain.topology.dataNodeCount <= 4 &&
    domain.topology.masterNodeCount >= 3 &&
    domain.environment !== 'production'
  ) {
    // Non-prod cluster with <= 4 nodes does not need dedicated master nodes
    const masterCostMonthly = Math.min(residualMonthlyCost, 0.096 * 730 * domain.topology.masterNodeCount);
    residualMonthlyCost = Math.max(0, residualMonthlyCost - masterCostMonthly);
    recommendations.push({
      type: 'master_downsize',
      title: 'Remove Dedicated Master Nodes on Small Non-Prod Cluster',
      description: `Domain only has ${domain.topology.dataNodeCount} data nodes in ${domain.environment.toUpperCase()}. Dedicated master nodes are only recommended for clusters with >10 data nodes. Removing them eliminates 3 unnecessary nodes.`,
      monthlySavingsUsd: Math.round(masterCostMonthly * 100) / 100,
      savingsPercent: Math.round((masterCostMonthly / domain.monthlyCostUsd) * 100),
      risk: 'Low Risk',
      cliPlaybook: `aws opensearch update-domain-config \\\n  --domain-name "${domain.domainName}" \\\n  --cluster-config "DedicatedMasterEnabled=false"`,
      terraformPlaybook: `resource "aws_opensearch_domain" "search" {\n  domain_name = "${domain.domainName}"\n  cluster_config {\n    dedicated_master_enabled = false\n  }\n}`,
    });
  }

  const totalSavings = Math.min(
    domain.monthlyCostUsd,
    recommendations.reduce((acc, r) => acc + r.monthlySavingsUsd, 0)
  );

  return {
    domainId: domain.domainId,
    domainName: domain.domainName,
    currentMonthlyCostUsd: domain.monthlyCostUsd,
    recommendations,
    totalPotentialMonthlySavingsUsd: Math.round(totalSavings * 100) / 100,
  };
}

export function getSampleOpenSearchFleet(): OpenSearchDomain[] {
  return [
    {
      domainId: 'prod-central-logging',
      domainName: 'prod-central-logging',
      environment: 'production',
      engineVersion: 'OpenSearch_2.11',
      topology: {
        dataNodeType: 'r5.xlarge.search',
        dataNodeCount: 6,
        isDataGraviton: false,
        masterNodeType: 'm5.large.search',
        masterNodeCount: 3,
        isMasterGraviton: false,
        warmNodeCount: 0,
      },
      storage: {
        hotStorageGb: 12288, // 12 TB in Hot SSD!
        hotStorageCostPerGbMonth: 0.122,
        warmStorageGb: 0,
        warmStorageCostPerGbMonth: 0.024,
        coldStorageGb: 0,
        coldStorageCostPerGbMonth: 0.008,
        totalStorageGb: 12288,
      },
      hasIsmPolicy: false,
      monthlyCostUsd: 2814.20,
      region: 'us-east-1',
    },
    {
      domainId: 'prod-ecommerce-catalog',
      domainName: 'prod-ecommerce-catalog',
      environment: 'production',
      engineVersion: 'OpenSearch_2.11',
      topology: {
        dataNodeType: 'r5.large.search',
        dataNodeCount: 4,
        isDataGraviton: false,
        masterNodeType: 'm5.large.search',
        masterNodeCount: 3,
        isMasterGraviton: false,
        warmNodeCount: 0,
      },
      storage: {
        hotStorageGb: 2048,
        hotStorageCostPerGbMonth: 0.122,
        warmStorageGb: 0,
        warmStorageCostPerGbMonth: 0.024,
        coldStorageGb: 0,
        coldStorageCostPerGbMonth: 0.008,
        totalStorageGb: 2048,
      },
      hasIsmPolicy: true,
      monthlyCostUsd: 825.40,
      region: 'us-east-1',
    },
    {
      domainId: 'staging-observability',
      domainName: 'staging-observability',
      environment: 'staging',
      engineVersion: 'OpenSearch_2.9',
      topology: {
        dataNodeType: 'm5.large.search',
        dataNodeCount: 2,
        isDataGraviton: false,
        masterNodeType: 'm5.large.search',
        masterNodeCount: 3, // Over-provisioned masters for a 2-node cluster!
        isMasterGraviton: false,
        warmNodeCount: 0,
      },
      storage: {
        hotStorageGb: 500,
        hotStorageCostPerGbMonth: 0.122,
        warmStorageGb: 0,
        warmStorageCostPerGbMonth: 0.024,
        coldStorageGb: 0,
        coldStorageCostPerGbMonth: 0.008,
        totalStorageGb: 500,
      },
      hasIsmPolicy: false,
      monthlyCostUsd: 411.35,
      region: 'us-east-1',
    },
  ];
}

export function calculateOpenSearchSummary(fleet: OpenSearchDomain[]): OpenSearchFleetSummary {
  const totalSpend = fleet.reduce((acc, d) => acc + d.monthlyCostUsd, 0);
  const totalNodes = fleet.reduce(
    (acc, d) => acc + d.topology.dataNodeCount + d.topology.masterNodeCount + (d.topology.warmNodeCount || 0),
    0
  );
  const totalStorageGb = fleet.reduce((acc, d) => acc + d.storage.totalStorageGb, 0);

  const gravitonCount = fleet.filter((d) => d.topology.isDataGraviton).length;
  const gravitonPct = Math.round((gravitonCount / fleet.length) * 100);

  const ultraWarmCount = fleet.filter((d) => (d.topology.warmNodeCount || 0) > 0).length;
  const ultraWarmPct = Math.round((ultraWarmCount / fleet.length) * 100);

  const allOptimizations = fleet.map(evaluateOpenSearchOptimizations);
  const totalMonthlySavings = allOptimizations.reduce(
    (acc, o) => acc + o.totalPotentialMonthlySavingsUsd,
    0
  );

  return {
    totalDomains: fleet.length,
    totalNodes,
    totalStorageTb: Math.round((totalStorageGb / 1024) * 10) / 10,
    totalMonthlySpendUsd: Math.round(totalSpend * 100) / 100,
    gravitonAdoptionPercent: gravitonPct,
    ultraWarmAdoptionPercent: ultraWarmPct,
    potentialMonthlySavingsUsd: Math.round(totalMonthlySavings * 100) / 100,
    potentialAnnualSavingsUsd: Math.round(totalMonthlySavings * 12 * 100) / 100,
  };
}
