import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getOrganizationsSummary,
  getAccountById,
  getAllAccounts,
} from '@/lib/organizations/organizations-engine';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);

    // Compute live/real trailing 30-day spend from DB snapshots
    let realMonthlySpendUsd = 0;
    try {
      const spendAgg = await db.costDailySnapshot.aggregate({
        where: { tenantId: tenant.id },
        _sum: { amountUsd: true },
      });
      realMonthlySpendUsd = spendAgg._sum?.amountUsd || 0;
    } catch {}

    // Find all active connections for multi-account rollup
    let connections: any[] = [];
    try {
      connections = await db.awsConnection.findMany({
        where: { tenantId: tenant.id, connectionStatus: 'active' },
      });
    } catch {}

    const connectedAccount = auth?.accountNumber
      ? {
          accountNumber: auth.accountNumber,
          accountName: auth.accountName || 'Connected AWS Account',
          monthlySpendUsd: realMonthlySpendUsd,
          connections: connections.map((c) => ({
            id: c.id,
            awsAccountId: c.awsAccountId || c.id,
            name: c.accountName || 'Linked Account',
            roleArn: c.roleArn,
            region: c.primaryRegion,
            isDefault: c.isDefault,
            monthlySpendUsd: c.isDefault ? realMonthlySpendUsd : 0,
          })),
        }
      : undefined;

    const accountId = url.searchParams.get('accountId');
    if (accountId) {
      const account = getAccountById(accountId, connectedAccount?.connections);
      if (!account) {
        return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, tenantId: tenant.id, account });
    }

    const summary = getOrganizationsSummary(connectedAccount);

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/organizations:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
