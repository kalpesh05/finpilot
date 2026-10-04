import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { analyzeTagAllocations } from '@/lib/aws/tag-analyzer';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveEc2Fleet, fetchLiveCloudWaste } from '@/lib/aws/live-discovery';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = await getTenantAwsAuth(tenant.id);

    const snapshots = await db.costDailySnapshot.findMany({
      where: { tenantId: tenant.id },
    });

    const totalMonthlySpend = snapshots.reduce((acc, curr) => acc + curr.amountUsd, 0);
    
    let customResources: Array<{ resourceId: string; resourceName: string; serviceName: string; tags: Record<string, string> }> | undefined = undefined;
    let isLiveAws = false;

    if (awsAuth) {
      try {
        const [liveFleet, liveWaste] = await Promise.all([
          fetchLiveEc2Fleet(awsAuth.creds, awsAuth.region),
          fetchLiveCloudWaste(awsAuth.creds, awsAuth.region),
        ]);

        const combined: Array<{ resourceId: string; resourceName: string; serviceName: string; tags: Record<string, string> }> = [];
        liveFleet.forEach((i) => {
          combined.push({
            resourceId: i.instanceId,
            resourceName: i.name,
            serviceName: 'Amazon EC2',
            tags: i.tags || {},
          });
        });
        liveWaste.forEach((w) => {
          combined.push({
            resourceId: w.resourceId,
            resourceName: w.resourceName,
            serviceName: w.resourceType === 'ebs_volume' ? 'Amazon EBS' : 'Amazon EC2',
            tags: w.tags || {},
          });
        });

        if (combined.length > 0) {
          customResources = combined;
          isLiveAws = true;
        }
      } catch (err: any) {
        console.error('Failed to discover tags on live AWS resources:', err?.message || err);
      }
    }

    const audit = analyzeTagAllocations(totalMonthlySpend, customResources);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      audit,
    });

    return withDataSourceMeta(response, {
      id: 'api-tags',
      name: 'Tags & Cost Allocation Audit',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws ? 'AWS Resource Tagging API' : 'Static Tag Distribution Model',
      delivery: 'LIVE',
      endpoint: '/api/tags',
      details: {
        governanceScore: audit.governanceScorePercent,
        awsAccountId: awsAuth?.accountId || 'none',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
