import { STSClient, AssumeRoleCommand } from '@aws-sdk/client-sts';
import { db } from '../db';
import { decryptString } from '../crypto';

export interface AssumedCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken: string;
  expiration: Date;
}

/**
 * Assumes the customer's cross-account IAM Role with their unique External ID.
 * Returns strictly short-lived credentials (< 1 hour).
 * Logs every attempt to the immutable audit log.
 */
export async function assumeCustomerRole(
  tenantId: string,
  roleArn: string,
  encryptedExternalId: string
): Promise<AssumedCredentials> {
  const externalId = decryptString(encryptedExternalId);

  // Use platform credentials or default environment credentials
  const sts = new STSClient({
    region: process.env.AWS_REGION || 'us-east-1',
  });

  const sessionName = `AwsCostAnalyzer-${tenantId.slice(0, 8)}-${Date.now()}`;

  try {
    const command = new AssumeRoleCommand({
      RoleArn: roleArn,
      RoleSessionName: sessionName,
      ExternalId: externalId,
      DurationSeconds: 3600, // 1 hour max lifetime
    });

    const response = await sts.send(command);

    if (!response.Credentials?.AccessKeyId || !response.Credentials?.SecretAccessKey || !response.Credentials?.SessionToken) {
      throw new Error('STS AssumeRole response did not include complete temporary credentials');
    }

    // Audit log success
    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'sts_assume_role',
        status: 'success',
        apiEndpoint: 'sts:AssumeRole',
        initiatedBy: 'system_broker',
      },
    });

    return {
      accessKeyId: response.Credentials.AccessKeyId,
      secretAccessKey: response.Credentials.SecretAccessKey,
      sessionToken: response.Credentials.SessionToken,
      expiration: response.Credentials.Expiration || new Date(Date.now() + 3600 * 1000),
    };
  } catch (error: any) {
    // Record audit failure
    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'sts_assume_role',
        status: 'failure',
        apiEndpoint: 'sts:AssumeRole',
        errorDetails: error.message || String(error),
        initiatedBy: 'system_broker',
      },
    });

    // Provide clear, actionable diagnostic messages based on AWS error codes
    if (error.name === 'AccessDenied' || error.__type?.includes('AccessDenied')) {
      throw new Error(
        `Access Denied: Unable to assume role. Please verify that the IAM Role's Trust Policy includes your External ID: "${externalId}" and trusts Platform Account: "${process.env.PLATFORM_AWS_ACCOUNT_ID || '123456789012'}"`
      );
    } else if (error.name === 'MalformedPolicyDocument' || error.__type?.includes('MalformedPolicyDocument')) {
      throw new Error('Role trust policy is malformed. Please redeploy via the provided CloudFormation template.');
    }

    throw new Error(`AWS Connection Failed: ${error.message || 'Unknown error occurred while assuming role.'}`);
  }
}
