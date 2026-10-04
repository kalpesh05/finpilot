import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { runStorageLensSimulation } from '@/lib/storage-lens/lens-engine';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveS3Buckets } from '@/lib/aws/live-discovery';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const transitionIaDays = url.searchParams.has('iaDays')
      ? parseInt(url.searchParams.get('iaDays')!)
      : undefined;
    const transitionGlacierDays = url.searchParams.has('glacierDays')
      ? parseInt(url.searchParams.get('glacierDays')!)
      : undefined;
    const transitionDeepArchiveDays = url.searchParams.has('deepArchiveDays')
      ? parseInt(url.searchParams.get('deepArchiveDays')!)
      : undefined;
    const abortIncompleteMpuDays = url.searchParams.has('abortMpuDays')
      ? parseInt(url.searchParams.get('abortMpuDays')!)
      : undefined;

    // Discover live S3 buckets from connected AWS account
    const awsAuth = await getTenantAwsAuth(tenant.id);
    let realBuckets: any[] = [];
    let isLiveAws = false;

    if (awsAuth) {
      try {
        realBuckets = await fetchLiveS3Buckets(
          awsAuth.creds,
          awsAuth.region,
          awsAuth.accountId || 'connected'
        );
        isLiveAws = true;
      } catch (err: any) {
        console.error('Error fetching live S3 buckets:', err?.message || err);
      }
    }

    const summary = runStorageLensSimulation(
      {
        transitionIaDays,
        transitionGlacierDays,
        transitionDeepArchiveDays,
        abortIncompleteMpuDays,
      },
      realBuckets
    );

    const response = NextResponse.json({
      success: true,
      tenantId: tenant.id,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-storage-lens',
      name: 'Amazon S3 Storage Lens & Lifecycle',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS S3 (ListBuckets & Lifecycle)' : 'Local Lens Engine',
      delivery: 'LIVE',
      endpoint: '/api/storage-lens',
      details: {
        totalBuckets: summary.totalBucketsCount,
        awsAccountId: awsAuth?.accountId || 'none',
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/storage-lens:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
