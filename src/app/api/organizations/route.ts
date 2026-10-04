import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getOrganizationsSummary,
  getAccountById,
} from '@/lib/organizations/organizations-engine';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);

    const accountId = url.searchParams.get('accountId');
    if (accountId) {
      const account = getAccountById(accountId);
      if (!account) {
        return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, tenantId: tenant.id, account });
    }

    const summary = getOrganizationsSummary(
      auth?.accountNumber
        ? {
            accountNumber: auth.accountNumber,
            accountName: auth.accountName || 'Connected AWS Account',
          }
        : undefined
    );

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
