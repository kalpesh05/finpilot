import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { generateExternalId, encryptString, hashExternalId, decryptString } from '@/lib/crypto';

import { getCallerIdentity } from '@/lib/aws/sts-client';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    let connection = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    });

    let plaintextExternalId: string;
    let hasDirectCredentials = false;

    if (!connection) {
      plaintextExternalId = generateExternalId();
      const encrypted = encryptString(plaintextExternalId);
      const hash = hashExternalId(plaintextExternalId);

      connection = await db.awsConnection.create({
        data: {
          tenantId: tenant.id,
          roleArn: '',
          externalIdEncrypted: encrypted,
          externalIdHash: hash,
          connectionStatus: 'pending',
        },
      });
    } else {
      const decrypted = decryptString(connection.externalIdEncrypted);
      if (decrypted.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(decrypted);
          if (parsed && (parsed.secretAccessKey || parsed.accessKeyId)) {
            plaintextExternalId = 'direct-iam-credentials';
            hasDirectCredentials = true;
          } else {
            plaintextExternalId = decrypted;
          }
        } catch {
          plaintextExternalId = 'direct-iam-credentials';
          hasDirectCredentials = true;
        }
      } else {
        plaintextExternalId = decrypted;
      }
    }

    // Auto-detect host AWS account dynamically via STS, fallback to connection awsAccountId or placeholder
    const callerIdentity = await getCallerIdentity();
    const platformAccountId = callerIdentity?.accountId || process.env.PLATFORM_AWS_ACCOUNT_ID || '123456789012';

    return NextResponse.json({
      externalId: plaintextExternalId,
      hasDirectCredentials,
      platformAccountId,
      autoDetected: !!callerIdentity?.accountId,
      roleArn: connection.roleArn,
      awsAccountId: connection.awsAccountId,
      accountName: connection.accountName,
      primaryRegion: connection.primaryRegion || 'ap-southeast-1',
      connectionStatus: connection.connectionStatus,
      isDemoMode: connection.isDemoMode,
    });
  } catch (error: any) {
    console.error('Error in /api/connect:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to initialize connection' },
      { status: 500 }
    );
  }
}
