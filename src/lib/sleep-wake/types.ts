/**
 * FinPilot Autonomous Dev/Staging Off-Hours Sleep/Wake Engine - Type Definitions
 * 
 * Defines schemas for managing automated AWS EventBridge Schedules that halt
 * non-production EC2, RDS, Aurora Serverless, and ECS services outside business hours
 * (e.g., Nights & Weekends), cutting non-prod compute spend by ~65.5%.
 */

export type SchedulableResourceType = 
  | 'ec2_instance' 
  | 'rds_instance' 
  | 'aurora_cluster' 
  | 'ecs_service';

export type EnvironmentTier = 'dev' | 'staging' | 'qa' | 'test';

export interface SchedulableResource {
  id: string;
  name: string;
  resourceType: SchedulableResourceType;
  environment: EnvironmentTier;
  region: string;
  currentStatus: 'running' | 'stopped' | 'scaled_to_zero';
  instanceOrClusterSpec: string;
  monthlySpendUsd: number;
  projectedMonthlySavingsUsd: number; // monthlySpendUsd * (108 / 168) ~ 64.3%
  scheduleEnabled: boolean;
  timezone: string; // e.g. 'America/New_York'
  sleepScheduleCron: string; // e.g. 'cron(0 20 ? * MON-FRI *)' (8:00 PM Mon-Fri)
  wakeScheduleCron: string;  // e.g. 'cron(30 7 ? * MON-FRI *)' (7:30 AM Mon-Fri)
  lastAction?: {
    action: 'stop' | 'start';
    timestamp: string;
    status: 'success' | 'failed';
  };
  nextScheduledEvent?: {
    action: 'stop' | 'start';
    scheduledTime: string;
  };
}

export interface SleepWakeSummary {
  totalNonProdResources: number;
  activeScheduledCount: number;
  pausedCount: number;
  totalMonthlyNonProdSpendUsd: number;
  totalProjectedMonthlySavingsUsd: number;
  weeklyHoursSaved: number; // 108 hours sleeping per week
  savingsPercentage: number; // 64.3% ~ 65%
  resources: SchedulableResource[];
}

export interface EventBridgeTerraformConfig {
  scheduleGroupName: string;
  iamRoleArn: string;
  stopRuleName: string;
  startRuleName: string;
  hclSnippet: string;
}
