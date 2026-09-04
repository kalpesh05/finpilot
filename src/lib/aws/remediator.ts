import { EC2Client, ModifyVolumeCommand } from '@aws-sdk/client-ec2';
import { db } from '../db';
import { getPrimaryAwsConnection } from '../tenant';
import { decryptString } from '../crypto';
import { assumeCustomerRole } from './sts-client';

export interface RemediationResult {
  success: boolean;
  resourceId: string;
  actionType: string;
  message: string;
  savingsMonthlyUsd: number;
}

/**
 * Executes zero-downtime quick-win remediation on AWS resources.
 */
export async function executeRemediation(params: {
  tenantId: string;
  recommendationId: string;
  dryRun?: boolean;
}): Promise<RemediationResult> {
  const { tenantId, recommendationId } = params;

  // 1. Fetch recommendation
  const rec = await db.computeRecommendation.findUnique({
    where: { id: recommendationId },
  });

  if (!rec || !rec.isActive) {
    throw new Error('Recommendation not found or already remediated.');
  }

  // 2. Fetch connection
  const conn = await getPrimaryAwsConnection(tenantId);
  if (!conn) {
    throw new Error('No active AWS connection found for tenant.');
  }

  const isDemo = conn.isDemoMode;

  if (isDemo) {
    // In demo mode, simulate successful remediation
    await db.computeRecommendation.update({
      where: { id: recommendationId },
      data: { isActive: false },
    });

    await db.remediationAction.create({
      data: {
        tenantId,
        awsAccountId: conn.awsAccountId || 'demo',
        resourceId: rec.resourceId,
        resourceType: rec.resourceType,
        actionType: 'modify_ebs_gp3',
        status: 'success',
        savingsUsd: rec.estimatedMonthlySavingsUsd,
        details: `Simulated upgrade of volume ${rec.resourceId} to gp3 with 3,000 IOPS baseline.`,
      },
    });

    return {
      success: true,
      resourceId: rec.resourceId,
      actionType: 'modify_ebs_gp3',
      message: `Successfully modernized ${rec.resourceId} from gp2 to gp3 storage!`,
      savingsMonthlyUsd: rec.estimatedMonthlySavingsUsd,
    };
  }

  // 3. For live AWS account:
  // If connection is via roleArn or direct credentials
  let credentials: { accessKeyId: string; secretAccessKey: string; sessionToken?: string };

  if (conn.roleArn.includes(':user/')) {
    // Direct IAM user keys stored in env or process
    credentials = {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    };
  } else {
    // AssumeRole via STS
    const assumed = await assumeCustomerRole(tenantId, conn.roleArn, conn.externalIdEncrypted);
    credentials = {
      accessKeyId: assumed.accessKeyId,
      secretAccessKey: assumed.secretAccessKey,
      sessionToken: assumed.sessionToken,
    };
  }

  const region = process.env.AWS_REGION || 'us-east-1';
  const ec2 = new EC2Client({
    region,
    credentials: {
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
      ...(credentials.sessionToken ? { sessionToken: credentials.sessionToken } : {}),
    },
  });

  if (rec.resourceType === 'EBS') {
    try {
      const command = new ModifyVolumeCommand({
        VolumeId: rec.resourceId,
        VolumeType: 'gp3',
      });

      await ec2.send(command);

      // Mark recommendation inactive
      await db.computeRecommendation.update({
        where: { id: recommendationId },
        data: { isActive: false },
      });

      // Record remediation
      await db.remediationAction.create({
        data: {
          tenantId,
          awsAccountId: conn.awsAccountId,
          resourceId: rec.resourceId,
          resourceType: 'EBS',
          actionType: 'modify_ebs_gp3',
          status: 'success',
          savingsUsd: rec.estimatedMonthlySavingsUsd,
          details: `Executed live AWS modify-volume to gp3.`,
        },
      });

      return {
        success: true,
        resourceId: rec.resourceId,
        actionType: 'modify_ebs_gp3',
        message: `AWS volume ${rec.resourceId} successfully upgraded to gp3 with 3,000 IOPS baseline!`,
        savingsMonthlyUsd: rec.estimatedMonthlySavingsUsd,
      };
    } catch (err: any) {
      console.error('Failed to modify volume on AWS:', err);
      throw new Error(`AWS EC2 ModifyVolume failed: ${err.message}`);
    }
  }

  throw new Error(`Automated remediation not supported for resource type: ${rec.resourceType}`);
}
