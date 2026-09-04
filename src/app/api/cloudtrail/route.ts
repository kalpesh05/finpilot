import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCloudTrailAuditSummary } from '@/lib/cloudtrail/cloudtrail-client';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);
    const category = url.searchParams.get('category') || 'all';
    const risk = url.searchParams.get('risk') || 'all';

    const summary = await getCloudTrailAuditSummary(tenant.id, category, risk);

    return NextResponse.json({
      success: true,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/cloudtrail:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
