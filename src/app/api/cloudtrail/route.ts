import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCloudTrailAuditSummary } from '@/lib/cloudtrail/cloudtrail-client';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = await getTenantAwsAuth(tenant.id).catch(() => null);
    const url = new URL(req.url);
    const category = url.searchParams.get('category') || 'all';
    const risk = url.searchParams.get('risk') || 'all';

    const isLiveAws = Boolean(awsAuth && !awsAuth.isDemoMode);
    // In live AWS accounts, never inject fake phantom $20,000 GPU launches
    const customEvents = isLiveAws ? [] : undefined;
    const summary = await getCloudTrailAuditSummary(tenant.id, category, risk, customEvents);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-cloudtrail',
      name: 'CloudTrail High-Cost API Mutation Tracker',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS CloudTrail API (Audit Events)' : 'CloudTrail Sample Event Catalog',
      delivery: 'LIVE',
      endpoint: '/api/cloudtrail',
    });
  } catch (error: any) {
    console.error('Error in GET /api/cloudtrail:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
