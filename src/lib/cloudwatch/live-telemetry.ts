import { CloudWatchClient, GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch';
import { AssumedCredentials } from '../aws/sts-client';
import { CloudWatchMetricSeries, MetricDataPoint, TelemetryTimeRange } from './types';
import { fetchLiveEc2Fleet } from '../aws/live-discovery';
import { fetchLiveRdsInstances } from '../aws/rds-client';
import { fetchLiveLambdaFunctions } from '../aws/live-discovery';

function createAwsCredentials(creds: AssumedCredentials) {
  const c: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    c.sessionToken = creds.sessionToken;
  }
  return c;
}

function formatDatapoints(
  datapoints: any[],
  timeRange: TelemetryTimeRange
): {
  points: MetricDataPoint[];
  current: number;
  average: number;
  peak: number;
  min: number;
  change24hPercent: number;
} {
  if (!datapoints || datapoints.length === 0) {
    return {
      points: [],
      current: 0,
      average: 0,
      peak: 0,
      min: 0,
      change24hPercent: 0,
    };
  }

  // Sort chronologically ascending
  const sorted = [...datapoints].sort((a, b) => {
    const tA = a.Timestamp ? new Date(a.Timestamp).getTime() : 0;
    const tB = b.Timestamp ? new Date(b.Timestamp).getTime() : 0;
    return tA - tB;
  });

  const formatTime = (d: Date) => {
    if (timeRange === '1h') {
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    if (timeRange === '7d' || timeRange === '30d') {
      return `${d.getMonth() + 1}/${d.getDate()}`;
    }
    return `${String(d.getHours()).padStart(2, '0')}:00`;
  };

  const points: MetricDataPoint[] = sorted.map((dp) => {
    const val = dp.Average ?? dp.Sum ?? dp.Maximum ?? 0;
    const date = dp.Timestamp ? new Date(dp.Timestamp) : new Date();
    return {
      timestamp: formatTime(date),
      value: Math.round(val * 10) / 10,
    };
  });

  const values = points.map((p) => p.value);
  const current = values[values.length - 1] ?? 0;
  const peak = values.length > 0 ? Math.max(...values) : 0;
  const min = values.length > 0 ? Math.min(...values) : 0;
  const average =
    values.length > 0
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10
      : 0;
  const firstVal = values[0] || 1;
  const change24hPercent =
    firstVal > 0 ? Math.round(((current - firstVal) / firstVal) * 100) : 0;

  return {
    points,
    current,
    average,
    peak,
    min,
    change24hPercent,
  };
}

/**
 * Fetches real CloudWatch metrics strictly for resources that actually exist in the AWS account.
 * If zero RDS instances exist, zero RDS metrics will be returned (never injects phantom Postgres).
 */
export async function fetchLiveCloudWatchTelemetry(
  creds: AssumedCredentials,
  region: string = 'us-east-1',
  timeRange: TelemetryTimeRange = '24h'
): Promise<CloudWatchMetricSeries[]> {
  const cw = new CloudWatchClient({
    region,
    credentials: createAwsCredentials(creds),
    maxAttempts: 2,
  });

  const now = new Date();
  let startTime = new Date(now.getTime() - 24 * 3600 * 1000);
  let period = 3600; // 1 hr

  if (timeRange === '1h') {
    startTime = new Date(now.getTime() - 3600 * 1000);
    period = 300; // 5 min
  } else if (timeRange === '7d') {
    startTime = new Date(now.getTime() - 7 * 86400 * 1000);
    period = 86400; // 1 day
  } else if (timeRange === '30d') {
    startTime = new Date(now.getTime() - 30 * 86400 * 1000);
    period = 86400; // 1 day
  }

  // Discover actual provisioned resources in account
  const [liveRds, liveEc2, liveLambda] = await Promise.allSettled([
    fetchLiveRdsInstances(creds, region),
    fetchLiveEc2Fleet(creds, region),
    fetchLiveLambdaFunctions(creds, region),
  ]);

  const rdsInstances = liveRds.status === 'fulfilled' ? liveRds.value : [];
  const ec2Instances = liveEc2.status === 'fulfilled' ? liveEc2.value : [];
  const lambdaFunctions = liveLambda.status === 'fulfilled' ? liveLambda.value : [];

  const series: CloudWatchMetricSeries[] = [];

  // 1. RDS Metrics — ONLY for instances that genuinely exist in AWS
  for (const rds of rdsInstances.slice(0, 5)) {
    try {
      const cpuRes = await cw.send(
        new GetMetricStatisticsCommand({
          Namespace: 'AWS/RDS',
          MetricName: 'CPUUtilization',
          Dimensions: [{ Name: 'DBInstanceIdentifier', Value: rds.id }],
          StartTime: startTime,
          EndTime: now,
          Period: period,
          Statistics: ['Average'],
          Unit: 'Percent',
        })
      );

      if (cpuRes.Datapoints && cpuRes.Datapoints.length > 0) {
        const stats = formatDatapoints(cpuRes.Datapoints, timeRange);
        series.push({
          id: `rds-cpu-${rds.id}`,
          service: 'rds',
          serviceDisplayName: 'Amazon RDS',
          namespace: 'AWS/RDS',
          metricName: 'CPUUtilization',
          displayName: `${rds.id} CPU Utilization`,
          unit: '%',
          color: '#8b5cf6',
          datapoints: stats.points,
          current: stats.current,
          average: stats.average,
          peak: stats.peak,
          min: stats.min,
          change24hPercent: stats.change24hPercent,
        });
      }

      const connRes = await cw.send(
        new GetMetricStatisticsCommand({
          Namespace: 'AWS/RDS',
          MetricName: 'DatabaseConnections',
          Dimensions: [{ Name: 'DBInstanceIdentifier', Value: rds.id }],
          StartTime: startTime,
          EndTime: now,
          Period: period,
          Statistics: ['Average'],
          Unit: 'Count',
        })
      );

      if (connRes.Datapoints && connRes.Datapoints.length > 0) {
        const stats = formatDatapoints(connRes.Datapoints, timeRange);
        series.push({
          id: `rds-conn-${rds.id}`,
          service: 'rds',
          serviceDisplayName: 'Amazon RDS',
          namespace: 'AWS/RDS',
          metricName: 'DatabaseConnections',
          displayName: `${rds.id} Active Connections`,
          unit: 'Sockets',
          color: '#a855f7',
          datapoints: stats.points,
          current: stats.current,
          average: stats.average,
          peak: stats.peak,
          min: stats.min,
          change24hPercent: stats.change24hPercent,
        });
      }
    } catch (err: any) {
      console.warn(`Could not query CloudWatch for RDS instance ${rds.id}:`, err?.message || err);
    }
  }

  // 2. EC2 Metrics — ONLY for instances that genuinely exist in AWS
  for (const inst of ec2Instances.slice(0, 5)) {
    try {
      const cpuRes = await cw.send(
        new GetMetricStatisticsCommand({
          Namespace: 'AWS/EC2',
          MetricName: 'CPUUtilization',
          Dimensions: [{ Name: 'InstanceId', Value: inst.instanceId }],
          StartTime: startTime,
          EndTime: now,
          Period: period,
          Statistics: ['Average'],
          Unit: 'Percent',
        })
      );

      if (cpuRes.Datapoints && cpuRes.Datapoints.length > 0) {
        const stats = formatDatapoints(cpuRes.Datapoints, timeRange);
        series.push({
          id: `ec2-cpu-${inst.instanceId}`,
          service: 'ec2',
          serviceDisplayName: 'Amazon EC2',
          namespace: 'AWS/EC2',
          metricName: 'CPUUtilization',
          displayName: `${inst.name || inst.instanceId} CPU`,
          unit: '%',
          color: '#3b82f6',
          datapoints: stats.points,
          current: stats.current,
          average: stats.average,
          peak: stats.peak,
          min: stats.min,
          change24hPercent: stats.change24hPercent,
        });
      }

      const netRes = await cw.send(
        new GetMetricStatisticsCommand({
          Namespace: 'AWS/EC2',
          MetricName: 'NetworkOut',
          Dimensions: [{ Name: 'InstanceId', Value: inst.instanceId }],
          StartTime: startTime,
          EndTime: now,
          Period: period,
          Statistics: ['Average'],
          Unit: 'Bytes',
        })
      );

      if (netRes.Datapoints && netRes.Datapoints.length > 0) {
        // Convert Bytes to MB/s
        const mbPoints = (netRes.Datapoints || []).map((dp) => ({
          ...dp,
          Average: dp.Average ? Number((dp.Average / (1024 * 1024 * (period || 3600))).toFixed(2)) : 0,
        }));
        const stats = formatDatapoints(mbPoints, timeRange);
        series.push({
          id: `ec2-net-${inst.instanceId}`,
          service: 'ec2',
          serviceDisplayName: 'Amazon EC2',
          namespace: 'AWS/EC2',
          metricName: 'NetworkOut',
          displayName: `${inst.name || inst.instanceId} Egress`,
          unit: 'MB/s',
          color: '#0ea5e9',
          datapoints: stats.points,
          current: stats.current,
          average: stats.average,
          peak: stats.peak,
          min: stats.min,
          change24hPercent: stats.change24hPercent,
        });
      }
    } catch (err: any) {
      console.warn(`Could not query CloudWatch for EC2 instance ${inst.instanceId}:`, err?.message || err);
    }
  }

  // 3. Lambda Metrics — ONLY for functions that genuinely exist in AWS
  for (const fn of lambdaFunctions.slice(0, 5)) {
    try {
      const invRes = await cw.send(
        new GetMetricStatisticsCommand({
          Namespace: 'AWS/Lambda',
          MetricName: 'Invocations',
          Dimensions: [{ Name: 'FunctionName', Value: fn.functionName }],
          StartTime: startTime,
          EndTime: now,
          Period: period,
          Statistics: ['Sum'],
          Unit: 'Count',
        })
      );

      if (invRes.Datapoints && invRes.Datapoints.length > 0) {
        const stats = formatDatapoints(invRes.Datapoints, timeRange);
        series.push({
          id: `lambda-inv-${fn.functionName}`,
          service: 'lambda',
          serviceDisplayName: 'AWS Lambda',
          namespace: 'AWS/Lambda',
          metricName: 'Invocations',
          displayName: `${fn.functionName} Invocations`,
          unit: 'Calls',
          color: '#f59e0b',
          datapoints: stats.points,
          current: stats.current,
          average: stats.average,
          peak: stats.peak,
          min: stats.min,
          change24hPercent: stats.change24hPercent,
        });
      }
    } catch (err: any) {
      console.warn(`Could not query CloudWatch for Lambda function ${fn.functionName}:`, err?.message || err);
    }
  }

  return series;
}
