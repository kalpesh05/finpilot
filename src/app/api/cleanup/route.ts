import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCleanupScanSummary, scanCloudWasteInventory } from '@/lib/cleanup/scanner';
import { executeSafeCleanupSimulation } from '@/lib/cleanup/executor';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveCloudWaste, scanMultiRegionZombieAssets } from '@/lib/aws/live-discovery';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import { CloudWasteItem } from '@/lib/cleanup/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const multiRegion = searchParams.get('multiRegion') === 'true';

    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = await getTenantAwsAuth(tenant.id);

    let items: CloudWasteItem[] = [];
    let isLiveAws = false;

    if (awsAuth) {
      if (awsAuth.isDemoMode) {
        items = scanCloudWasteInventory();
      } else {
        try {
          const liveWaste = await fetchLiveCloudWaste(awsAuth.creds, awsAuth.region, multiRegion);
          items = liveWaste;
          isLiveAws = true;
        } catch (err: any) {
          console.error('Failed to scan live cloud waste:', err?.message || err);
          items = [];
        }
      }
    } else {
      items = [];
    }

    const summary = getCleanupScanSummary(tenant.id, items);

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
