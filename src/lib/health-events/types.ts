export type HealthEventCategory = 'scheduledChange' | 'accountNotification' | 'issue';
export type HealthEventStatus = 'open' | 'upcoming' | 'closed';
export type HealthEventUrgency = 'critical' | 'high' | 'medium' | 'low';
export type SupportTier = 'business_enterprise' | 'basic_developer';

export interface AffectedEntity {
  entityValue: string; // e.g. i-0a8b9c1d2e3f4g, prod-db-primary
  entityType: string;  // instance, db-instance, lambda-function, eks-cluster
  status: 'IMPAIRED' | 'PENDING' | 'RESOLVED';
  tags?: Record<string, string>;
}

export interface FinancialImpact {
  riskType: 'FORCED_UPGRADE_COST' | 'EXTENDED_SUPPORT_FEE' | 'OUTAGE_RISK' | 'PERFORMANCE_DEGRADATION';
  estimatedCostUsd: number;
  description: string;
}

export interface RemediationPlaybook {
  summary: string;
  terraformSnippet: string;
  cliSnippet: string;
  consoleSteps: string[];
  zeroDowntimePossible: boolean;
  estimatedEffortMinutes: number;
}

export interface AwsHealthEvent {
  arn: string;
  service: string; // EC2, RDS, LAMBDA, EKS, CLOUDFRONT, EBS
  eventTypeCode: string;
  eventTypeCategory: HealthEventCategory;
  region: string;
  startTime: string;
  endTime?: string;
  statusCode: HealthEventStatus;
  urgency: HealthEventUrgency;
  daysRemaining: number;
  summary: string;
  description: string;
  affectedEntities: AffectedEntity[];
  financialImpact: FinancialImpact;
  remediation: RemediationPlaybook;
}

export interface DeprecationRadarItem {
  id: string;
  technology: string;
  currentVersion: string;
  recommendedVersion: string;
  category: 'database' | 'runtime' | 'kubernetes' | 'networking';
  eolDate: string;
  daysRemaining: number;
  extendedSupportFeePerUnit: string;
  affectedResourcesCount: number;
  totalMonthlyRiskUsd: number;
  upgradeComplexity: 'low' | 'medium' | 'high';
  upgradeDocsUrl: string;
}

export interface RegionalStatusItem {
  regionCode: string;
  regionName: string;
  status: 'operational' | 'degraded' | 'maintenance';
  impairedServicesCount: number;
  activeIncidentsCount: number;
  latencyMs: number;
}

export interface SupportTierStatus {
  tier: SupportTier;
  personalizedEventsAvailable: boolean;
  reason: string;
  upgradeLink: string;
}

export interface HealthEventsSummary {
  overallHealthScore: number; // 0 - 100
  totalOpenEvents: number;
  criticalUrgentCount: number;
  scheduledMaintenances: number;
  upcomingDeprecations: number;
  totalFinancialExposureUsd: number;
  supportTier: SupportTierStatus;
  events: AwsHealthEvent[];
  deprecationRadar: DeprecationRadarItem[];
  regionalStatus: RegionalStatusItem[];
  lastEvaluatedAt: string;
  awsAccountId?: string;
  awsAccountName?: string;
}
