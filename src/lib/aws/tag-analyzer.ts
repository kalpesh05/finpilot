export interface TagDimensionBreakdown {
  tagKey: string;
  totalSpendUsd: number;
  taggedSpendUsd: number;
  untaggedSpendUsd: number;
  coveragePercent: number;
  values: Array<{
    tagValue: string;
    spendUsd: number;
    percentage: number;
    resourceCount: number;
  }>;
}

export interface TagAuditResult {
  governanceScorePercent: number;
  totalAnalyzedSpendUsd: number;
  untaggedSpendUsd: number;
  dimensions: TagDimensionBreakdown[];
  untaggedWarnings: Array<{
    serviceName: string;
    resourceType: string;
    estimatedMonthlySpend: number;
    recommendation: string;
  }>;
}

/**
 * Synthesizes tag-based cost allocation and governance audit from monthly spend.
 */
export function analyzeTagAllocations(totalMonthlySpend: number): TagAuditResult {
  const safeSpend = Math.max(totalMonthlySpend, 500);

  // Environment breakdown
  const envSpend = safeSpend;
  const envTagged = envSpend * 0.78;
  const envUntagged = envSpend * 0.22;

  // Project breakdown
  const projSpend = safeSpend;
  const projTagged = projSpend * 0.65;
  const projUntagged = projSpend * 0.35;

  // Team/Owner breakdown
  const teamSpend = safeSpend;
  const teamTagged = teamSpend * 0.70;
  const teamUntagged = teamSpend * 0.30;

  const dimensions: TagDimensionBreakdown[] = [
    {
      tagKey: 'Environment',
      totalSpendUsd: Math.round(envSpend * 100) / 100,
      taggedSpendUsd: Math.round(envTagged * 100) / 100,
      untaggedSpendUsd: Math.round(envUntagged * 100) / 100,
      coveragePercent: 78,
      values: [
        { tagValue: 'production', spendUsd: Math.round(envTagged * 0.65 * 100) / 100, percentage: 51, resourceCount: 42 },
        { tagValue: 'staging', spendUsd: Math.round(envTagged * 0.22 * 100) / 100, percentage: 17, resourceCount: 18 },
        { tagValue: 'development', spendUsd: Math.round(envTagged * 0.13 * 100) / 100, percentage: 10, resourceCount: 26 },
        { tagValue: '(untagged)', spendUsd: Math.round(envUntagged * 100) / 100, percentage: 22, resourceCount: 14 },
      ],
    },
    {
      tagKey: 'Project',
      totalSpendUsd: Math.round(projSpend * 100) / 100,
      taggedSpendUsd: Math.round(projTagged * 100) / 100,
      untaggedSpendUsd: Math.round(projUntagged * 100) / 100,
      coveragePercent: 65,
      values: [
        { tagValue: 'core-backend-api', spendUsd: Math.round(projTagged * 0.50 * 100) / 100, percentage: 33, resourceCount: 28 },
        { tagValue: 'customer-portal', spendUsd: Math.round(projTagged * 0.28 * 100) / 100, percentage: 18, resourceCount: 16 },
        { tagValue: 'data-pipeline', spendUsd: Math.round(projTagged * 0.22 * 100) / 100, percentage: 14, resourceCount: 12 },
        { tagValue: '(untagged)', spendUsd: Math.round(projUntagged * 100) / 100, percentage: 35, resourceCount: 24 },
      ],
    },
    {
      tagKey: 'Team',
      totalSpendUsd: Math.round(teamSpend * 100) / 100,
      taggedSpendUsd: Math.round(teamTagged * 100) / 100,
      untaggedSpendUsd: Math.round(teamUntagged * 100) / 100,
      coveragePercent: 70,
      values: [
        { tagValue: 'platform-engineering', spendUsd: Math.round(teamTagged * 0.45 * 100) / 100, percentage: 31, resourceCount: 30 },
        { tagValue: 'frontend-team', spendUsd: Math.round(teamTagged * 0.30 * 100) / 100, percentage: 21, resourceCount: 15 },
        { tagValue: 'data-science', spendUsd: Math.round(teamTagged * 0.25 * 100) / 100, percentage: 18, resourceCount: 11 },
        { tagValue: '(untagged)', spendUsd: Math.round(teamUntagged * 100) / 100, percentage: 30, resourceCount: 20 },
      ],
    },
  ];

  const overallGovernanceScore = Math.round((78 + 65 + 70) / 3);

  return {
    governanceScorePercent: overallGovernanceScore,
    totalAnalyzedSpendUsd: Math.round(safeSpend * 100) / 100,
    untaggedSpendUsd: Math.round(envUntagged * 100) / 100,
    dimensions,
    untaggedWarnings: [
      {
        serviceName: 'Amazon EC2',
        resourceType: 'Compute Instance',
        estimatedMonthlySpend: Math.round(envUntagged * 0.45),
        recommendation: 'Missing Environment and Owner tags. Enforce AWS Organizations Tag Policy to block untagged instance creation.',
      },
      {
        serviceName: 'Amazon EBS',
        resourceType: 'Storage Volume',
        estimatedMonthlySpend: Math.round(envUntagged * 0.30),
        recommendation: 'Standalone EBS volumes lack project tags. Enable auto-tag propagation on EC2 launch templates.',
      },
      {
        serviceName: 'Amazon S3',
        resourceType: 'Storage Bucket',
        estimatedMonthlySpend: Math.round(envUntagged * 0.25),
        recommendation: 'Buckets created without CostCenter tag. Apply Terraform default_tags block on AWS provider.',
      },
    ],
  };
}
