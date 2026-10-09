import {
  UnitEconomicsSummary,
  UnitCostMetric,
  FeatureCogsItem,
  GrossMarginOverview,
  TenantProfitabilityAudit,
} from './types';

// SaaS Core Financial Baseline
const TOTAL_CLOUD_SPEND_USD = 2166.78;
const MONTHLY_REVENUE_MRR_USD = 28500.0;

// Business Operational Volumes
const ACTIVE_TENANTS = 1250;
const MONTHLY_API_CALLS_MILLIONS = 48.5;
const MONTHLY_TRANSACTIONS = 320000;
const MONTHLY_DATA_GB = 48500;

export function getUnitEconomicsSummary(
  tenantId = 'default-tenant',
  healthFilter = 'all',
  customCloudSpendUsd?: number
): UnitEconomicsSummary {
  const totalCloudSpend = customCloudSpendUsd !== undefined ? customCloudSpendUsd : TOTAL_CLOUD_SPEND_USD;

  // 1. Gross Margin Overview
  const grossProfitUsd = MONTHLY_REVENUE_MRR_USD - totalCloudSpend;
  const grossMarginPercent =
    Math.round((grossProfitUsd / MONTHLY_REVENUE_MRR_USD) * 1000) / 10;

  let marginStatus: 'elite' | 'healthy' | 'warning' | 'critical' = 'healthy';
  if (grossMarginPercent >= 85) marginStatus = 'elite';
  else if (grossMarginPercent >= 75) marginStatus = 'healthy';
  else if (grossMarginPercent >= 60) marginStatus = 'warning';
  else marginStatus = 'critical';

  const grossMargin: GrossMarginOverview = {
    monthlyRecurringRevenueUsd: MONTHLY_REVENUE_MRR_USD,
    totalCloudCogsUsd: Math.round(totalCloudSpend * 100) / 100,
    grossProfitUsd: Math.round(grossProfitUsd * 100) / 100,
    grossMarginPercent,
    industryBenchmarkPercent: 80.0,
    marginStatus,
  };

  // 2. Unit Cost Metrics
  const costPerTenant = Math.round((totalCloudSpend / ACTIVE_TENANTS) * 100) / 100;
  const costPerMillionApis =
    Math.round((totalCloudSpend / MONTHLY_API_CALLS_MILLIONS) * 100) / 100;
  const costPerTransaction =
    Math.round((totalCloudSpend / MONTHLY_TRANSACTIONS) * 10000) / 10000;
  const costPerGb = Math.round((totalCloudSpend / MONTHLY_DATA_GB) * 1000) / 1000;

  const unitMetrics: UnitCostMetric[] = [
    {
      key: 'cost_per_tenant',
      label: 'Cost per Active Tenant',
      unitCostUsd: costPerTenant,
      unitName: 'tenant/mo',
      monthlyVolume: ACTIVE_TENANTS,
      monthlyTotalUsd: TOTAL_CLOUD_SPEND_USD,
      trendWeekOverWeekPercent: -4.2, // efficiency improvement
    },
    {
      key: 'cost_per_million_apis',
      label: 'Cost per 1M API Invocations',
      unitCostUsd: costPerMillionApis,
      unitName: '1M requests',
      monthlyVolume: MONTHLY_API_CALLS_MILLIONS,
      monthlyTotalUsd: TOTAL_CLOUD_SPEND_USD,
      trendWeekOverWeekPercent: -2.8,
    },
    {
      key: 'cost_per_transaction',
      label: 'Cost per Processed Checkout',
      unitCostUsd: costPerTransaction,
      unitName: 'transaction',
      monthlyVolume: MONTHLY_TRANSACTIONS,
      monthlyTotalUsd: TOTAL_CLOUD_SPEND_USD,
      trendWeekOverWeekPercent: -6.5,
    },
    {
      key: 'cost_per_gb_data',
      label: 'Cost per GB Ingested & Stored',
      unitCostUsd: costPerGb,
      unitName: 'GB processed',
      monthlyVolume: MONTHLY_DATA_GB,
      monthlyTotalUsd: TOTAL_CLOUD_SPEND_USD,
      trendWeekOverWeekPercent: +1.2,
    },
  ];

  // 3. Feature-Level Product COGS (sums to $2,166.78)
  const featureCogs: FeatureCogsItem[] = [
    {
      featureId: 'feat-core-api',
      featureName: 'Core API & Microservices Mesh',
      description: 'Customer gateway, containerized worker pods, and ingress routing',
      awsServices: ['EC2', 'EKS', 'Application Load Balancer'],
      monthlyCostUsd: 720.1,
      percentOfTotalSpend: Math.round((720.1 / TOTAL_CLOUD_SPEND_USD) * 1000) / 10,
      costDriver: 'REST/GraphQL API Invocations',
      unitMetricValue: '$14.85 / 1M calls',
    },
    {
      featureId: 'feat-fraud-detection',
      featureName: 'Real-Time Fraud Detection & Scoring',
      description: 'Event-driven risk scoring algorithms and payment ledger verification',
      awsServices: ['Lambda', 'DynamoDB', 'SageMaker'],
      monthlyCostUsd: 612.4,
      percentOfTotalSpend: Math.round((612.4 / TOTAL_CLOUD_SPEND_USD) * 1000) / 10,
      costDriver: 'Payment Transactions Evaluated',
      unitMetricValue: '$0.0019 / transaction',
    },
    {
      featureId: 'feat-analytics-lake',
      featureName: 'Analytics Pipeline & Data Lake',
      description: 'Parquet partitioning, customer reporting queries, and log indexing',
      awsServices: ['S3', 'Athena', 'EMR Serverless'],
      monthlyCostUsd: 485.0,
      percentOfTotalSpend: Math.round((485.0 / TOTAL_CLOUD_SPEND_USD) * 1000) / 10,
      costDriver: 'Raw Telemetry Bytes Ingested',
      unitMetricValue: '$0.010 / GB analyzed',
    },
    {
      featureId: 'feat-database-persistence',
      featureName: 'Database & High-Speed Cache',
      description: 'Transactional Aurora PostgreSQL clusters and in-memory Redis clusters',
      awsServices: ['Aurora RDS', 'ElastiCache Redis'],
      monthlyCostUsd: 349.28,
      percentOfTotalSpend: Math.round((349.28 / TOTAL_CLOUD_SPEND_USD) * 1000) / 10,
      costDriver: 'Active Enterprise Tenant Seats',
      unitMetricValue: '$0.28 / tenant seat',
    },
  ];

  // 4. Customer Profitability Audits
  const allTenants: TenantProfitabilityAudit[] = [
    {
      tenantId: 'cust-acme-global',
      tenantName: 'Acme Global Retail Inc.',
      planTier: 'Enterprise',
      monthlyRevenueUsd: 1499.0,
      attributedCloudCostUsd: 184.2,
      netGrossProfitUsd: 1314.8,
      grossMarginPercent: 87.7,
      marginHealth: 'healthy',
      suggestedRemediation: 'Account healthy. Eligible for multi-year prepaid enterprise discount.',
    },
    {
      tenantId: 'cust-fintech-neopay',
      tenantName: 'FinTech NeoPay Ltd.',
      planTier: 'Enterprise',
      monthlyRevenueUsd: 2499.0,
      attributedCloudCostUsd: 310.5,
      netGrossProfitUsd: 2188.5,
      grossMarginPercent: 87.6,
      marginHealth: 'healthy',
      suggestedRemediation: 'Prime tier customer. High query caching hit rate (94%).',
    },
    {
      tenantId: 'cust-logi-trans',
      tenantName: 'LogiTrans Freight Logistics',
      planTier: 'Growth',
      monthlyRevenueUsd: 499.0,
      attributedCloudCostUsd: 72.1,
      netGrossProfitUsd: 426.9,
      grossMarginPercent: 85.5,
      marginHealth: 'healthy',
      suggestedRemediation: 'Healthy unit economics. Upsell to Enterprise tier for dedicated support.',
    },
    {
      tenantId: 'cust-nova-stream',
      tenantName: 'NovaStream Digital Media',
      planTier: 'Enterprise',
      monthlyRevenueUsd: 999.0,
      attributedCloudCostUsd: 740.0,
      netGrossProfitUsd: 259.0,
      grossMarginPercent: 25.9,
      marginHealth: 'warning',
      suggestedRemediation: 'High S3 outbound egress volume. Apply CloudFront egress rate contract addendum.',
    },
    {
      tenantId: 'cust-omni-data',
      tenantName: 'OmniData Scraping Corp',
      planTier: 'Growth',
      monthlyRevenueUsd: 299.0,
      attributedCloudCostUsd: 485.6,
      netGrossProfitUsd: -186.6,
      grossMarginPercent: -62.4,
      marginHealth: 'critical',
      suggestedRemediation: 'UNPROFITABLE SUBSIDY! Heavy unthrottled API polling. Enforce fair-use rate limiting or billable overage.',
    },
    {
      tenantId: 'cust-bio-health',
      tenantName: 'BioHealth Genomics Group',
      planTier: 'Enterprise',
      monthlyRevenueUsd: 3200.0,
      attributedCloudCostUsd: 245.0,
      netGrossProfitUsd: 2955.0,
      grossMarginPercent: 92.3,
      marginHealth: 'healthy',
      suggestedRemediation: 'Highest margin customer. Showcase in quarterly executive FinOps review.',
    },
    {
      tenantId: 'cust-quick-bite',
      tenantName: 'QuickBite Express Delivery',
      planTier: 'Growth',
      monthlyRevenueUsd: 499.0,
      attributedCloudCostUsd: 380.0,
      netGrossProfitUsd: 119.0,
      grossMarginPercent: 23.8,
      marginHealth: 'warning',
      suggestedRemediation: 'Excessive synchronous status polling. Migrate client to WebSocket or Webhook events.',
    },
    {
      tenantId: 'cust-cloud-scale',
      tenantName: 'CloudScale NextGen Labs',
      planTier: 'Starter',
      monthlyRevenueUsd: 99.0,
      attributedCloudCostUsd: 12.4,
      netGrossProfitUsd: 86.6,
      grossMarginPercent: 87.5,
      marginHealth: 'healthy',
      suggestedRemediation: 'Self-serve low-cost tenant. Automated onboarding performing efficiently.',
    },
  ];

  let filteredTenants = allTenants;
  if (healthFilter !== 'all') {
    filteredTenants = allTenants.filter((t) => t.marginHealth === healthFilter);
  }

  return {
    tenantId,
    generatedAt: new Date().toISOString(),
    totalMonthlySpendUsd: TOTAL_CLOUD_SPEND_USD,
    grossMargin,
    unitMetrics,
    featureCogs,
    tenantAudits: filteredTenants,
  };
}
