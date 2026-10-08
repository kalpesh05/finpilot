import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import { encryptString, hashExternalId } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    let connections = await db.awsConnection.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'asc' },
    });

    // Auto-heal / enforce exactly ONE default account
    if (connections.length > 0) {
      const defaults = connections.filter((c) => c.isDefault);
      if (defaults.length > 1) {
        // Keep the most recently updated connection as the single default
        const keepDefault = connections.slice().sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
        await db.awsConnection.updateMany({
          where: { tenantId: tenant.id, id: { not: keepDefault.id } },
          data: { isDefault: false },
        });
        await db.awsConnection.update({
          where: { id: keepDefault.id },
          data: { isDefault: true },
        });
        connections = connections.map((c) => ({
          ...c,
          isDefault: c.id === keepDefault.id,
        }));
      } else if (defaults.length === 0) {
        // None marked default - promote first
        const first = connections[0];
        await db.awsConnection.update({
          where: { id: first.id },
          data: { isDefault: true },
        });
        first.isDefault = true;
      }
    }

    const isDemo = connections.some((c) => c.isDemoMode);

    const response = NextResponse.json({
      accounts: connections.map((c) => ({
        id: c.id,
        accountName: c.accountName,
        awsAccountId: c.awsAccountId,
        roleArn: c.roleArn,
        primaryRegion: c.primaryRegion || 'ap-southeast-1',
        status: c.connectionStatus,
        isDefault: c.isDefault,
        isDemoMode: c.isDemoMode,
        supportTier: c.supportTier,
        lastSyncAt: c.lastSyncAt,
      })),
    });

    return withDataSourceMeta(response, {
      id: 'api-accounts',
      name: 'AWS Account Connections',
      dataType: isDemo ? 'MOCK' : 'REAL',
      environment: isDemo ? 'LOCAL' : 'DEVELOPMENT',
      source: isDemo ? 'SQLite (Mock Demo Connections)' : 'SQLite (AwsConnection) + AWS STS',
      delivery: 'DB_SNAPSHOT',
      endpoint: '/api/accounts',
      details: {
        totalAccounts: connections.length,
        hasActiveConnection: connections.some((c) => c.connectionStatus === 'active'),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { accountId, action, accountName, region } = await req.json();
    const tenant = await getOrCreateDefaultTenant();

    if (action === 'set_default') {
      // Unset all as default
      await db.awsConnection.updateMany({
        where: { tenantId: tenant.id },
        data: { isDefault: false },
      });

      // Set target as default
      await db.awsConnection.update({
        where: { id: accountId, tenantId: tenant.id },
        data: { isDefault: true },
      });

      return NextResponse.json({ success: true, message: 'Default active account updated' });
    }

    if (action === 'update_region' && region) {
      await db.awsConnection.update({
        where: { id: accountId, tenantId: tenant.id },
        data: { primaryRegion: region.trim() },
      });
      return NextResponse.json({ success: true, message: 'Primary region updated' });
    }

    if (action === 'rename' && accountName) {
      await db.awsConnection.update({
        where: { id: accountId, tenantId: tenant.id },
        data: { accountName: accountName.trim() },
      });
      return NextResponse.json({ success: true, message: 'Account renamed' });
    }

    if (action === 'delete') {
      return await handleDeleteAccount(tenant.id, accountId);
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { accountId } = await req.json();
    const tenant = await getOrCreateDefaultTenant();
    return await handleDeleteAccount(tenant.id, accountId);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function handleDeleteAccount(tenantId: string, accountId: string) {
  if (!accountId) {
    return NextResponse.json({ error: 'Account ID is required' }, { status: 400 });
  }

  const target = await db.awsConnection.findFirst({
    where: { id: accountId, tenantId },
  });

  if (!target) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  }

  const wasDefault = target.isDefault;

  // Delete the account connection
  await db.awsConnection.delete({
    where: { id: accountId },
  });

  let newActiveAccountId: string | null = null;

  // If the deleted account was default, promote another account or seed a clean demo
  if (wasDefault) {
    const remaining = await db.awsConnection.findFirst({
      where: { tenantId },
      orderBy: { updatedAt: 'desc' },
    });

    if (remaining) {
      await db.awsConnection.update({
        where: { id: remaining.id },
        data: { isDefault: true },
      });
      newActiveAccountId = remaining.id;
    } else {
      // Re-create a clean demo account so the dashboard continues to display smoothly
      const demoExtId = `ext-demo-${Date.now()}`;
      const demoConn = await db.awsConnection.create({
        data: {
          tenantId,
          accountName: 'Demo AWS Environment',
          awsAccountId: '123456789012',
          roleArn: 'arn:aws:iam::123456789012:role/AwsCostAnalyzerCrossAccountRole',
          externalIdEncrypted: encryptString(demoExtId),
          externalIdHash: hashExternalId(demoExtId),
          connectionStatus: 'active',
          supportTier: 'business_enterprise',
          isDemoMode: true,
          isDefault: true,
        },
      });
      newActiveAccountId = demoConn.id;
    }
  }

  // Audit log
  await db.platformAuditLog.create({
    data: {
      tenantId,
      action: 'delete_aws_account',
      status: 'success',
      apiEndpoint: '/api/accounts',
      initiatedBy: 'user_action',
      errorDetails: `Deleted account: ${target.accountName} (${target.awsAccountId || 'Demo'})`,
    },
  });

  return NextResponse.json({
    success: true,
    message: `Account "${target.accountName}" removed successfully.`,
    newActiveAccountId,
  });
}
