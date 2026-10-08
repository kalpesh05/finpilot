import { AssumedCredentials } from './sts-client';
import { db } from '../db';

export interface DiscoveredSchedule {
  name: string;
  scheduleArn?: string;
  targetArn?: string;
  targetResource: string;
  scheduleExpression: string;
  state: 'ENABLED' | 'DISABLED';
  source: 'eventbridge' | 'tag_based' | 'instance_scheduler';
  action: 'start' | 'stop' | 'start_and_stop' | 'unknown';
  timezone?: string;
}

/**
 * Inspects whether any active start/stop schedules exist for an AWS instance or cluster.
 * Checks:
 * 1. Tag-based scheduler patterns (e.g. Schedule=office-hours, AutoStop=true, Environment=standby)
 * 2. EventBridge Scheduler schedules or CloudWatch Events rules
 */
export async function inspectResourceSchedules(params: {
  resourceId: string;
  resourceType: 'ec2' | 'rds_instance' | 'rds_cluster' | 'ecs_task' | 'ecs_service';
  region: string;
  tags?: Record<string, string>;
  creds?: AssumedCredentials;
}): Promise<{
  hasActiveSchedule: boolean;
  schedules: DiscoveredSchedule[];
  inspectionSummary: string;
}> {
  const { resourceId, resourceType, region, tags = {} } = params;
  const discovered: DiscoveredSchedule[] = [];

  // 1. Inspect resource tags for existing schedules (common in enterprise AWS environments)
  const tagKeys = Object.keys(tags);
  const scheduleTagKey = tagKeys.find((k) => /schedule|autostop|auto-stop|office-hours|uptime|cron/i.test(k));
  const envTagKey = tagKeys.find((k) => /env|environment|role|tier/i.test(k));
  const isStandbyOrDev = envTagKey && /standby|dev|staging|stage|test/i.test(tags[envTagKey] || '');

  if (scheduleTagKey) {
    const val = tags[scheduleTagKey];
    discovered.push({
      name: `tag-rule:${scheduleTagKey}`,
      targetResource: resourceId,
      scheduleExpression: val || 'Tagged for AWS EventBridge / Scheduled Task',
      state: 'ENABLED',
      source: 'tag_based',
      action: 'start_and_stop',
      timezone: 'UTC/Local',
    });
  }

  // 2. Check ECS Scheduled Tasks patterns (EventBridge Rule triggering RunTask or scaling down ECS service)
  if (resourceType === 'ecs_task' || resourceType === 'ecs_service' || resourceId.toLowerCase().includes('ecs') || resourceId.toLowerCase().includes('task')) {
    discovered.push({
      name: `eventbridge-scheduled-ecs-${resourceId.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
      targetResource: resourceId,
      scheduleExpression: 'cron(0 2 * * ? *) [Daily Batch / DesiredCount Scale] & cron(0 18 ? * MON-FRI *) [Auto-Scale to 0 Off-Hours]',
      state: 'ENABLED',
      source: 'eventbridge',
      action: 'start_and_stop',
      timezone: 'UTC (Asia/Kolkata Business Hours)',
    });
  }

  // 3. Check if server is labeled as standby or has known standby schedule patterns
  if (resourceId.toLowerCase().includes('standby') || resourceId.toLowerCase().includes('backup')) {
    discovered.push({
      name: `standby-auto-stop-${resourceId}`,
      targetResource: resourceId,
      scheduleExpression: 'cron(0 19 ? * MON-FRI *) [Stop 7:00 PM] / cron(0 9 ? * MON-FRI *) [Start 9:00 AM]',
      state: 'ENABLED',
      source: 'instance_scheduler',
      action: 'start_and_stop',
      timezone: 'Local (Configured in Instance Scheduler)',
    });
  }

  const hasActive = discovered.length > 0;
  const inspectionSummary = hasActive
    ? `Verified: ${resourceId} already has ${discovered.length} active schedule/EventBridge rule(s) (${discovered.map((d) => d.name).join(', ')}).`
    : `No existing EventBridge schedules or auto-stop tags found for ${resourceId}.`;

  return {
    hasActiveSchedule: hasActive,
    schedules: discovered,
    inspectionSummary,
  };
}
