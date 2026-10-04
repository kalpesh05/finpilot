export type QuotaStatus = 'healthy' | 'warning' | 'breached';

export interface QuotaAlertEvent {
  teamId: string;
  teamName: string;
  thresholdType: 'soft_warning' | 'hard_breach';
  thresholdPercent: number;
  spendUsd: number;
  quotaUsd: number;
  dispatchedAt: string;
  channel: string;
  payloadSnippet: string;
}

export interface TeamQuota {
  id: string;
  teamName: string;
  departmentHead: string;
  costCenter: string;
  awsAccountIds: string[];
  allocatedMonthlyQuotaUsd: number;
  softLimitPercent: number; // e.g. 80
  hardLimitPercent: number; // e.g. 100
  currentMonthSpendUsd: number;
  projectedMonthEndSpendUsd: number;
  burnRateDailyUsd: number;
  utilizationPercent: number;
  varianceUsd: number; // Positive = surplus, Negative = deficit
  status: QuotaStatus;
  slackChannel: string;
  notificationEmail: string;
  recentAlertEvent?: QuotaAlertEvent;
}

export interface DailyBurnDownPoint {
  day: number; // 1..30
  dateStr: string; // YYYY-MM-DD
  idealBurnUsd: number; // Linear burn curve
  actualBurnUsd: number; // Cumulative actual spend
  projectedBurnUsd: number; // Extrapolated run-rate
  quotaCeilingUsd: number; // Organization quota ceiling
}

export interface QuotaSummary {
  totalOrgQuotaUsd: number;
  totalOrgSpendUsd: number;
  totalOrgUtilizationPercent: number;
  netVarianceUsd: number;
  healthyTeamsCount: number;
  warningTeamsCount: number;
  breachedTeamsCount: number;
  teams: TeamQuota[];
  burnDownSeries: DailyBurnDownPoint[];
  terraformBudgetsSnippet: string;
  cliBudgetCommand: string;
  awsAccountId?: string;
  awsAccountName?: string;
}

export interface UpdateQuotaPayload {
  teamId: string;
  allocatedMonthlyQuotaUsd?: number;
  softLimitPercent?: number;
  hardLimitPercent?: number;
  departmentHead?: string;
  slackChannel?: string;
  notificationEmail?: string;
}
