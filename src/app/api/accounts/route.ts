import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    const connections = await db.awsConnection.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'asc' },
    });

    const isDemo = connections.some((c) => c.isDemoMode);

    const response = NextResponse.json({
      accounts: connections.map((c) => ({
        id: c.id,
        accountName: c.accountName,
        awsAccountId: c.awsAccountId,
        roleArn: c.roleArn,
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
    const { accountId, action, accountName } = await req.json();
    const tenant = await getOrCreateDefaultTenant();

    if (action === 'set_default') {
      // Unset all as default
      await db.awsConnection.updateMany({
        where: { tenantId: tenant.id },
        data: { isDefault: false },
      });

      // Set target as default
      await db.awsConnection.update({
        where: { id: accountId },
        data: { isDefault: true },
      });

      return NextResponse.json({ success: true, message: 'Default active account updated' });
    }

    if (action === 'rename' && accountName) {
      await db.awsConnection.update({
        where: { id: accountId },
        data: { accountName },
      });
      return NextResponse.json({ success: true, message: 'Account renamed' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
