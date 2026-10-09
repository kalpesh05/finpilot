import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getTrustedAdvisorSummary,
  filterAdvisorChecks,
} from '@/lib/trusted-advisor/advisor-engine';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveEc2Fleet, fetchLiveCloudWaste, fetchLiveS3Buckets } from '@/lib/aws/live-discovery';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);

    const tierParam = (url.searchParams.get('tier') || 'business_enterprise') as
      | 'business_enterprise'
      | 'basic_developer';
    const category = url.searchParams.get('category') || undefined;
    const status = url.searchParams.get('status') || undefined;

    let liveFleet: any[] = [];
    let liveWaste: any = undefined;
    let liveS3: any[] = [];

    if (auth?.creds) {
      try {
        const [fleet, waste, s3] = await Promise.all([
          fetchLiveEc2Fleet(auth.creds, auth.region).catch(() => []),
          fetchLiveCloudWaste(auth.creds, auth.region).catch(() => ({
            detachedVolumes: [],
            unassociatedIps: [],
            stoppedInstances: [],
            totalEstimatedMonthlyWasteUsd: 0,
          })),
          fetchLiveS3Buckets(auth.creds, auth.region).catch(() => []),
        ]);
        liveFleet = fleet;
        liveWaste = waste;
        liveS3 = s3;
      } catch (discoveryErr) {
        console.warn('Trusted advisor live discovery error:', discoveryErr);
      }
    }

    const isLiveAws = Boolean(auth && !auth.isDemoMode);

    const summary = getTrustedAdvisorSummary(tierParam, {
      liveFleet,
      liveWaste,
      liveS3,
      accountId: auth?.accountNumber,
      accountName: auth?.accountName,
      isLiveAws,
    });

    let checks = summary.checks;
    if (category || status) {
      checks = filterAdvisorChecks({ category, status });
    }

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
      checks,
    });
  } catch (error: any) {
    console.error('Error in GET /api/trusted-advisor:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
