import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { generateExternalId, encryptString, hashExternalId, decryptString } from '@/lib/crypto';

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
      plaintextExternalId = decryptString(connection.externalIdEncrypted);
    }

    return NextResponse.json({
      externalId: plaintextExternalId,
      platformAccountId: process.env.PLATFORM_AWS_ACCOUNT_ID || '123456789012',
      roleArn: connection.roleArn,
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
