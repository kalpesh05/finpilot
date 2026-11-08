import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { analyzeKubernetesCluster } from '@/lib/aws/kubernetes-engine';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveEksClusters } from '@/lib/aws/live-discovery';
import { fetchLiveContainerInsights } from '@/lib/aws/container-insights';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    // Get active account
    const awsAuth = await getTenantAwsAuth(session.tenantId);

    let totalEc2Spend = 1450;
    let customClusterName: string | undefined = undefined;
    let customVersion: string | undefined = undefined;
    let isLiveAws = false;

    if (awsAuth) {
      if (awsAuth.isDemoMode) {
        const clusterData = analyzeKubernetesCluster(totalEc2Spend, customClusterName, customVersion);
        return NextResponse.json({
          success: true,
          isLiveAws: false,
          hasContainerInsights: false,
          cluster: clusterData,
        });
      }

      // Real Live AWS Account
      let liveClusters: any[] = [];
      try {
        liveClusters = await fetchLiveEksClusters(awsAuth.creds, awsAuth.region);
      } catch (err: any) {
        console.error('Failed to fetch live EKS clusters:', err?.message || err);
      }

      if (liveClusters.length === 0) {
        return NextResponse.json({
          success: true,
          isLiveAws: true,
          hasClusters: false,
          hasContainerInsights: false,
          cluster: null,
          region: awsAuth.region,
          awsAccountId: awsAuth.accountId,
          message: `No active Amazon EKS clusters found in this AWS account (${awsAuth.region}).`,
        });
      }

      customClusterName = liveClusters[0].clusterName;
      customVersion = liveClusters[0].version;
      isLiveAws = true;

      const ec2Cost = await db.costDailySnapshot.aggregate({
        where: {
          tenantId: session.tenantId,
          serviceName: { contains: 'EC2' },
        },
        _sum: { amountUsd: true },
      });

      if (ec2Cost._sum.amountUsd && ec2Cost._sum.amountUsd > 0) {
        totalEc2Spend = ec2Cost._sum.amountUsd;
      }

      let liveInsights = null;
      if (customClusterName) {
        try {
          liveInsights = await fetchLiveContainerInsights(
            awsAuth.creds,
            awsAuth.region,
            customClusterName,
            'EKS',
            totalEc2Spend
          );
        } catch (ciErr) {
          console.warn('Container Insights fetch skipped:', ciErr);
        }
      }

      const clusterData = analyzeKubernetesCluster(
        totalEc2Spend,
        customClusterName,
        customVersion,
        liveInsights || undefined
      );

      return NextResponse.json({
        success: true,
        isLiveAws,
        awsAccountId: awsAuth.accountId || null,
        accountName: awsAuth.accountName || null,
        hasContainerInsights: Boolean(liveInsights?.isContainerInsightsActive),
        cluster: clusterData,
      });
    } else {
      // Demo mode fallback
      const clusterData = analyzeKubernetesCluster(totalEc2Spend);
      return NextResponse.json({
        success: true,
        isLiveAws: false,
        hasContainerInsights: false,
        cluster: clusterData,
      });
    }
  } catch (error: any) {
    console.error('Kubernetes API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
