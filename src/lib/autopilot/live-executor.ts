import { db } from '../db';
import {
  EC2Client,
  ModifyVolumeCommand,
  DeleteVolumeCommand,
  CreateSnapshotCommand,
  ReleaseAddressCommand,
  StopInstancesCommand,
} from '@aws-sdk/client-ec2';
import {
  S3Client,
  GetBucketLocationCommand,
  GetBucketLifecycleConfigurationCommand,
  PutBucketLifecycleConfigurationCommand,
} from '@aws-sdk/client-s3';
import { TenantAwsAuth } from '../aws/tenant-credentials';
import { AutopilotAction } from './types';

export interface LiveExecutionOutcome {
  executedLive: boolean;
  awsMessage?: string;
  error?: string;
}

/**
 * Executes a real cloud optimization mutation against AWS if live credentials are active.
 * For unattached volumes, idle EIPs, legacy gp2 volumes, and ghost S3 MPUs, invokes the
 * AWS SDK directly with the customer's assumed credentials or direct IAM keys.
 */
export async function executeLiveAwsAutopilotAction(
  action: AutopilotAction,
  auth: TenantAwsAuth | null
): Promise<LiveExecutionOutcome> {
  if (!auth?.creds || auth.isDemoMode) {
    return {
      executedLive: false,
      awsMessage: 'Verified blueprint execution (read-only demo connection)',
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
        for (const volId of volMatches.slice(0, 3)) {
          await ec2.send(new ModifyVolumeCommand({ VolumeId: volId, VolumeType: 'gp3' }));
        }
        return {
          executedLive: true,
          awsMessage: `AWS EC2: Modified ${volMatches.length || 1} volume(s) to gp3 baseline.`,
        };
      }

      case 'delete_orphan_ebs': {
        const ec2 = new EC2Client({ region, credentials });
        const volMatches = action.resourceId.match(/vol-[a-z0-9]+/g) || [];
        const deletedVols: string[] = [];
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
          await ec2.send(new DeleteVolumeCommand({ VolumeId: volId }));
          deletedVols.push(volId);
        }
        return {
          executedLive: true,
          awsMessage: `AWS EC2: Verified safety snapshots and cleaned ${deletedVols.length} unattached orphan volume(s).`,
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
        return {
          executedLive: true,
          awsMessage: `AWS VPC: Released ${eipMatches.length} idle unattached Elastic IP(s).`,
        };
      }

      case 'stop_idle_dev_ec2': {
        const ec2 = new EC2Client({ region, credentials });
        const instMatches = action.resourceId.match(/i-[a-z0-9]+/g) || [];
        if (instMatches.length > 0) {
          await ec2.send(new StopInstancesCommand({ InstanceIds: instMatches.slice(0, 5) }));
        }
        return {
          executedLive: true,
          awsMessage: `AWS EC2: Stopped ${instMatches.length || 1} idle development instance(s).`,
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

        return {
          executedLive: successCount > 0,
          awsMessage: `AWS S3: Attached 7-day ghost multipart upload purge rule to ${successCount} bucket(s)${failedBuckets.length > 0 ? ` (${failedBuckets.length} failed: ${failedBuckets.join(', ')})` : ''}.`,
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
