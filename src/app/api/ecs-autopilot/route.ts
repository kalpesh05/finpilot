import { NextResponse } from 'next/server';
import {
  getSampleEcsFleet,
  evaluateEcsOptimizations,
  calculateEcsSummary,
} from '@/lib/ecs/ecs-engine';

import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveEcsServices } from '@/lib/aws/live-discovery';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = tenant?.id ? await getTenantAwsAuth(tenant.id).catch(() => null) : null;

    let fleet: any[] = [];
    let isLiveAws = false;

    if (awsAuth) {
      if (awsAuth.isDemoMode) {
        fleet = getSampleEcsFleet();
      } else {
        try {
          const liveServices = await fetchLiveEcsServices(awsAuth.creds, awsAuth.region);
          fleet = liveServices;
          isLiveAws = true;
        } catch (err: any) {
          console.error('Failed to fetch live ECS services:', err?.message || err);
          fleet = [];
        }
      }
    } else {
      fleet = [];
    }

    const servicesWithOptimizations = fleet.map((s) => ({
      ...s,
      optimization: evaluateEcsOptimizations(s),
    }));
    const summary = calculateEcsSummary(fleet);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      services: servicesWithOptimizations,
      summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-ecs-autopilot',
      name: 'ECS & Fargate Cost & Graviton Optimizer',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS ECS (ListClusters & DescribeServices)' : 'Sample ECS Service Fleet',
      delivery: 'LIVE',
      endpoint: '/api/ecs-autopilot',
      details: {
        totalServices: fleet.length,
        awsAccountId: awsAuth?.accountId || 'none',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
