import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getQuotaSummary, updateTeamQuota } from '@/lib/quotas/quota-engine';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const summary = getQuotaSummary({
      accountId: auth?.accountNumber,
      accountName: auth?.accountName,
    });

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/quotas:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();

    if (!body.teamId) {
      return NextResponse.json(
        { success: false, error: 'teamId is required' },
        { status: 400 }
      );
    }

    const updated = updateTeamQuota(body);
    const summary = getQuotaSummary();

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      updatedTeam: updated,
      summary,
    });
  } catch (error: any) {
    console.error('Error in POST /api/quotas:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
