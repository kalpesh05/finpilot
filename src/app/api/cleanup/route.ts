import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCleanupScanSummary, scanCloudWasteInventory } from '@/lib/cleanup/scanner';
import { executeSafeCleanupSimulation } from '@/lib/cleanup/executor';
import { db } from '@/lib/db';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveCloudWaste, scanMultiRegionZombieAssets } from '@/lib/aws/live-discovery';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import { CloudWasteItem } from '@/lib/cleanup/types';

import { scanMultiSignalCloudWaste } from '@/lib/cleanup/multi-signal-sentinel';
import { trackUsageEvent, logError } from '@/lib/telemetry';
import { getOptionalSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const multiRegion = searchParams.get('multiRegion') === 'true';

    const tenant = await getOrCreateDefaultTenant();
    const [awsAuth, pastRemediations] = await Promise.all([
      getTenantAwsAuth(tenant.id),
      db.remediationAction.findMany({ where: { tenantId: tenant.id } }).catch(() => []),
    ]);

    const completedSet = new Set(
      pastRemediations
        .filter((r) => r.status === 'success' || r.status === 'completed')
        .flatMap((r) => [
          r.resourceId,
          r.id,
          ...(r.resourceId.match(/(i-[a-z0-9]+|vol-[a-z0-9]+|eipalloc-[a-z0-9]+|[a-zA-Z0-9._-]+)/g) || []),
        ])
    );

    let items: CloudWasteItem[] = [];
    let isLiveAws = false;

    if (awsAuth) {
      if (awsAuth.isDemoMode) {
        items = await scanMultiSignalCloudWaste(null, 'us-east-1', multiRegion);
      } else {
        try {
          items = await scanMultiSignalCloudWaste(awsAuth.creds, awsAuth.region, multiRegion);
          isLiveAws = true;
        } catch (err: any) {
          console.error('Failed to scan live cloud waste:', err?.message || err);
          items = [];
        }
      }
    } else {
      items = await scanMultiSignalCloudWaste(null, 'us-east-1', multiRegion);
    }

    items = items.filter((item) => !completedSet.has(item.resourceId) && !completedSet.has(item.id));

    const summary = getCleanupScanSummary(tenant.id, items);

    const session = await getOptionalSession();
    void trackUsageEvent({
      userId: session?.userId,
      tenantId: tenant.id,
      userEmail: session?.email,
      route: '/api/cleanup',
      feature: 'cleanup',
      action: isLiveAws ? 'live_waste_scan' : 'sample_waste_scan',
    });

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-cleanup',
      name: 'Cloud Waste Cleaner',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS EC2 DescribeVolumes & DescribeAddresses' : 'Static Waste Catalog',
      delivery: 'LIVE',
      endpoint: '/api/cleanup',
      details: {
        totalItems: summary.totalWasteItems,
        awsAccountId: awsAuth?.accountId || 'none',
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/cleanup:', error);
    void logError({
      route: '/api/cleanup',
      method: 'GET',
      statusCode: 500,
      message: error?.message || 'Cleanup API error',
      stack: error?.stack,
    });
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const { itemIds } = body;

    const result = await executeSafeCleanupSimulation(tenant.id, itemIds);

    return NextResponse.json({
      ...result,
    });
  } catch (error: any) {
    console.error('Error in POST /api/cleanup:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
