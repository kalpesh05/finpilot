import { NextResponse } from 'next/server';
import {
  getSampleElastiCacheFleet,
  evaluateClusterOptimizations,
  calculateElastiCacheSummary,
} from '@/lib/elasticache/elasticache-engine';

import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveElastiCacheClusters } from '@/lib/aws/live-discovery';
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
        fleet = getSampleElastiCacheFleet();
      } else {
        try {
          const liveClusters = await fetchLiveElastiCacheClusters(awsAuth.creds, awsAuth.region);
          fleet = liveClusters as any;
          isLiveAws = true;
        } catch (err: any) {
          console.error('Failed to fetch live ElastiCache clusters:', err?.message || err);
          fleet = [];
        }
      }
    } else {
      fleet = [];
    }

    const clustersWithOptimizations = fleet.map((c) => ({
      ...c,
      optimization: evaluateClusterOptimizations(c),
    }));
    const summary = calculateElastiCacheSummary(fleet);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      clusters: clustersWithOptimizations,
      summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-elasticache-tuner',
      name: 'ElastiCache Graviton & Tiering Tuner',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS ElastiCache DescribeCacheClusters' : 'Sample ElastiCache Fleet',
      delivery: 'LIVE',
      endpoint: '/api/elasticache-tuner',
      details: {
        totalClusters: fleet.length,
        awsAccountId: awsAuth?.accountId || 'none',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
