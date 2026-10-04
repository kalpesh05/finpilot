export type CloudWatchAlarmState = 'OK' | 'ALARM' | 'INSUFFICIENT_DATA';
export type AlarmSeverity = 'critical' | 'warning' | 'info';
export type AlarmCategory = 'cost' | 'performance' | 'reliability' | 'security';
export type TelemetryTimeRange = '1h' | '24h' | '7d' | '30d';

export interface MetricDataPoint {
  timestamp: string;
  value: number;
  unit?: string;
}

export interface CloudWatchMetricSeries {
  id: string;
  service: string; // e.g. 'ec2', 'rds', 'lambda', 'nat', 's3'
  serviceDisplayName: string;
  namespace: string; // e.g. 'AWS/EC2', 'AWS/RDS'
  metricName: string;
  displayName: string;
  unit: string;
  color: string;
  datapoints: MetricDataPoint[];
  current: number;
  average: number;
  peak: number;
  min: number;
  change24hPercent: number;
}

export interface CloudWatchAlarmItem {
  id: string;
  alarmName: string;
  alarmArn?: string;
  description: string;
  namespace: string;
  metricName: string;
  service: string;
  stateValue: CloudWatchAlarmState;
  stateReason: string;
  severity: AlarmSeverity;
  threshold: number;
  comparisonOperator: 'GreaterThanOrEqualToThreshold' | 'GreaterThanThreshold' | 'LessThanThreshold' | 'LessThanOrEqualToThreshold';
  evaluationPeriods: number;
  periodSeconds: number;
  statistic: 'Average' | 'Sum' | 'Maximum' | 'Minimum' | 'SampleCount';
  updatedAt: string;
}

export interface CostMetricCorrelation {
  id: string;
  serviceKey: string;
  serviceName: string;
  metricName: string;
  metricDisplayName: string;
  correlationScore: number; // -1.0 to 1.0 (Pearson correlation)
  surgeAttributionPercent: number; // e.g. 78% of cost spike explained by this metric
  costDeltaUsd: number;
  metricDeltaPercent: number;
  primaryDate: string;
  impactSummary: string;
  recommendation: string;
}

export interface FinOpsAlarmTemplate {
  id: string;
  title: string;
  service: string;
  category: AlarmCategory;
  description: string;
  metricName: string;
  namespace: string;
  statistic: 'Average' | 'Sum' | 'Maximum' | 'Minimum';
  periodSeconds: number;
  evaluationPeriods: number;
  threshold: number;
  comparisonOperator: 'GreaterThanOrEqualToThreshold' | 'GreaterThanThreshold' | 'LessThanThreshold' | 'LessThanOrEqualToThreshold';
  unit: string;
  severity: AlarmSeverity;
  terraformSnippet: string;
  awsCliSnippet: string;
  cloudformationSnippet: string;
}

export interface LogGroupCostAttribution {
  logGroupName: string;
  serviceOrigin: string;
  retentionDays: number | 'Never Expire';
  storedBytesGb: number;
  monthlyIngestionGb: number;
  monthlyIngestionCostUsd: number;
  monthlyStorageCostUsd: number;
  totalMonthlyCostUsd: number;
  shareOfTotalLogSpendPct: number;
  culpritPattern: 'DEBUG_FLOOD' | 'UNROTATED_LEGACY' | 'HIGH_VOLUME_VENDED' | 'NORMAL';
  remediationAdvice: string;
  recommendedRetentionDays: number;
  potentialMonthlySavingsUsd: number;
  cliRemediationCommand: string;
  terraformSnippet: string;
}

export interface CloudWatchTelemetryOverview {
  tenantId: string;
  timeRange: TelemetryTimeRange;
  generatedAt: string;
  metrics: CloudWatchMetricSeries[];
  alarms: CloudWatchAlarmItem[];
  correlations: CostMetricCorrelation[];
  templates: FinOpsAlarmTemplate[];
  logAttributions?: LogGroupCostAttribution[];
  summary: {
    totalAlarms: number;
    activeAlarms: number;
    okAlarms: number;
    insufficientDataAlarms: number;
    monitoredServices: number;
    telemetryHealthScore: number; // 0 - 100
  };
}
