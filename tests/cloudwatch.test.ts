import {
  buildMetricSeries,
  getActiveAlarms,
  getCloudWatchTelemetryOverview,
} from '../src/lib/cloudwatch/cloudwatch-client';
import {
  calculatePearsonCorrelation,
  correlateMetricsWithCosts,
} from '../src/lib/cloudwatch/cost-correlator';
import { FINOPS_ALARM_TEMPLATES } from '../src/lib/cloudwatch/alarm-templates';
import { getOrCreateDefaultTenant } from '../src/lib/tenant';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runCloudWatchTests() {
  console.log('  🧪 Running AWS CloudWatch Telemetry & Alarm Sentinel Tests...');

  // 1. Validate Metric Series Generation & Time Ranges
  const series24h = buildMetricSeries('24h');
  assert(series24h.length >= 7, `Expected at least 7 metric series for 24h, found ${series24h.length}`);
  const ec2Cpu = series24h.find((m) => m.id === 'ec2-cpu');
  assert(!!ec2Cpu, 'EC2 CPU series must exist');
  assert(ec2Cpu!.datapoints.length === 24, '24h series must have 24 datapoints');
  assert(ec2Cpu!.peak >= ec2Cpu!.average, 'Peak value must be >= average');
  assert(ec2Cpu!.min <= ec2Cpu!.average, 'Min value must be <= average');

  const series1h = buildMetricSeries('1h');
  assert(series1h[0].datapoints.length === 12, '1h series must have 12 datapoints (5m intervals)');

  const series7d = buildMetricSeries('7d');
  assert(series7d[0].datapoints.length === 7, '7d series must have 7 daily datapoints');

  const series30d = buildMetricSeries('30d');
  assert(series30d[0].datapoints.length === 30, '30d series must have 30 daily datapoints');
  console.log('    ✓ CloudWatch metric series & multi-interval time ranges validated');

  // 2. Validate Pearson Correlation Mathematics
  const perfectPos = calculatePearsonCorrelation([10, 20, 30, 40, 50], [100, 200, 300, 400, 500]);
  assert(perfectPos === 1.0, `Expected 1.0 correlation, got ${perfectPos}`);

  const perfectNeg = calculatePearsonCorrelation([10, 20, 30, 40, 50], [500, 400, 300, 200, 100]);
  assert(perfectNeg === -1.0, `Expected -1.0 correlation, got ${perfectNeg}`);

  const noisySeries = calculatePearsonCorrelation([10, 35, 20, 80, 45], [12, 38, 22, 75, 50]);
  assert(noisySeries > 0.85 && noisySeries <= 1.0, `Expected strong positive correlation, got ${noisySeries}`);
  console.log('    ✓ Pearson correlation coefficient mathematics validated');

  // 3. Validate Cost-to-Metric Spike Correlation Engine
  const sampleCosts = [
    { date: '2026-09-01', serviceName: 'Amazon Virtual Private Cloud (NAT Gateway)', amountUsd: 34.5 },
    { date: '2026-09-02', serviceName: 'Amazon Virtual Private Cloud (NAT Gateway)', amountUsd: 82.0 },
    { date: '2026-09-03', serviceName: 'Amazon Virtual Private Cloud (NAT Gateway)', amountUsd: 41.2 },
    { date: '2026-09-01', serviceName: 'AWS Lambda', amountUsd: 11.2 },
    { date: '2026-09-02', serviceName: 'AWS Lambda', amountUsd: 38.4 },
    { date: '2026-09-03', serviceName: 'AWS Lambda', amountUsd: 12.0 },
  ];

  const correlations = correlateMetricsWithCosts(series24h, sampleCosts);
  assert(correlations.length > 0, 'At least one correlation must be computed');
  const natCorr = correlations.find((c) => c.serviceKey === 'nat');
  assert(!!natCorr, 'NAT Gateway correlation must exist');
  assert(natCorr!.surgeAttributionPercent >= 45, 'Surge attribution must be >= 45%');
  assert(natCorr!.costDeltaUsd >= 0, 'Cost delta must be non-negative');
  assert(natCorr!.recommendation.length > 10, 'Actionable recommendation must be populated');
  console.log('    ✓ Cost-to-metric spike correlation and surge attribution validated');

  // 4. Validate Alarms Inventory & Status Classification
  const alarms = getActiveAlarms();
  assert(alarms.length === 6, 'Expected 6 alarms in inventory');
  const alarmStates = alarms.map((a) => a.stateValue);
  assert(alarmStates.includes('ALARM'), 'Must include ALARM state');
  assert(alarmStates.includes('OK'), 'Must include OK state');
  assert(alarmStates.includes('INSUFFICIENT_DATA'), 'Must include INSUFFICIENT_DATA state');
  console.log('    ✓ CloudWatch alarms inventory & state classifications validated');

  // 5. Validate FinOps Alarm Templates & IaC Code Generation
  assert(FINOPS_ALARM_TEMPLATES.length === 6, 'Expected 6 FinOps alarm templates');
  for (const tpl of FINOPS_ALARM_TEMPLATES) {
    assert(tpl.terraformSnippet.includes('resource "aws_cloudwatch_metric_alarm"'), `Terraform snippet missing in ${tpl.id}`);
    assert(tpl.awsCliSnippet.includes('aws cloudwatch put-metric-alarm'), `AWS CLI snippet missing in ${tpl.id}`);
    assert(tpl.cloudformationSnippet.includes('Type: AWS::CloudWatch::Alarm'), `CloudFormation snippet missing in ${tpl.id}`);
    assert(tpl.threshold > 0, `Threshold must be positive in ${tpl.id}`);
  }
  console.log('    ✓ FinOps alarm templates & Terraform / AWS CLI / CloudFormation IaC validated');

  // 6. Validate Full Telemetry Overview Integration
  const tenant = await getOrCreateDefaultTenant();
  const overview = await getCloudWatchTelemetryOverview(tenant.id, '24h', 'all');
  assert(overview.summary.totalAlarms === 6, 'Total alarms must match 6');
  assert(overview.summary.monitoredServices >= 4, 'Monitored services must be >= 4');
  assert(overview.summary.telemetryHealthScore >= 0 && overview.summary.telemetryHealthScore <= 100, 'Health score must be between 0 and 100');
  console.log('    ✓ Full CloudWatch telemetry overview & health score verified');
}
