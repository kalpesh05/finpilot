import assert from 'assert';
import {
  recordServerTelemetry,
  getRegisteredServers,
  analyzeServerWaste,
  getFleetWasteSummary,
  ServerTelemetryPayload,
} from '../src/lib/agent/analyzer';

export async function runAgentTelemetryTests() {
  console.log('  🧪 Running Non-AWS Linux Server Agent & Waste Telemetry Tests...');

  // 1. Ingest a zombie server
  const zombieHost: ServerTelemetryPayload = {
    token: 'test_token',
    hostname: 'idle-test-node-01',
    os: 'Ubuntu 22.04 LTS',
    kernel: '5.15.0-101-generic',
    uptimeSeconds: 500000,
    publicIp: '192.0.2.1',
    provider: 'DigitalOcean Droplet',
    monthlyCostEstimatedUsd: 80.0,
    cpu: { cores: 4, usagePercent: 0.8, loadAvg1m: 0.01, loadAvg5m: 0.01, loadAvg15m: 0.01 },
    memory: { totalMb: 8192, usedMb: 350, freeMb: 7842, usagePercent: 4.2 },
    disk: { totalGb: 100, usedGb: 10, freeGb: 90, usagePercent: 10.0 },
  };

  recordServerTelemetry(zombieHost);
  const zombieAnalysis = analyzeServerWaste(zombieHost);

  assert.strictEqual(zombieAnalysis.isZombieServer, true, 'Should detect zombie server with <2% CPU and <10% RAM');
  assert.strictEqual(zombieAnalysis.recommendedMonthlyCostUsd, 0, 'Zombie server recommendation should be $0');
  assert.strictEqual(zombieAnalysis.projectedMonthlySavingsUsd, 80.0, 'Savings should equal full monthly cost');

  // 2. Ingest an overprovisioned server
  const overprovisionedHost: ServerTelemetryPayload = {
    token: 'test_token',
    hostname: 'large-dev-node-02',
    os: 'Debian 12',
    kernel: '6.1.0-amd64',
    uptimeSeconds: 300000,
    publicIp: '192.0.2.2',
    provider: 'Hetzner Cloud',
    monthlyCostEstimatedUsd: 110.0,
    cpu: { cores: 8, usagePercent: 8.5, loadAvg1m: 0.4, loadAvg5m: 0.3, loadAvg15m: 0.2 },
    memory: { totalMb: 32768, usedMb: 3800, freeMb: 28968, usagePercent: 11.6 },
    disk: { totalGb: 250, usedGb: 30, freeGb: 220, usagePercent: 12.0 },
  };

  recordServerTelemetry(overprovisionedHost);
  const overprovAnalysis = analyzeServerWaste(overprovisionedHost);

  assert.strictEqual(overprovAnalysis.isOverprovisioned, true, 'Should detect overprovisioned node');
  assert(overprovAnalysis.projectedMonthlySavingsUsd > 50, 'Downsizing should yield significant savings');
  assert(overprovAnalysis.savingsPercentage > 70, 'Downsizing percentage should exceed 70%');

  // 3. Verify fleet summary aggregation
  const summary = getFleetWasteSummary();
  assert(summary.totalServersConnected >= 2, 'Should aggregate registered servers');
  assert(summary.zombieCount >= 1, 'Should reflect at least 1 zombie node');
  assert(summary.totalProjectedSavingsMonthly > 0, 'Total monthly savings should be > 0');

  console.log('  ✅ Non-AWS Linux Server Agent & Waste Telemetry Tests Passed!');
}
