process.env.NODE_ENV = 'test';

import assert from 'assert';
import { 
  getSleepWakeSummary, 
  toggleResourceSchedule, 
  toggleAllSchedules, 
  simulateSleepWakeAction, 
  generateEventBridgeTerraform,
  SLEEP_HOURS_PER_WEEK,
  TOTAL_HOURS_PER_WEEK,
  SAVINGS_RATIO
} from '../src/lib/sleep-wake/scheduler-engine';

export async function runSleepWakeSchedulerTests() {
  console.log('\n--- Running Dev/Staging Off-Hours Sleep/Wake Scheduler Tests ---');

  // Test 1: Mathematical Validation of Off-Hours Savings
  console.log('  Testing 108-hour off-hours savings math (64.3% recovery)...');
  {
    assert.strictEqual(TOTAL_HOURS_PER_WEEK, 168, 'Week must have 168 total hours (7 * 24)');
    assert.strictEqual(SLEEP_HOURS_PER_WEEK, 108, 'Must have 108 sleep hours (Nights + Weekends)');
    const expectedRatio = 108 / 168; // 0.642857...
    assert(Math.abs(SAVINGS_RATIO - expectedRatio) < 0.0001, 'Savings ratio must equal 108/168');
    
    const sampleSpend = 100.0;
    const savings = sampleSpend * SAVINGS_RATIO;
    assert.strictEqual(Number(savings.toFixed(2)), 64.29, 'Savings on $100 must be $64.29/mo');
  }

  // Test 2: Non-Production Resource Discovery & Summary Retrieval
  console.log('  Testing getSleepWakeSummary non-prod fleet discovery...');
  {
    const summary = await getSleepWakeSummary('test-tenant-01');
    assert(summary.totalNonProdResources >= 4, 'Must discover at least 4 non-prod workloads');
    assert(summary.totalMonthlyNonProdSpendUsd > 0, 'Must calculate total non-prod spend');
    assert(summary.totalProjectedMonthlySavingsUsd > 0, 'Must calculate projected savings');
    assert.strictEqual(summary.weeklyHoursSaved, 108, 'Weekly hours saved must be 108');
    assert(summary.savingsPercentage >= 64, 'Savings percentage must be ~64.3%');

    // Confirm all discovered workloads are strictly non-prod (dev, staging, qa, test)
    for (const res of summary.resources) {
      assert(['dev', 'staging', 'qa', 'test'].includes(res.environment), `Resource ${res.id} must be non-prod`);
      assert(res.sleepScheduleCron.includes('MON-FRI'), 'Must have Mon-Fri cron expression');
    }
  }

  // Test 3: Toggling Individual Resource Schedule
  console.log('  Testing toggleResourceSchedule on single workload...');
  {
    const summary = await getSleepWakeSummary('test-tenant-01');
    const target = summary.resources[0];

    // Toggle off
    const disabled = toggleResourceSchedule(target.id, false);
    assert.strictEqual(disabled.scheduleEnabled, false, 'Must be disabled');
    assert.strictEqual(disabled.nextScheduledEvent, undefined, 'Disabled schedule must not have next event');

    // Toggle on
    const enabled = toggleResourceSchedule(target.id, true);
    assert.strictEqual(enabled.scheduleEnabled, true, 'Must be enabled');
    assert(enabled.nextScheduledEvent, 'Enabled schedule must calculate next event');
    assert.strictEqual(enabled.nextScheduledEvent.action, 'stop', 'Next event should be stop for running resource');
  }

  // Test 4: Batch Toggle All Schedules
  console.log('  Testing toggleAllSchedules for 1-click fleet scheduling...');
  {
    const allDisabled = toggleAllSchedules(false);
    assert(allDisabled.every(r => !r.scheduleEnabled), 'All must be disabled');

    const allEnabled = toggleAllSchedules(true);
    assert(allEnabled.every(r => r.scheduleEnabled), 'All must be enabled');
    assert(allEnabled.every(r => r.nextScheduledEvent !== undefined), 'All enabled must have next event');
  }

  // Test 5: Simulating Immediate Stop/Wake SRE Cycle
  console.log('  Testing simulateSleepWakeAction for instant test cycles...');
  {
    const summary = await getSleepWakeSummary('test-tenant-01');
    const targetId = summary.resources[0].id;

    // Simulate Stop
    const stopped = simulateSleepWakeAction(targetId, 'stop');
    assert.strictEqual(stopped.currentStatus, 'stopped', 'Status must transition to stopped');
    assert.strictEqual(stopped.lastAction?.action, 'stop', 'Last action must record stop');
    assert.strictEqual(stopped.lastAction?.status, 'success', 'Last action must be success');
    assert.strictEqual(stopped.nextScheduledEvent?.action, 'start', 'Next event after stop must be start');

    // Simulate Wake
    const running = simulateSleepWakeAction(targetId, 'start');
    assert.strictEqual(running.currentStatus, 'running', 'Status must transition to running');
    assert.strictEqual(running.lastAction?.action, 'start', 'Last action must record start');
    assert.strictEqual(running.nextScheduledEvent?.action, 'stop', 'Next event after start must be stop');
  }

  // Test 6: AWS EventBridge Scheduler Terraform Blueprint Generation
  console.log('  Testing generateEventBridgeTerraform HCL generation...');
  {
    const summary = await getSleepWakeSummary('test-tenant-01');
    const config = generateEventBridgeTerraform(summary.resources);

    assert(config.hclSnippet.includes('aws_scheduler_schedule_group'), 'Must declare schedule group');
    assert(config.hclSnippet.includes('cron(0 20 ? * MON-FRI *)'), 'Must declare 8:00 PM stop cron');
    assert(config.hclSnippet.includes('cron(30 7 ? * MON-FRI *)'), 'Must declare 7:30 AM wake cron');
    assert(config.hclSnippet.includes('ec2:StopInstances'), 'IAM policy must permit ec2:StopInstances');
    assert(config.hclSnippet.includes('ec2:StartInstances'), 'IAM policy must permit ec2:StartInstances');
  }

  console.log('✅ Dev/Staging Off-Hours Sleep/Wake Scheduler: All tests passed successfully!\n');
}
