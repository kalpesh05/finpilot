import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getActiveOrgSelection,
  setActiveOrgSelection,
  getOrganizationsSummary,
  getAllAccounts,
} from '@/lib/organizations/organizations-engine';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);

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
            id: c.awsAccountId || c.id,
            name: c.accountName || 'Linked Account',
            roleArn: c.roleArn,
            region: c.primaryRegion,
            isDefault: c.isDefault,
          })),
        }
      : undefined;

    const activeSelection = getActiveOrgSelection(tenant.id, connectedAccount);
    const summary = getOrganizationsSummary(connectedAccount);
    const allAccounts = getAllAccounts(connectedAccount?.connections);

    return NextResponse.json({
      success: true,
      activeSelection,
      masterAccountId: summary.masterAccountId,
      masterAccountName: summary.masterAccountName,
      totalMonthlySpendUsd: summary.totalMonthlySpendUsd,
      pooledSavingsUsd: summary.pooledSavingsUsd,
      allAccounts,
      summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/organizations/active-account:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const body = await req.json();
    const { accountId, mode } = body;

    if (!accountId) {
      return NextResponse.json(
        { success: false, error: 'accountId is required' },
        { status: 400 }
      );
    }

    const connectedAccount = auth?.accountNumber
      ? {
          accountNumber: auth.accountNumber,
          accountName: auth.accountName || 'Connected AWS Account',
        }
      : undefined;

    const updated = setActiveOrgSelection(
      tenant.id,
      {
        accountId,
        mode: mode || (accountId === auth?.accountNumber || accountId === 'r-root-001' ? 'consolidated_payer' : 'member_account'),
      },
      connectedAccount
    );

    return NextResponse.json({
      success: true,
      activeSelection: updated,
      message: `Active view switched to ${updated.accountName} (${updated.mode})`,
    });
  } catch (error: any) {
    console.error('Error in POST /api/organizations/active-account:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
