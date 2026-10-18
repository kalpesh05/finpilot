process.env.NODE_ENV = 'test';

import assert from 'assert';
import { 
  getCanarySummary, 
  startCanaryWatch, 
  evaluateTelemetrySample, 
  simulateCanaryAnomaly 
} from '../src/lib/canary/canary-engine';
import { CanaryTelemetrySample } from '../src/lib/canary/types';

export async function runCanaryEngineTests() {
  console.log('\n--- Running Autonomous 60-Minute Canary Watcher & Self-Healing Guard Tests ---');

  // Test 1: Canary Initialization & Summary Retrieval
  console.log('  Testing Canary initialization and summary compilation...');
  {
    const summary = await getCanarySummary('test-tenant-01');
    assert(summary.canaries.length >= 3, 'Must contain baseline initialized canaries');
    assert(summary.activeCanariesCount >= 1, 'Must have at least 1 active monitoring canary');
    assert(summary.certifiedHealthyCount >= 1, 'Must have at least 1 certified healthy canary');
    assert(summary.autoRolledBackCount >= 1, 'Must have at least 1 auto rolled-back canary');

    const active = summary.canaries.find(c => c.status === 'active_monitoring');
    assert(active, 'Must find active monitoring canary');
    assert(active.safetyHoldExpiry, 'Active canary must have a 72-hour safety hold');
  }

  // Test 2: Starting a New Canary Watch
  console.log('  Testing startCanaryWatch initialization and safety hold timestamps...');
  let testCanaryId = '';
  {
    const canary = await startCanaryWatch({
      tenantId: 'test-tenant-01',
      resourceId: 'i-test-graviton-99',
      resourceName: 'checkout-service-blue',
      resourceType: 'ec2_instance',
      action: 'blue_green_graviton_clone',
      sourceSpec: 'c5.2xlarge (x86_64)',
      targetSpec: 'c7g.2xlarge (ARM64)',
      region: 'us-east-1',
      baselineMetrics: {
        avgLatencyMs: 12.0,
        p99LatencyMs: 22.0,
        errorRate5xxPct: 0.01,
        healthyHostCount: 4,
        cpuUtilizationPct: 25.0,
      },
    });

    testCanaryId = canary.id;
    assert.strictEqual(canary.status, 'active_monitoring', 'New canary must be active_monitoring');
    assert.strictEqual(canary.progressPercent, 0, 'New canary starts at 0% progress');
    assert.strictEqual(canary.baselineMetrics.p99LatencyMs, 22.0, 'Baseline p99 must match input');
    assert(new Date(canary.expiryTime).getTime() > new Date(canary.startTime).getTime(), 'Expiry must be in the future');
    assert(new Date(canary.safetyHoldExpiry).getTime() > new Date(canary.expiryTime).getTime(), 'Safety hold must exceed 60m window');
  }

  // Test 3: Progressive Healthy Telemetry through 60 Minutes
  console.log('  Testing progressive healthy evaluation up to 60-minute certification...');
  {
    const canary = await startCanaryWatch({
      tenantId: 'test-tenant-01',
      resourceId: 'vol-test-gp3-77',
      resourceName: 'analytics-ebs-volume',
      resourceType: 'ebs_volume',
      action: 'gp3_live_modernize',
      sourceSpec: 'gp2 500GB',
      targetSpec: 'gp3 500GB',
    });

    // Simulate 59 healthy samples
    for (let m = 2; m < 60; m++) {
      const sample: CanaryTelemetrySample = {
        timestamp: new Date().toISOString(),
        minuteOffset: m,
        latencyMs: 15.0,
        p99LatencyMs: 24.0,
        errorRate5xxPct: 0.01,
        healthyHostCount: 2,
        statusCheckPassed: true,
        isAnomaly: false,
      };
      const res = await evaluateTelemetrySample(canary.id, sample);
      assert.strictEqual(res.triggeredRollback, false, 'Healthy sample must not trigger rollback');
      assert.strictEqual(res.canary.status, 'active_monitoring', 'Canary remains active before minute 60');
    }

    // 60th healthy sample completes the certification
    const finalSample: CanaryTelemetrySample = {
      timestamp: new Date().toISOString(),
      minuteOffset: 60,
      latencyMs: 14.8,
      p99LatencyMs: 23.5,
      errorRate5xxPct: 0.01,
      healthyHostCount: 2,
      statusCheckPassed: true,
      isAnomaly: false,
    };
    const resFinal = await evaluateTelemetrySample(canary.id, finalSample);
    assert.strictEqual(resFinal.triggeredRollback, false, '60th healthy sample must not trigger rollback');
    assert.strictEqual(resFinal.canary.status, 'healthy_certified', 'Canary must be certified healthy after 60m');
    assert.strictEqual(resFinal.canary.progressPercent, 100, 'Progress must be 100%');
  }

  // Test 4: 5xx Error Rate Spike Triggers Automated Self-Healing Rollback
  console.log('  Testing automated rollback circuit breaker triggered by 5xx error spike (> +0.20% delta)...');
  {
    const canary = await startCanaryWatch({
      tenantId: 'test-tenant-01',
      resourceId: 'i-test-arm64-crash',
      resourceName: 'payment-gateway-pod',
      resourceType: 'ec2_instance',
      action: 'blue_green_graviton_clone',
      sourceSpec: 'm5.large',
      targetSpec: 'm7g.large',
      baselineMetrics: {
        errorRate5xxPct: 0.02,
        p99LatencyMs: 25.0,
      },
    });

    const breachSample: CanaryTelemetrySample = {
      timestamp: new Date().toISOString(),
      minuteOffset: 12,
      latencyMs: 35.0,
      p99LatencyMs: 28.0,
      errorRate5xxPct: 0.95, // 0.95% vs baseline 0.02% (delta = +0.93% > 0.20%)
      healthyHostCount: 2,
      statusCheckPassed: true,
      isAnomaly: false,
    };

    const res = await evaluateTelemetrySample(canary.id, breachSample);
    assert.strictEqual(res.triggeredRollback, true, 'Must trigger automated rollback on 5xx spike');
    assert.strictEqual(res.canary.status, 'auto_rolled_back', 'Status must transition to auto_rolled_back');
    assert(res.canary.anomaly, 'Anomaly details must be captured');
    assert.strictEqual(res.canary.anomaly.metric, '5xx_error_rate', 'Metric must be 5xx_error_rate');
    assert(res.canary.rollback, 'Rollback execution must be populated');
    assert.strictEqual(res.canary.rollback.status, 'success', 'Rollback status must be success');
    assert(res.canary.rollback.rollbackDurationSec <= 45, 'Rollback must complete in <= 45s');
    assert(res.canary.rollback.postMortemSummary.includes('Automated Circuit Breaker activated'), 'Post-mortem must record circuit breaker');
  }

  // Test 5: p99 Latency Regression (>25% degradation) Triggers Rollback
  console.log('  Testing automated rollback triggered by p99 latency degradation (>25%)...');
  {
    const canary = await startCanaryWatch({
      tenantId: 'test-tenant-01',
      resourceId: 'i-test-latency-regress',
      resourceName: 'search-indexer',
      resourceType: 'ec2_instance',
      action: 'blue_green_graviton_clone',
      sourceSpec: 'c5.xlarge',
      targetSpec: 'c7g.xlarge',
      baselineMetrics: {
        errorRate5xxPct: 0.00,
        p99LatencyMs: 30.0,
      },
    });

    const latencySpikeSample: CanaryTelemetrySample = {
      timestamp: new Date().toISOString(),
      minuteOffset: 8,
      latencyMs: 40.0,
      p99LatencyMs: 65.0, // 65ms vs baseline 30ms (> 116% degradation > 25% threshold)
      errorRate5xxPct: 0.00,
      healthyHostCount: 2,
      statusCheckPassed: true,
      isAnomaly: false,
    };

    const res = await evaluateTelemetrySample(canary.id, latencySpikeSample);
    assert.strictEqual(res.triggeredRollback, true, 'Must trigger rollback on latency degradation');
    assert.strictEqual(res.canary.status, 'auto_rolled_back');
    assert.strictEqual(res.canary.anomaly?.metric, 'p99_latency');
  }

  // Test 6: Synthetic Anomaly Simulation (Live UI Control)
  console.log('  Testing simulateCanaryAnomaly for interactive UI demo button...');
  {
    const simulated = await simulateCanaryAnomaly(testCanaryId, '5xx_spike');
    assert.strictEqual(simulated.status, 'auto_rolled_back', 'Simulated 5xx anomaly must transition canary to auto_rolled_back');
    assert(simulated.rollback, 'Rollback must be generated on simulation');
    assert.strictEqual(simulated.rollback.trafficReverted, true, 'Traffic must be marked reverted');
  }

  console.log('✅ Autonomous 60-Minute Canary Watcher & Self-Healing Guard: All tests passed successfully!\n');
}
