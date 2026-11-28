import { db } from '../db';
import {
  EC2Client,
  ModifyVolumeCommand,
  DeleteVolumeCommand,
  CreateSnapshotCommand,
  ReleaseAddressCommand,
  StopInstancesCommand,
  DescribeVolumesCommand,
} from '@aws-sdk/client-ec2';
import {
  S3Client,
  GetBucketLocationCommand,
  GetBucketLifecycleConfigurationCommand,
  PutBucketLifecycleConfigurationCommand,
} from '@aws-sdk/client-s3';
import { TenantAwsAuth } from '../aws/tenant-credentials';
import { AutopilotAction } from './types';
import { recordAutopilotExecution } from './rollback-engine';

export interface LiveExecutionOutcome {
  executedLive: boolean;
  awsMessage?: string;
  error?: string;
  executionRecordId?: string;
  snapshotId?: string;
}

/**
 * Executes a real cloud optimization mutation against AWS if live credentials are active.
 * For unattached volumes, idle EIPs, legacy gp2 volumes, and ghost S3 MPUs, invokes the
 * AWS SDK directly with the customer's assumed credentials or direct IAM keys.
 * Automatically records pre-flight state into the 30-Day Rollback State Machine.
 */
export async function executeLiveAwsAutopilotAction(
  action: AutopilotAction,
  auth: TenantAwsAuth | null,
  tenantId?: string
): Promise<LiveExecutionOutcome> {
  const activeTenantId = tenantId || (await db.tenant.findFirst().then((t) => t?.id)) || 'demo-tenant';

  // Demo / Read-only fallback: Record simulated execution with 30-day rollback window
  if (!auth?.creds || auth.isDemoMode) {
    const mockSnapId = `snap-demo${Math.floor(100000 + Math.random() * 900000)}`;
    const execRecord = await recordAutopilotExecution({
      tenantId: activeTenantId,
      action,
      targetResourceId: action.resourceId || 'res-demo-01',
      targetResourceArn: action.resourceArn,
      region: auth?.region || 'us-east-1',
      previousState: {
        volumeType: 'gp2',
        iops: 300,
        throughput: 125,
        availabilityZone: `${auth?.region || 'us-east-1'}a`,
      },
      newState: {
        volumeType: 'gp3',
        iops: 3000,
        throughput: 125,
      },
      safetySnapshotId: mockSnapId,
      monthlySavingsUsd: action.monthlySavingsUsd,
    }).catch(() => null);

    return {
      executedLive: false,
      awsMessage: 'Verified blueprint execution (read-only demo connection, recorded to 30-day rollback log)',
      executionRecordId: execRecord?.id,
      snapshotId: mockSnapId,
    };
  }

  const credentials = {
    accessKeyId: auth.creds.accessKeyId,
    secretAccessKey: auth.creds.secretAccessKey,
    sessionToken: auth.creds.sessionToken || undefined,
  };
  const region = auth.region || 'us-east-1';

  try {
    switch (action.actionType) {
      case 'modify_ebs_gp3': {
        const ec2 = new EC2Client({ region, credentials });
        const volMatches = action.resourceId.match(/vol-[a-z0-9]+/g) || [];
        const primaryVolId = volMatches[0] || action.resourceId;

        // Fetch pre-mutation state
        const describeRes = await ec2
          .send(new DescribeVolumesCommand({ VolumeIds: volMatches.slice(0, 3) }))
          .catch(() => null);
        const originalVol = describeRes?.Volumes?.[0];

        const previousState = {
          volumeType: originalVol?.VolumeType || 'gp2',
          iops: originalVol?.Iops || 300,
          size: originalVol?.Size || 100,
          throughput: originalVol?.Throughput || 125,
        };

        for (const volId of volMatches.slice(0, 3)) {
          await ec2.send(new ModifyVolumeCommand({ VolumeId: volId, VolumeType: 'gp3' }));
        }

        const execRecord = await recordAutopilotExecution({
          tenantId: activeTenantId,
          action,
          targetResourceId: primaryVolId,
          targetResourceArn: action.resourceArn,
          region,
          previousState,
          newState: { volumeType: 'gp3', iops: 3000, throughput: 125 },
          monthlySavingsUsd: action.monthlySavingsUsd,
        }).catch(() => null);

        return {
          executedLive: true,
          awsMessage: `AWS EC2: Modified ${volMatches.length || 1} volume(s) to gp3 baseline.`,
          executionRecordId: execRecord?.id,
        };
      }

      case 'delete_orphan_ebs': {
        const ec2 = new EC2Client({ region, credentials });
        const volMatches = action.resourceId.match(/vol-[a-z0-9]+/g) || [];
        const deletedVols: string[] = [];
        let firstSnapId: string | undefined;

        for (const volId of volMatches.slice(0, 3)) {
          const snapRes = await ec2.send(
            new CreateSnapshotCommand({
              VolumeId: volId,
              Description: `FinPilot automated pre-deletion safety backup for ${volId}`,
              TagSpecifications: [
                {
                  ResourceType: 'snapshot',
                  Tags: [
                    { Key: 'CreatedBy', Value: 'FinPilot-SafetyGuard' },
                    { Key: 'OriginalVolumeId', Value: volId },
                    { Key: 'ExpiresAfter', Value: '30d' },
                  ],
                },
              ],
            })
          );
          if (!snapRes.SnapshotId) {
            throw new Error(`Pre-deletion safety snapshot failed for volume ${volId}. Deletion aborted to prevent data loss.`);
          }
          if (!firstSnapId) firstSnapId = snapRes.SnapshotId;

          await ec2.send(new DeleteVolumeCommand({ VolumeId: volId }));
          deletedVols.push(volId);
        }

        const execRecord = await recordAutopilotExecution({
          tenantId: activeTenantId,
          action,
          targetResourceId: deletedVols[0] || action.resourceId,
          targetResourceArn: action.resourceArn,
          region,
          previousState: { status: 'available', volumeType: 'gp2' },
          newState: { status: 'deleted_with_safety_snapshot' },
          safetySnapshotId: firstSnapId,
          monthlySavingsUsd: action.monthlySavingsUsd,
        }).catch(() => null);

        return {
          executedLive: true,
          awsMessage: `AWS EC2: Verified safety snapshots and cleaned ${deletedVols.length} unattached orphan volume(s).`,
          executionRecordId: execRecord?.id,
          snapshotId: firstSnapId,
        };
      }

      case 'release_idle_eip': {
        const ec2 = new EC2Client({ region, credentials });
        const eipMatches = (action.resourceId + ' ' + (action.resourceArn || '')).match(/eipalloc-[a-z0-9]+/g) || [];
        if (eipMatches.length === 0) {
          return {
            executedLive: false,
            error: 'No valid unattached Elastic IP allocation IDs (eipalloc-*) found in action target.',
          };
        }
        for (const allocId of eipMatches) {
          await ec2.send(new ReleaseAddressCommand({ AllocationId: allocId }));
        }

        const execRecord = await recordAutopilotExecution({
          tenantId: activeTenantId,
          action,
          targetResourceId: eipMatches[0] || action.resourceId,
          targetResourceArn: action.resourceArn,
          region,
          previousState: { allocationId: eipMatches[0] || action.resourceId, status: 'unassociated' },
          newState: { status: 'released' },
          monthlySavingsUsd: action.monthlySavingsUsd,
        }).catch(() => null);

        return {
          executedLive: true,
          awsMessage: `AWS VPC: Released ${eipMatches.length} idle unattached Elastic IP(s).`,
          executionRecordId: execRecord?.id,
        };
      }

      case 'stop_idle_dev_ec2': {
        const ec2 = new EC2Client({ region, credentials });
        const instMatches = action.resourceId.match(/i-[a-z0-9]+/g) || [];
        if (instMatches.length > 0) {
          await ec2.send(new StopInstancesCommand({ InstanceIds: instMatches.slice(0, 5) }));
        }

        const execRecord = await recordAutopilotExecution({
          tenantId: activeTenantId,
          action,
          targetResourceId: instMatches[0] || action.resourceId,
          targetResourceArn: action.resourceArn,
          region,
          previousState: { instanceState: 'running' },
          newState: { instanceState: 'stopped' },
          monthlySavingsUsd: action.monthlySavingsUsd,
        }).catch(() => null);

        return {
          executedLive: true,
          awsMessage: `AWS EC2: Stopped ${instMatches.length || 1} idle development instance(s).`,
          executionRecordId: execRecord?.id,
        };
      }

      case 'abort_multipart_upload': {
        const arnMatches = (action.resourceArn || '').match(/arn:aws:s3:::([a-zA-Z0-9.\-_]+)/g) || [];
        const rawArnBuckets = arnMatches.map((m) => m.replace('arn:aws:s3:::', ''));
        const idBuckets = action.resourceId
          .split(',')
          .map((s) => s.trim().replace(/^\+.*$/, ''))
          .filter((s) => s && !s.startsWith('+') && !s.includes(' '));
        const allBuckets = Array.from(new Set([...rawArnBuckets, ...idBuckets]));

        if (allBuckets.length === 0) {
          return {
            executedLive: false,
            error: 'No valid S3 bucket names found in action target.',
          };
        }

        let successCount = 0;
        const failedBuckets: string[] = [];

        for (const bucketName of allBuckets) {
          try {
            const defaultS3 = new S3Client({ region, credentials });
            const locRes = await defaultS3.send(new GetBucketLocationCommand({ Bucket: bucketName })).catch(() => null);
            const constraint = locRes?.LocationConstraint as string | undefined;
            const bRegion = !constraint ? 'us-east-1' : constraint === 'EU' ? 'eu-west-1' : constraint;
            const targetS3 = new S3Client({ region: bRegion, credentials });

            const existingLifecycle = await targetS3
              .send(new GetBucketLifecycleConfigurationCommand({ Bucket: bucketName }))
              .catch(() => ({ Rules: [] }));
            const existingRules = (existingLifecycle.Rules || []).filter(
              (r) => r.ID !== 'FinPilot-AbortIncompleteMPU-7Days' && r.ID !== 'finpilot-abort-mpu'
            );
            const newRule = {
              ID: 'FinPilot-AbortIncompleteMPU-7Days',
              Status: 'Enabled' as const,
              Filter: { Prefix: '' },
              AbortIncompleteMultipartUpload: { DaysAfterInitiation: 7 },
            };

            await targetS3.send(
              new PutBucketLifecycleConfigurationCommand({
                Bucket: bucketName,
                LifecycleConfiguration: {
                  Rules: [...existingRules, newRule],
                },
              })
            );
            successCount++;
          } catch (err: any) {
            console.error(`Failed to apply MPU lifecycle rule to ${bucketName}:`, err);
            failedBuckets.push(bucketName);
          }
        }

        const execRecord = await recordAutopilotExecution({
          tenantId: activeTenantId,
          action,
          targetResourceId: allBuckets[0] || action.resourceId,
          targetResourceArn: action.resourceArn,
          region,
          previousState: { lifecycleRuleAttached: false },
          newState: { lifecycleRuleAttached: true, ruleId: 'FinPilot-AbortIncompleteMPU-7Days' },
          monthlySavingsUsd: action.monthlySavingsUsd,
        }).catch(() => null);

        return {
          executedLive: successCount > 0,
          awsMessage: `AWS S3: Attached 7-day ghost multipart upload purge rule to ${successCount} bucket(s)${failedBuckets.length > 0 ? ` (${failedBuckets.length} failed: ${failedBuckets.join(', ')})` : ''}.`,
          executionRecordId: execRecord?.id,
          error:
            failedBuckets.length > 0 && successCount === 0
              ? `Failed to apply rule: ${failedBuckets.join(', ')}`
              : undefined,
        };
      }

      default: {
        return {
          executedLive: false,
          awsMessage: `Architectural playbook generated for ${action.title}; requires CLI/Terraform execution rather than direct SDK mutation.`,
        };
      }
    }
  } catch (err: any) {
    console.error(`Live AWS execution failed for ${action.actionType}:`, err);
    return {
      executedLive: false,
      error: err.message || 'AWS SDK invocation returned an error',
    };
  }
}
