export type CheckStatus = 'ok' | 'warning' | 'error' | 'not_available';
export type TrustedAdvisorPillar =
  | 'cost_optimizing'
  | 'security'
  | 'fault_tolerance'
  | 'performance'
  | 'service_limits';

export interface FlaggedResource {
  id: string;
  region: string;
  status: string;
  details: string[];
}

export interface RemediationPlaybook {
  summary: string;
  cliSnippet: string;
  terraformSnippet?: string;
}

export interface TrustedAdvisorCheck {
  id: string;
  name: string;
  category: TrustedAdvisorPillar;
  status: CheckStatus;
  resourcesSummary: {
    flagged: number;
    ignored: number;
    suppressed: number;
    total: number;
  };
  estimatedMonthlySavingsUsd?: number;
  description: string;
  flaggedResources: FlaggedResource[];
  remediationPlaybook: RemediationPlaybook;
}

export interface ServiceQuotaItem {
  quotaCode: string;
  serviceCode: string; // ec2, vpc, s3, dynamodb
  serviceName: string;
  quotaName: string;
  currentValue: number;
  limitValue: number;
  unit: string;
  utilizationPercent: number;
  status: 'healthy' | 'approaching_limit' | 'critical';
  isAdjustable: boolean;
  cliIncreaseCommand: string;
  consoleIncreaseUrl: string;
}

export interface PillarStat {
  pillar: TrustedAdvisorPillar;
  name: string;
  passed: number;
  warning: number;
  error: number;
  total: number;
}

export interface TrustedAdvisorSummary {
  overallScore: number; // 0-100
  totalChecksEvaluated: number;
  checksPassed: number;
  checksWarning: number;
  checksError: number;
  totalPotentialSavingsUsd: number;
  quotasAtRiskCount: number;
  supportTier: {
    tier: 'business_enterprise' | 'basic_developer';
    fullChecksAvailable: boolean;
    note: string;
  };
  pillars: Record<TrustedAdvisorPillar, PillarStat>;
  checks: TrustedAdvisorCheck[];
  serviceQuotas: ServiceQuotaItem[];
  lastEvaluatedAt: string;
  awsAccountId?: string;
  awsAccountName?: string;
}
