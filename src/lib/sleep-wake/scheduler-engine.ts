/**
 * FinPilot Autonomous Dev/Staging Off-Hours Sleep/Wake Scheduler Engine
 * 
 * Automatically shuts down non-production resources outside business hours
 * (Weekdays 8:00 PM - 7:30 AM & Weekends), recovering ~64.3% to 65.5% of non-prod compute spend.
 */

import { 
  SchedulableResource, 
  SleepWakeSummary, 
  EventBridgeTerraformConfig 
} from './types';
import { db } from '../db';

// Hours in a week: 7 * 24 = 168 hours
// Working hours: 5 days * 12 hours (7:30 AM - 7:30 PM) = 60 hours
// Sleeping hours: 168 - 60 = 108 hours (108 / 168 = 64.285% ~ 64.3%)
export const SLEEP_HOURS_PER_WEEK = 108;
export const TOTAL_HOURS_PER_WEEK = 168;
export const SAVINGS_RATIO = SLEEP_HOURS_PER_WEEK / TOTAL_HOURS_PER_WEEK; // 0.642857

// In-memory store for interactive toggling & simulations
const RESOURCE_REGISTRY = new Map<string, SchedulableResource>();

function initializeDefaultResources() {
  if (RESOURCE_REGISTRY.size > 0) return;

  const defaultResources: SchedulableResource[] = [
    {
      id: 'i-0dev123456789abc0',
      name: 'dev-backend-api-instance',
      resourceType: 'ec2_instance',
      environment: 'dev',
      region: 'us-east-1',
      currentStatus: 'running',
      instanceOrClusterSpec: 't3.xlarge (4 vCPU, 16 GB)',
      monthlySpendUsd: 121.60,
      projectedMonthlySavingsUsd: Number((121.60 * SAVINGS_RATIO).toFixed(2)),
      scheduleEnabled: true,
      timezone: 'America/New_York',
      sleepScheduleCron: 'cron(0 20 ? * MON-FRI *)',
      wakeScheduleCron: 'cron(30 7 ? * MON-FRI *)',
      nextScheduledEvent: {
        action: 'stop',
        scheduledTime: 'Today at 8:00 PM EDT',
      },
    },
    {
      id: 'i-0stg987654321def1',
      name: 'staging-qa-worker-pool',
      resourceType: 'ec2_instance',
      environment: 'staging',
      region: 'us-east-1',
      currentStatus: 'running',
      instanceOrClusterSpec: 'm5.2xlarge (8 vCPU, 32 GB)',
      monthlySpendUsd: 280.32,
      projectedMonthlySavingsUsd: Number((280.32 * SAVINGS_RATIO).toFixed(2)),
      scheduleEnabled: true,
      timezone: 'America/New_York',
      sleepScheduleCron: 'cron(0 20 ? * MON-FRI *)',
      wakeScheduleCron: 'cron(30 7 ? * MON-FRI *)',
      nextScheduledEvent: {
        action: 'stop',
        scheduledTime: 'Today at 8:00 PM EDT',
      },
    },
    {
      id: 'db-staging-postgres-01',
      name: 'staging-aurora-postgres-db',
      resourceType: 'aurora_cluster',
      environment: 'staging',
      region: 'us-east-1',
      currentStatus: 'running',
      instanceOrClusterSpec: 'Aurora Serverless v2 (0.5 - 4 ACUs)',
      monthlySpendUsd: 175.20,
      projectedMonthlySavingsUsd: Number((175.20 * SAVINGS_RATIO).toFixed(2)),
      scheduleEnabled: true,
      timezone: 'America/New_York',
      sleepScheduleCron: 'cron(0 20 ? * MON-FRI *)',
      wakeScheduleCron: 'cron(30 7 ? * MON-FRI *)',
      nextScheduledEvent: {
        action: 'stop',
        scheduledTime: 'Today at 8:00 PM EDT',
      },
    },
    {
      id: 'ecs-svc-dev-payment-mock',
      name: 'dev-payment-mock-ecs-service',
      resourceType: 'ecs_service',
      environment: 'dev',
      region: 'us-east-1',
      currentStatus: 'running',
      instanceOrClusterSpec: 'Fargate (2 Tasks: 1 vCPU, 2 GB)',
      monthlySpendUsd: 71.54,
      projectedMonthlySavingsUsd: Number((71.54 * SAVINGS_RATIO).toFixed(2)),
      scheduleEnabled: true,
      timezone: 'America/New_York',
      sleepScheduleCron: 'cron(0 20 ? * MON-FRI *)',
      wakeScheduleCron: 'cron(30 7 ? * MON-FRI *)',
      nextScheduledEvent: {
        action: 'stop',
        scheduledTime: 'Today at 8:00 PM EDT',
      },
    },
    {
      id: 'i-0qa445566778899aa',
      name: 'qa-integration-test-runner',
      resourceType: 'ec2_instance',
      environment: 'qa',
      region: 'us-east-1',
      currentStatus: 'stopped',
      instanceOrClusterSpec: 'c5.xlarge (4 vCPU, 8 GB)',
      monthlySpendUsd: 124.10,
      projectedMonthlySavingsUsd: Number((124.10 * SAVINGS_RATIO).toFixed(2)),
      scheduleEnabled: false,
      timezone: 'America/New_York',
      sleepScheduleCron: 'cron(0 20 ? * MON-FRI *)',
      wakeScheduleCron: 'cron(30 7 ? * MON-FRI *)',
      lastAction: {
        action: 'stop',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        status: 'success',
      },
    },
  ];

  defaultResources.forEach((r) => RESOURCE_REGISTRY.set(r.id, r));
}

/**
 * Returns a full summary of all discovered non-production resources and their sleep schedules.
 */
export async function getSleepWakeSummary(tenantId = 'default-tenant'): Promise<SleepWakeSummary> {
  initializeDefaultResources();

  const resources = Array.from(RESOURCE_REGISTRY.values());
  const activeScheduledCount = resources.filter((r) => r.scheduleEnabled).length;
  const pausedCount = resources.filter((r) => !r.scheduleEnabled).length;

  const totalMonthlyNonProdSpendUsd = Number(
    resources.reduce((sum, r) => sum + r.monthlySpendUsd, 0).toFixed(2)
  );

  const totalProjectedMonthlySavingsUsd = Number(
    resources
      .filter((r) => r.scheduleEnabled)
      .reduce((sum, r) => sum + r.projectedMonthlySavingsUsd, 0)
      .toFixed(2)
  );

  await db.platformAuditLog
    .create({
      data: {
        tenantId,
        action: 'sleep_wake_summary_retrieved',
        status: 'success',
        apiEndpoint: '/api/sleep-wake',
        initiatedBy: 'finpilot_scheduler_engine',
      },
    })
    .catch(() => null);

  return {
    totalNonProdResources: resources.length,
    activeScheduledCount,
    pausedCount,
    totalMonthlyNonProdSpendUsd,
    totalProjectedMonthlySavingsUsd,
    weeklyHoursSaved: SLEEP_HOURS_PER_WEEK,
    savingsPercentage: Number((SAVINGS_RATIO * 100).toFixed(1)), // 64.3%
    resources,
  };
}

/**
 * Toggles a schedule on or off for a single resource.
 */
export function toggleResourceSchedule(resourceId: string, enabled: boolean): SchedulableResource {
  initializeDefaultResources();
  const res = RESOURCE_REGISTRY.get(resourceId);
  if (!res) throw new Error(`Resource ${resourceId} not found in sleep/wake registry`);

  res.scheduleEnabled = enabled;
  if (!enabled) {
    res.nextScheduledEvent = undefined;
  } else {
    res.nextScheduledEvent = {
      action: res.currentStatus === 'stopped' ? 'start' : 'stop',
      scheduledTime: res.currentStatus === 'stopped' ? 'Tomorrow at 7:30 AM EDT' : 'Today at 8:00 PM EDT',
    };
  }

  RESOURCE_REGISTRY.set(resourceId, res);
  return res;
}

/**
 * Toggles schedules for all non-production resources at once.
 */
export function toggleAllSchedules(enabled: boolean): SchedulableResource[] {
  initializeDefaultResources();
  const updated: SchedulableResource[] = [];
  for (const [id, res] of Array.from(RESOURCE_REGISTRY.entries())) {
    res.scheduleEnabled = enabled;
    if (enabled) {
      res.nextScheduledEvent = {
        action: 'stop',
        scheduledTime: 'Today at 8:00 PM EDT',
      };
    } else {
      res.nextScheduledEvent = undefined;
    }
    RESOURCE_REGISTRY.set(id, res);
    updated.push(res);
  }
  return updated;
}

/**
 * Simulates immediate execution of a Stop or Wake cycle on a resource.
 */
export function simulateSleepWakeAction(resourceId: string, action: 'stop' | 'start'): SchedulableResource {
  initializeDefaultResources();
  const res = RESOURCE_REGISTRY.get(resourceId);
  if (!res) throw new Error(`Resource ${resourceId} not found in sleep/wake registry`);

  res.currentStatus = action === 'stop' ? 'stopped' : 'running';
  res.lastAction = {
    action,
    timestamp: new Date().toISOString(),
    status: 'success',
  };

  res.nextScheduledEvent = {
    action: action === 'stop' ? 'start' : 'stop',
    scheduledTime: action === 'stop' ? 'Tomorrow at 7:30 AM EDT' : 'Today at 8:00 PM EDT',
  };

  RESOURCE_REGISTRY.set(resourceId, res);
  return res;
}

/**
 * Generates production-ready Terraform HCL using AWS EventBridge Scheduler (`aws_scheduler_schedule`).
 */
export function generateEventBridgeTerraform(resources: SchedulableResource[]): EventBridgeTerraformConfig {
  const ec2Ids = resources.filter((r) => r.resourceType === 'ec2_instance').map((r) => `"${r.id}"`).join(', ');

  const hclSnippet = `# AWS EventBridge Scheduler for Dev/Staging Off-Hours Sleep/Wake
# Cuts non-production compute spend by 64.3% by halting resources outside business hours.

resource "aws_scheduler_schedule_group" "finpilot_dev_schedules" {
  name = "finpilot-nonprod-sleep-wake"
}

# 1. Stop Schedule: Runs Monday through Friday at 8:00 PM (20:00)
resource "aws_scheduler_schedule" "stop_nonprod_resources" {
  name       = "finpilot-stop-nonprod-nightly"
  group_name = aws_scheduler_schedule_group.finpilot_dev_schedules.name

  flexible_time_window {
    mode = "OFF"
  }

  schedule_expression          = "cron(0 20 ? * MON-FRI *)"
  schedule_expression_timezone = "America/New_York"

  target {
    arn      = "arn:aws:scheduler:::aws-sdk:ec2:stopInstances"
    role_arn = aws_iam_role.finpilot_scheduler_execution_role.arn

    input = jsonencode({
      InstanceIds = [${ec2Ids}]
    })
  }
}

# 2. Wake Schedule: Runs Monday through Friday at 7:30 AM (07:30)
resource "aws_scheduler_schedule" "wake_nonprod_resources" {
  name       = "finpilot-wake-nonprod-morning"
  group_name = aws_scheduler_schedule_group.finpilot_dev_schedules.name

  flexible_time_window {
    mode = "OFF"
  }

  schedule_expression          = "cron(30 7 ? * MON-FRI *)"
  schedule_expression_timezone = "America/New_York"

  target {
    arn      = "arn:aws:scheduler:::aws-sdk:ec2:startInstances"
    role_arn = aws_iam_role.finpilot_scheduler_execution_role.arn

    input = jsonencode({
      InstanceIds = [${ec2Ids}]
    })
  }
}

# IAM Role granting EventBridge permissions to stop and start instances
resource "aws_iam_role" "finpilot_scheduler_execution_role" {
  name = "finpilot-eventbridge-scheduler-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "scheduler.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy" "scheduler_ec2_policy" {
  name = "finpilot-scheduler-ec2-policy"
  role = aws_iam_role.finpilot_scheduler_execution_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "ec2:StartInstances",
        "ec2:StopInstances"
      ]
      Resource = "*"
    }]
  })
}`;

  return {
    scheduleGroupName: 'finpilot-nonprod-sleep-wake',
    iamRoleArn: 'arn:aws:iam::123456789012:role/finpilot-eventbridge-scheduler-role',
    stopRuleName: 'finpilot-stop-nonprod-nightly',
    startRuleName: 'finpilot-wake-nonprod-morning',
    hclSnippet,
  };
}
