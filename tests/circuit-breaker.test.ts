process.env.NODE_ENV = 'test';

import assert from 'assert';
import { 
  getCircuitBreakerSummary, 
  executeEmergencyQuarantine, 
  releaseQuarantine, 
  simulateRunawaySpendSpike, 
  updateCircuitBreakerConfig 
} from '../src/lib/circuit-breaker/circuit-breaker-engine';

export async function runCircuitBreakerTests() {
  console.log('\n--- Running Real-Time Runaway Spend Circuit Breaker Tests ---');

  // Test 1: Summary Retrieval & Incident Baselining
  console.log('  Testing getCircuitBreakerSummary and baseline metrics...');
  {
    const summary = await getCircuitBreakerSummary('test-tenant-01');
    assert.strictEqual(summary.systemArmed, true, 'System guard must be armed by default');
    assert(summary.incidents.length >= 3, 'Must contain initialized baseline incidents');
    assert(summary.totalSpendContainedUsd >= 2000, 'Contained spend must exceed $2,000');
    assert(summary.meanTimeToContainSec <= 35, 'Mean time to containment must be <= 35s');

    const lambdaIncident = summary.incidents.find(i => i.anomalyType === 'lambda_infinite_recursion');
    assert(lambdaIncident, 'Must find Lambda infinite recursion incident');
    assert.strictEqual(lambdaIncident.status, 'quarantined', 'Lambda incident must be quarantined');
    assert.strictEqual(lambdaIncident.quarantineAction, 'cap_lambda_concurrency_zero');
  }

  // Test 2: Simulating Emergency Quarantine Release
  console.log('  Testing releaseQuarantine on quarantined resource...');
  {
    const summary = await getCircuitBreakerSummary('test-tenant-01');
    const target = summary.incidents.find(i => i.status === 'quarantined');
    assert(target, 'Must have a quarantined target');

    const released = await releaseQuarantine('test-tenant-01', target.id);
    assert.strictEqual(released.status, 'released', 'Status must transition to released');
    assert(released.quarantineReleasedAt, 'Must set quarantineReleasedAt timestamp');

    // Re-quarantine
    const requarantined = await executeEmergencyQuarantine('test-tenant-01', target.id);
    assert.strictEqual(requarantined.status, 'quarantined', 'Status must transition back to quarantined');
  }

  // Test 3: Synthetic Lambda Infinite Recursion Simulation
  console.log('  Testing simulateRunawaySpendSpike for Lambda recursion loop...');
  {
    const incident = await simulateRunawaySpendSpike('test-tenant-01', 'lambda_infinite_recursion');
    assert.strictEqual(incident.status, 'quarantined', 'Spike must trigger immediate quarantine');
    assert.strictEqual(incident.quarantineAction, 'cap_lambda_concurrency_zero');
    assert(incident.surgeFactor >= 10, 'Surge factor must be >= 10x baseline');
    assert(incident.containmentTimeSec <= 30, 'Containment time must be <= 30 seconds');
    assert(incident.remediationPayload.commandUsed.includes('put-function-concurrency'), 'Must use put-function-concurrency');
    assert(incident.remediationPayload.commandUsed.includes('--reserved-concurrent-executions 0'), 'Must cap to 0');
  }

  // Test 4: Synthetic Rogue GPU Mining Spike Simulation
  console.log('  Testing simulateRunawaySpendSpike for rogue GPU mining instance...');
  {
    const incident = await simulateRunawaySpendSpike('test-tenant-01', 'rogue_gpu_crypto_spike');
    assert.strictEqual(incident.status, 'quarantined');
    assert.strictEqual(incident.quarantineAction, 'stop_rogue_instance');
    assert(incident.remediationPayload.commandUsed.includes('ec2 stop-instances'), 'Must use ec2 stop-instances');
    assert(incident.blastRadiusContainedDollars > 0, 'Must calculate contained dollars');
  }

  // Test 5: Circuit Breaker Threshold Configuration Updates
  console.log('  Testing updateCircuitBreakerConfig threshold adjustment...');
  {
    const updated = updateCircuitBreakerConfig('test-tenant-01', {
      hourlySurgeThresholdPct: 400,
      maxUncontainedSpendCapUsd: 500,
    });
    assert.strictEqual(updated.hourlySurgeThresholdPct, 400);
    assert.strictEqual(updated.maxUncontainedSpendCapUsd, 500);

    // Reset back
    updateCircuitBreakerConfig('test-tenant-01', {
      hourlySurgeThresholdPct: 300,
      maxUncontainedSpendCapUsd: 250,
    });
  }

  console.log('✅ Real-Time Runaway Spend Circuit Breaker: All tests passed successfully!\n');
}
