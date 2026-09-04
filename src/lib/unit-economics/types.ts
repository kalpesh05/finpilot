export interface UnitCostMetric {
  key: string;
  label: string;
  unitCostUsd: number;
  unitName: string;
  monthlyVolume: number;
  monthlyTotalUsd: number;
  trendWeekOverWeekPercent: number;
}

export interface FeatureCogsItem {
  featureId: string;
  featureName: string;
  description: string;
  awsServices: string[];
  monthlyCostUsd: number;
  percentOfTotalSpend: number;
  costDriver: string;
  unitMetricValue: string;
}

export interface GrossMarginOverview {
  monthlyRecurringRevenueUsd: number;
  totalCloudCogsUsd: number;
  grossProfitUsd: number;
  grossMarginPercent: number;
  industryBenchmarkPercent: number;
  marginStatus: 'elite' | 'healthy' | 'warning' | 'critical';
}

export interface TenantProfitabilityAudit {
  tenantId: string;
  tenantName: string;
  planTier: 'Enterprise' | 'Growth' | 'Starter';
  monthlyRevenueUsd: number;
  attributedCloudCostUsd: number;
  netGrossProfitUsd: number;
  grossMarginPercent: number;
  marginHealth: 'healthy' | 'warning' | 'critical';
  suggestedRemediation: string;
}

export interface UnitEconomicsSummary {
  tenantId: string;
  generatedAt: string;
  totalMonthlySpendUsd: number;
  grossMargin: GrossMarginOverview;
  unitMetrics: UnitCostMetric[];
  featureCogs: FeatureCogsItem[];
  tenantAudits: TenantProfitabilityAudit[];
}
