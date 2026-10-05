import { NextResponse } from 'next/server';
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

    const activeSelection = getActiveOrgSelection(tenant.id);
    const summary = getOrganizationsSummary(
      auth?.accountNumber
        ? {
            accountNumber: auth.accountNumber,
            accountName: auth.accountName || 'Connected AWS Account',
          }
        : undefined
    );
    const allAccounts = getAllAccounts();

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
    const body = await req.json();
    const { accountId, mode } = body;

    if (!accountId) {
      return NextResponse.json(
        { success: false, error: 'accountId is required' },
        { status: 400 }
      );
    }

    const updated = setActiveOrgSelection(tenant.id, {
      accountId,
      mode: mode || (accountId === '111122223333' || accountId === 'r-root-001' ? 'consolidated_payer' : 'member_account'),
    });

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
