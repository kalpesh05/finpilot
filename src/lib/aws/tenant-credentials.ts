import { db } from '../db';
import { decryptString } from '../crypto';
import { assumeCustomerRole, AssumedCredentials } from './sts-client';
import { wrapDirectCredentials } from './direct-client';

export interface TenantAwsAuth {
  creds: AssumedCredentials;
  region: string;
  accountId?: string;
  accountNumber?: string;
  accountName?: string;
  connectionId?: string;
  isDemoMode: boolean;
}

/**
 * Resolves active AWS credentials for the tenant.
 * Returns null if no active AWS connection is configured.
 */
export async function getTenantAwsAuth(tenantId: string, connectionId?: string): Promise<TenantAwsAuth | null> {
  let connection = null;
  try {
    connection = connectionId
      ? await db.awsConnection.findFirst({ where: { id: connectionId, tenantId } })
      : (await db.awsConnection.findFirst({
          where: { tenantId, isDefault: true, isDemoMode: false, connectionStatus: 'active' },
        })) ||
        (await db.awsConnection.findFirst({
          where: { tenantId, isDemoMode: false, connectionStatus: 'active' },
        })) ||
        (await db.awsConnection.findFirst({
          where: { tenantId, isDefault: true },
        })) ||
        (await db.awsConnection.findFirst({
          where: { tenantId },
        }));
  } catch {
    return null;
  }

  if (!connection || connection.isDemoMode || connection.connectionStatus !== 'active') {
    return null;
  }

  // 1. Direct IAM credentials stored in externalIdEncrypted
  let parsedCreds: any = null;
  try {
    const decrypted = decryptString(connection.externalIdEncrypted);
    parsedCreds = JSON.parse(decrypted);
  } catch {}

  let region = connection.primaryRegion || parsedCreds?.region || 'ap-southeast-1';
  // Auto-heal legacy 'us-east-1' schema default to ap-southeast-1
  if (region === 'us-east-1') {
    region = 'ap-southeast-1';
    db.awsConnection.update({
      where: { id: connection.id },
      data: { primaryRegion: region },
    }).catch(() => {});
  }

  if (parsedCreds && parsedCreds.accessKeyId && parsedCreds.secretAccessKey) {
    const effectiveRegion =
      parsedCreds.region && parsedCreds.region !== 'us-east-1' ? parsedCreds.region : region;
    if (connection.primaryRegion !== effectiveRegion) {
      db.awsConnection.update({
        where: { id: connection.id },
        data: { primaryRegion: effectiveRegion },
      }).catch(() => {});
    }
    return {
      creds: wrapDirectCredentials({
        accessKeyId: parsedCreds.accessKeyId,
        secretAccessKey: parsedCreds.secretAccessKey,
        region: effectiveRegion,
      }),
      region: effectiveRegion,
      accountId: connection.awsAccountId || parsedCreds.accountId || undefined,
      accountNumber: connection.awsAccountId || parsedCreds.accountId || undefined,
      accountName: connection.accountName,
      connectionId: connection.id,
      isDemoMode: false,
    };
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
      accountNumber: connection.awsAccountId || undefined,
      accountName: connection.accountName,
      connectionId: connection.id,
      isDemoMode: false,
    };
  } catch (err) {
    console.error('getTenantAwsAuth error for tenant:', tenantId, err);
    return null;
  }
}
