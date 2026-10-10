import assert from 'assert';
import { detectCostAnomalies } from '../src/lib/aws/anomaly-hunter';

export async function runAnomalyTests() {
  console.log('  🧪 Running Cost Anomaly Hunter Tests...');

  // Test 1: Normal spend without spikes should return 0 anomalies from dynamic calculation
  const normalSnapshots = [
    { serviceName: 'Amazon EC2', usageDate: '2026-08-25', amountUsd: 10.0 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-26', amountUsd: 10.2 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-27', amountUsd: 9.8 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-28', amountUsd: 10.1 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-29', amountUsd: 10.0 },
  ];

  const normalSummary = detectCostAnomalies(normalSnapshots);
  assert(normalSummary !== null, 'Summary should not be null');
  assert(normalSummary.incidents.length === 0, 'Should have 0 anomalies when spend is steady without spikes');

  // Test 2: Massive spend spike on EC2 (e.g. $10 -> $85) should be detected as an outlier
  const spikeSnapshots = [
    { serviceName: 'Amazon EC2', usageDate: '2026-08-20', amountUsd: 10.0 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-21', amountUsd: 10.1 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-22', amountUsd: 9.9 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-23', amountUsd: 10.2 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-24', amountUsd: 10.0 },
    { serviceName: 'Amazon EC2', usageDate: '2026-08-25', amountUsd: 85.0 }, // Spike!
  ];

  const spikeSummary = detectCostAnomalies(spikeSnapshots);
  const detected = spikeSummary.incidents.find((i) => i.serviceName === 'Amazon EC2');
  assert(detected, 'Spike on EC2 should be detected as an active anomaly incident');
  assert(detected.percentageSpike > 300, `Expected spike > 300%, got ${detected.percentageSpike}%`);
  assert(detected.zScore > 2.0, `Expected Z-Score > 2.0, got ${detected.zScore}`);
  assert(detected.severity === 'critical', `Expected critical severity, got ${detected.severity}`);
  assert(detected.projectedMonthlyRiskUsd > 0, 'Projected monthly risk should be > 0');

  console.log('  ✅ Anomaly Hunter Tests Passed!');
}
