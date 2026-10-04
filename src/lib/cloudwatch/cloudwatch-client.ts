import { db } from '../db';
import {
  CloudWatchAlarmItem,
  CloudWatchMetricSeries,
  CloudWatchTelemetryOverview,
  MetricDataPoint,
  TelemetryTimeRange,
  LogGroupCostAttribution,
} from './types';
import { FINOPS_ALARM_TEMPLATES } from './alarm-templates';
import { correlateMetricsWithCosts } from './cost-correlator';

/**
 * Generates synthetic telemetry datapoints based on timeRange and base curves
 */
function generateDataPoints(
  timeRange: TelemetryTimeRange,
  baseValue: number,
  variancePct: number,
  spikeAt?: number,
  spikeMultiplier = 2.5
): { datapoints: MetricDataPoint[]; current: number; average: number; peak: number; min: number; change24hPercent: number } {
  const points: MetricDataPoint[] = [];
  const now = new Date();

  let count = 24;
  let stepMs = 3600 * 1000; // 1 hour steps
  let formatTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:00`;

  if (timeRange === '1h') {
    count = 12;
    stepMs = 5 * 60 * 1000; // 5 min steps
    formatTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } else if (timeRange === '24h') {
    count = 24;
    stepMs = 3600 * 1000; // 1 hr steps
    formatTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:00`;
  } else if (timeRange === '7d') {
    count = 7;
    stepMs = 24 * 3600 * 1000; // 1 day steps
    formatTime = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
  } else if (timeRange === '30d') {
    count = 30;
    stepMs = 24 * 3600 * 1000; // 1 day steps
    formatTime = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
  }

  for (let i = count - 1; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - i * stepMs);
    // Smooth periodic wave + noise
    const sinWave = Math.sin((i / count) * Math.PI * 2);
    let val = baseValue * (1 + sinWave * variancePct);

    // Apply surge spike if requested
    if (spikeAt !== undefined && Math.abs(i - spikeAt) <= 1) {
      val = baseValue * spikeMultiplier * (1 - Math.abs(i - spikeAt) * 0.2);
    }

    val = Math.max(0.1, Math.round(val * 10) / 10);
    points.push({
      timestamp: formatTime(timestamp),
      value: val,
    });
  }

  const values = points.map((p) => p.value);
  const current = values[values.length - 1];
  const peak = Math.max(...values);
  const min = Math.min(...values);
  const average = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
  const firstVal = values[0] || 1;
  const change24hPercent = Math.round(((current - firstVal) / firstVal) * 100);

  return {
    datapoints: points,
    current,
    average,
    peak,
    min,
    change24hPercent,
  };
}

/**
 * Returns telemetry metric series across core AWS services
 */
export function buildMetricSeries(timeRange: TelemetryTimeRange): CloudWatchMetricSeries[] {
  const ec2CpuStats = generateDataPoints(timeRange, 28.4, 0.18, 4, 2.2);
  const ec2NetStats = generateDataPoints(timeRange, 142.0, 0.25, 6, 2.8);
  const rdsCpuStats = generateDataPoints(timeRange, 36.2, 0.15, 8, 1.8);
  const rdsConnStats = generateDataPoints(timeRange, 84.0, 0.22, 5, 2.1);
  const rdsFreeStorageStats = generateDataPoints(timeRange, 42.5, 0.05); // GB
  const lambdaInvocStats = generateDataPoints(timeRange, 48.5, 0.35, 14, 3.4); // k
  const lambdaErrStats = generateDataPoints(timeRange, 1.2, 0.4, 14, 4.5); // %
  const lambdaDurStats = generateDataPoints(timeRange, 210.0, 0.2, 14, 1.9); // ms
  const natBytesStats = generateDataPoints(timeRange, 68.4, 0.3, 18, 3.8); // GB
  const natConnStats = generateDataPoints(timeRange, 1250, 0.2, 18, 2.2);

  return [
    {
      id: 'ec2-cpu',
      service: 'ec2',
      serviceDisplayName: 'Amazon EC2',
      namespace: 'AWS/EC2',
      metricName: 'CPUUtilization',
      displayName: 'Compute Fleet Average CPU',
      unit: '%',
      color: '#3b82f6', // blue
      ...ec2CpuStats,
    },
    {
      id: 'ec2-net-out',
      service: 'ec2',
      serviceDisplayName: 'Amazon EC2',
      namespace: 'AWS/EC2',
      metricName: 'NetworkOut',
      displayName: 'Fleet Network Egress',
      unit: 'MB/s',
      color: '#0ea5e9', // light blue
      ...ec2NetStats,
    },
    {
      id: 'rds-cpu',
      service: 'rds',
      serviceDisplayName: 'Amazon RDS',
      namespace: 'AWS/RDS',
      metricName: 'CPUUtilization',
      displayName: 'Primary Postgres CPU',
      unit: '%',
      color: '#8b5cf6', // purple
      ...rdsCpuStats,
    },
    {
      id: 'rds-connections',
      service: 'rds',
      serviceDisplayName: 'Amazon RDS',
      namespace: 'AWS/RDS',
      metricName: 'DatabaseConnections',
      displayName: 'Active DB Client Connections',
      unit: 'Sockets',
      color: '#a855f7', // violet
      ...rdsConnStats,
    },
    {
      id: 'rds-free-storage',
      service: 'rds',
      serviceDisplayName: 'Amazon RDS',
      namespace: 'AWS/RDS',
      metricName: 'FreeStorageSpace',
      displayName: 'Free DB Storage Remaining',
      unit: 'GB',
      color: '#10b981', // green
      ...rdsFreeStorageStats,
    },
    {
      id: 'lambda-invocations',
      service: 'lambda',
      serviceDisplayName: 'AWS Lambda',
      namespace: 'AWS/Lambda',
      metricName: 'Invocations',
      displayName: 'Serverless Function Invocations',
      unit: 'k calls',
      color: '#f59e0b', // amber
      ...lambdaInvocStats,
    },
    {
      id: 'lambda-errors',
      service: 'lambda',
      serviceDisplayName: 'AWS Lambda',
      namespace: 'AWS/Lambda',
      metricName: 'Errors',
      displayName: 'Lambda Execution Error Rate',
      unit: '%',
      color: '#ef4444', // red
      ...lambdaErrStats,
    },
    {
      id: 'lambda-duration',
      service: 'lambda',
      serviceDisplayName: 'AWS Lambda',
      namespace: 'AWS/Lambda',
      metricName: 'Duration',
      displayName: 'P95 Execution Latency',
      unit: 'ms',
      color: '#f97316', // orange
      ...lambdaDurStats,
    },
    {
      id: 'nat-bytes-out',
      service: 'nat',
      serviceDisplayName: 'NAT Gateway / VPC',
      namespace: 'AWS/NATGateway',
      metricName: 'BytesOutToDestination',
      displayName: 'Cross-AZ & Internet Egress',
      unit: 'GB/day',
      color: '#ec4899', // pink
      ...natBytesStats,
    },
    {
      id: 'nat-active-conn',
      service: 'nat',
      serviceDisplayName: 'NAT Gateway / VPC',
      namespace: 'AWS/NATGateway',
      metricName: 'ActiveConnectionCount',
      displayName: 'NAT Active Concurrent Sockets',
      unit: 'Conns',
      color: '#06b6d4', // cyan
      ...natConnStats,
    },
  ];
}

/**
 * Returns active CloudWatch alarms inventory
 */
export function getActiveAlarms(): CloudWatchAlarmItem[] {
  return [
    {
      id: 'alm-nat-egress',
      alarmName: 'finops-nat-gateway-runaway-egress',
      description: 'Triggered when NAT Gateway outbound bytes exceeds 50GB/day across private subnets.',
      namespace: 'AWS/NATGateway',
      metricName: 'BytesOutToDestination',
      service: 'NAT Gateway',
      stateValue: 'ALARM',
      stateReason: 'Threshold Crossed: 1 datapoint [68.4GB] was greater than or equal to threshold (50.0GB).',
      severity: 'critical',
      threshold: 50.0,
      comparisonOperator: 'GreaterThanOrEqualToThreshold',
      evaluationPeriods: 1,
      periodSeconds: 3600,
      statistic: 'Sum',
      updatedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    },
    {
      id: 'alm-ec2-zombie',
      alarmName: 'finops-ec2-idle-zombie-alert',
      description: 'Identifies instances with sustained average CPU below 5% for over 48 hours.',
      namespace: 'AWS/EC2',
      metricName: 'CPUUtilization',
      service: 'EC2',
      stateValue: 'ALARM',
      stateReason: 'Threshold Crossed: 48 datapoints averaged 3.8% CPU, which is <= 5.0%.',
      severity: 'warning',
      threshold: 5.0,
      comparisonOperator: 'LessThanOrEqualToThreshold',
      evaluationPeriods: 48,
      periodSeconds: 3600,
      statistic: 'Average',
      updatedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    },
    {
      id: 'alm-lambda-errors',
      alarmName: 'finops-lambda-error-rate-guard',
      description: 'Fires when Lambda invocation error rate breaches 2.0% within a 15-minute window.',
      namespace: 'AWS/Lambda',
      metricName: 'Errors',
      service: 'Lambda',
      stateValue: 'OK',
      stateReason: 'Threshold Not Crossed: Datapoint 1.2% is below threshold of 2.0%.',
      severity: 'warning',
      threshold: 2.0,
      comparisonOperator: 'GreaterThanOrEqualToThreshold',
      evaluationPeriods: 3,
      periodSeconds: 300,
      statistic: 'Average',
      updatedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    },
    {
      id: 'alm-rds-free-disk',
      alarmName: 'finops-rds-storage-exhaustion-risk',
      description: 'Warns if primary PostgreSQL storage falls below 10GB free space.',
      namespace: 'AWS/RDS',
      metricName: 'FreeStorageSpace',
      service: 'RDS',
      stateValue: 'OK',
      stateReason: 'Threshold Not Crossed: Current free storage is 42.5GB (Threshold: 10GB).',
      severity: 'critical',
      threshold: 10.0,
      comparisonOperator: 'LessThanOrEqualToThreshold',
      evaluationPeriods: 3,
      periodSeconds: 300,
      statistic: 'Minimum',
      updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 'alm-ebs-burst',
      alarmName: 'finops-ebs-gp2-burst-exhausted',
      description: 'Flags gp2 volumes that have exhausted burst credits to recommend gp3 conversion.',
      namespace: 'AWS/EBS',
      metricName: 'BurstBalance',
      service: 'EBS',
      stateValue: 'OK',
      stateReason: 'Threshold Not Crossed: Burst balance healthy at 98.4%.',
      severity: 'info',
      threshold: 20.0,
      comparisonOperator: 'LessThanOrEqualToThreshold',
      evaluationPeriods: 2,
      periodSeconds: 300,
      statistic: 'Average',
      updatedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    },
    {
      id: 'alm-billing-charges',
      alarmName: 'finops-monthly-cloud-spend-cap',
      description: 'Executive billing alert triggered when total AWS account spend surpasses budget threshold.',
      namespace: 'AWS/Billing',
      metricName: 'EstimatedCharges',
      service: 'Billing',
      stateValue: 'INSUFFICIENT_DATA',
      stateReason: 'Insufficient datapoints received from us-east-1 billing metric within recent evaluation period.',
      severity: 'critical',
      threshold: 15000.0,
      comparisonOperator: 'GreaterThanOrEqualToThreshold',
      evaluationPeriods: 1,
      periodSeconds: 21600,
      statistic: 'Maximum',
      updatedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    },
  ];
}

/**
 * Orchestrates full CloudWatch telemetry overview with cost correlations and health score
 */
export async function getCloudWatchTelemetryOverview(
  tenantId: string,
  timeRange: TelemetryTimeRange = '24h',
  serviceFilter = 'all',
  customAlarms?: CloudWatchAlarmItem[]
): Promise<CloudWatchTelemetryOverview> {
  // 1. Fetch metrics
  let allMetrics = buildMetricSeries(timeRange);

  if (serviceFilter !== 'all') {
    allMetrics = allMetrics.filter((m) => m.service === serviceFilter);
  }

  // 2. Fetch active alarms
  const allAlarms = customAlarms !== undefined ? customAlarms : getActiveAlarms();
  const alarms = serviceFilter === 'all'
    ? allAlarms
    : allAlarms.filter((a) => a.service.toLowerCase().includes(serviceFilter));

  // 3. Fetch recent daily cost snapshots for correlation
  const costSnapshots = await db.costDailySnapshot.findMany({
    where: { tenantId },
    orderBy: { usageDate: 'desc' },
    take: 100,
  });

  const dailyCosts = costSnapshots.map((s) => ({
    date: s.usageDate,
    serviceName: s.serviceName,
    amountUsd: s.amountUsd,
  }));

  // 4. Compute statistical correlations
  const correlations = correlateMetricsWithCosts(allMetrics, dailyCosts);

  // 5. Telemetry health score: 100 minus penalty for ALARM states
  const totalAlarms = allAlarms.length;
  const activeAlarms = allAlarms.filter((a) => a.stateValue === 'ALARM').length;
  const okAlarms = allAlarms.filter((a) => a.stateValue === 'OK').length;
  const insufficientDataAlarms = allAlarms.filter((a) => a.stateValue === 'INSUFFICIENT_DATA').length;
  const penalty = activeAlarms * 12 + insufficientDataAlarms * 4;
  const telemetryHealthScore = Math.max(0, Math.min(100, 100 - penalty));

  // 6. Log Group Cost Attribution
  const logAttributions = getLogGroupCostAttributions();

  return {
    tenantId,
    timeRange,
    generatedAt: new Date().toISOString(),
    metrics: allMetrics,
    alarms,
    correlations,
    templates: FINOPS_ALARM_TEMPLATES,
    logAttributions,
    summary: {
      totalAlarms,
      activeAlarms,
      okAlarms,
      insufficientDataAlarms,
      monitoredServices: 5,
      telemetryHealthScore,
    },
  };
}

/**
 * Returns prioritized CloudWatch Log Group cost attributions with culprit analysis & 1-click retention fixes.
 */
export function getLogGroupCostAttributions(): LogGroupCostAttribution[] {
  const groups: Array<{
    logGroupName: string;
    serviceOrigin: string;
    retentionDays: number | 'Never Expire';
    storedBytesGb: number;
    monthlyIngestionGb: number;
    culpritPattern: 'DEBUG_FLOOD' | 'UNROTATED_LEGACY' | 'HIGH_VOLUME_VENDED' | 'NORMAL';
    remediationAdvice: string;
    recommendedRetentionDays: number;
  }> = [
    {
      logGroupName: '/aws/ecs/production-api-backend',
      serviceOrigin: 'ECS',
      retentionDays: 'Never Expire',
      storedBytesGb: 420,
      monthlyIngestionGb: 280,
      culpritPattern: 'DEBUG_FLOOD',
      remediationAdvice: 'High-frequency DEBUG logging detected in production task definition. Set retention to 14 days and dial log level down to INFO to cut ingestion fees.',
      recommendedRetentionDays: 14,
    },
    {
      logGroupName: '/aws/rds/instance/production-mysql-db/slowquery',
      serviceOrigin: 'RDS',
      retentionDays: 'Never Expire',
      storedBytesGb: 310,
      monthlyIngestionGb: 95,
      culpritPattern: 'HIGH_VOLUME_VENDED',
      remediationAdvice: 'MySQL slow query logs accumulating endlessly without lifecycle expiration. Set 14-day policy and export to S3 if long-term compliance archiving is required.',
      recommendedRetentionDays: 14,
    },
    {
      logGroupName: '/aws/lambda/data-sync-worker',
      serviceOrigin: 'Lambda',
      retentionDays: 'Never Expire',
      storedBytesGb: 195,
      monthlyIngestionGb: 85,
      culpritPattern: 'UNROTATED_LEGACY',
      remediationAdvice: 'Legacy worker functions generating execution logs without expiration. Cap retention at 7 days.',
      recommendedRetentionDays: 7,
    },
    {
      logGroupName: '/aws/apigateway/live-rest-traffic',
      serviceOrigin: 'API Gateway',
      retentionDays: 90,
      storedBytesGb: 80,
      monthlyIngestionGb: 40,
      culpritPattern: 'NORMAL',
      remediationAdvice: 'Retention policy active (90 days). Consider dropping to 30 days for additional non-critical log savings.',
      recommendedRetentionDays: 30,
    },
  ];

  const INGESTION_RATE_USD = 0.50; // $0.50 per GB ingested
  const STORAGE_RATE_USD = 0.03;   // $0.03 per GB-month stored

  const totalSpend = groups.reduce((acc, g) => {
    return acc + (g.monthlyIngestionGb * INGESTION_RATE_USD) + (g.storedBytesGb * STORAGE_RATE_USD);
  }, 0);

  return groups.map((g) => {
    const monthlyIngestionCostUsd = Math.round(g.monthlyIngestionGb * INGESTION_RATE_USD * 100) / 100;
    const monthlyStorageCostUsd = Math.round(g.storedBytesGb * STORAGE_RATE_USD * 100) / 100;
    const totalMonthlyCostUsd = Math.round((monthlyIngestionCostUsd + monthlyStorageCostUsd) * 100) / 100;
    const shareOfTotalLogSpendPct = totalSpend > 0 ? Math.round((totalMonthlyCostUsd / totalSpend) * 1000) / 10 : 0;

    // Projected savings: 75% cut in stored bytes + 30% reduction if DEBUG logs dialed down
    const potentialMonthlySavingsUsd = Math.round(
      (monthlyStorageCostUsd * 0.75 + (g.culpritPattern === 'DEBUG_FLOOD' ? monthlyIngestionCostUsd * 0.40 : 0)) * 100
    ) / 100;

    const resourceSafeName = g.logGroupName.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();

    return {
      ...g,
      monthlyIngestionCostUsd,
      monthlyStorageCostUsd,
      totalMonthlyCostUsd,
      shareOfTotalLogSpendPct,
      potentialMonthlySavingsUsd,
      cliRemediationCommand: `aws logs put-retention-policy --log-group-name "${g.logGroupName}" --retention-in-days ${g.recommendedRetentionDays}`,
      terraformSnippet: `resource "aws_cloudwatch_log_group" "${resourceSafeName}" {\n  name              = "${g.logGroupName}"\n  retention_in_days = ${g.recommendedRetentionDays}\n}`,
    };
  });
}
