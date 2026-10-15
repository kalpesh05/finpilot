export type TrapSeverity = 'critical' | 'warning' | 'info';

export type ServiceCategory =
  | 'compute'
  | 'storage'
  | 'database'
  | 'networking'
  | 'observability'
  | 'serverless'
  | 'ai_ml';

export interface AwsPricingDimension {
  name: string;
  unit: string;
  rateUsd: number;
  description: string;
  billingCadence: 'hourly' | 'monthly' | 'per_gb' | 'per_request' | 'per_million_tokens';
}

export interface AwsDocTrap {
  id: string;
  serviceKey: string;
  serviceName: string;
  category: ServiceCategory;
  title: string;
  severity: TrapSeverity;
  summary: string;
  docQuote: string;
  officialDocUrl: string;
  pricingDocUrl: string;
  blindSpot: string; // Why people miss or forget reading this
  potentialMonthlyImpactDescription: string;
  mitigationPlaybook: string;
  affectedResourceTypes: string[];
  remediationRoute?: string;
  remediationActionLabel?: string;
}

export interface AwsDocUpdate {
  id: string;
  date: string;
  serviceKey: string;
  serviceName: string;
  title: string;
  summary: string;
  beforeTerms: string;
  afterTerms: string;
  officialAnnouncementUrl: string;
  isPriceIncrease: boolean;
  impactLevel: 'high' | 'medium' | 'low';
  impactedResourceTypes: string[];
}

export interface ServicePricingDocProfile {
  serviceKey: string;
  serviceName: string;
  category: ServiceCategory;
  officialDocUrl: string;
  pricingDocUrl: string;
  lastScrapedAt: string;
  overviewSummary: string;
  baseDimensions: AwsPricingDimension[];
  docTraps: AwsDocTrap[];
  recentUpdates: AwsDocUpdate[];
}

export interface AccountPricingExposure {
  trapId: string;
  serviceKey: string;
  serviceName: string;
  title: string;
  severity: TrapSeverity;
  affectedCount: number;
  estimatedMonthlyCostUsd: number;
  affectedResourceSummaries: string[];
  recommendation: string;
  remediationRoute?: string;
  remediationActionLabel?: string;
  docQuote: string;
  officialDocUrl: string;
}

export interface PricingRadarSummary {
  success: boolean;
  timestamp: string;
  totalExposedResources: number;
  totalMonthlyExposureUsd: number;
  criticalTrapCount: number;
  warningTrapCount: number;
  infoTrapCount: number;
  servicesAnalyzedCount: number;
  profiles: ServicePricingDocProfile[];
  liveExposures: AccountPricingExposure[];
  recentUpdates: AwsDocUpdate[];
}
