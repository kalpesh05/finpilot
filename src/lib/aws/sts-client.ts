import { STSClient, AssumeRoleCommand, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { db } from '../db';
import { decryptString } from '../crypto';
import { getAwsEndpointConfig } from './endpoint-config';

export interface AssumedCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken: string;
  expiration: Date;
  endpointUrl?: string;
}

/**
 * Dynamically queries AWS STS to auto-discover the running platform's AWS Account ID.
 * Returns null if no AWS credentials are configured on the host.
 */
export async function getCallerIdentity(): Promise<{ accountId: string; arn: string } | null> {
  try {
    const sts = new STSClient({
      region: process.env.AWS_REGION || 'us-east-1',
      ...getAwsEndpointConfig(),
    });
    const res = await sts.send(new GetCallerIdentityCommand({}));
    if (res.Account) {
      return {
        accountId: res.Account,
        arn: res.Arn || '',
      };
    }
    return null;
  } catch {
    return null;
  }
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
  const externalId =
    encryptedExternalId.split(':').length === 3
      ? decryptString(encryptedExternalId)
      : encryptedExternalId;

  // Use platform credentials or default environment credentials
  const sts = new STSClient({
    region: process.env.AWS_REGION || 'us-east-1',
    ...getAwsEndpointConfig(),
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
      const identity = await getCallerIdentity();
      const trustedAccount = identity?.accountId || process.env.PLATFORM_AWS_ACCOUNT_ID || 'the FinPilot host account';
      throw new Error(
        `Access Denied: Unable to assume role. Please verify that the IAM Role's Trust Policy includes your External ID: "${externalId}" and trusts Platform Account: "${trustedAccount}"`
      );
    } else if (error.name === 'MalformedPolicyDocument' || error.__type?.includes('MalformedPolicyDocument')) {
      throw new Error('Role trust policy is malformed. Please redeploy via the provided CloudFormation template.');
    }

    throw new Error(`AWS Connection Failed: ${error.message || 'Unknown error occurred while assuming role.'}`);
  }
}
