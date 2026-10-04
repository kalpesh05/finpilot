import { db } from '../db';
import { decryptString } from '../crypto';
import { assumeCustomerRole, AssumedCredentials } from './sts-client';
import { wrapDirectCredentials } from './direct-client';

export interface TenantAwsAuth {
  creds: AssumedCredentials;
  region: string;
  accountId?: string;
  isDemoMode: boolean;
}

/**
 * Resolves active AWS credentials for the tenant.
 * Returns null if no active AWS connection is configured.
 */
export async function getTenantAwsAuth(tenantId: string): Promise<TenantAwsAuth | null> {
  const connection =
    (await db.awsConnection.findFirst({
      where: { tenantId, isDefault: true },
    })) ||
    (await db.awsConnection.findFirst({
      where: { tenantId },
    }));

  if (!connection || connection.isDemoMode || connection.connectionStatus !== 'active') {
    return null;
  }

  const region = connection.primaryRegion || 'us-east-1';

  // Direct IAM User credentials stored in externalIdEncrypted
  if (connection.roleArn.includes(':user/')) {
    let parsedCreds: any = null;
    try {
      const decrypted = decryptString(connection.externalIdEncrypted);
      parsedCreds = JSON.parse(decrypted);
    } catch {}

    if (parsedCreds && parsedCreds.accessKeyId && parsedCreds.secretAccessKey) {
      return {
        creds: wrapDirectCredentials({
          accessKeyId: parsedCreds.accessKeyId,
          secretAccessKey: parsedCreds.secretAccessKey,
          region: parsedCreds.region || region,
        }),
        region: parsedCreds.region || region,
        accountId: connection.awsAccountId || undefined,
        isDemoMode: false,
      };
    }
    return null;
  }

  // Cross-Account IAM Role assumeRole
  try {
    const creds = await assumeCustomerRole(
      tenantId,
      connection.roleArn,
      connection.externalIdEncrypted
    );
    return {
      creds,
      region,
      accountId: connection.awsAccountId || undefined,
      isDemoMode: false,
    };
  } catch (err) {
    console.error('getTenantAwsAuth error for tenant:', tenantId, err);
    return null;
  }
}
