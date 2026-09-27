import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { analyzeKubernetesCluster } from '@/lib/aws/kubernetes-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    // Get active account
    const activeConnection = await db.awsConnection.findFirst({
      where: { tenantId: session.tenantId, isDefault: true },
    }) || await db.awsConnection.findFirst({
      where: { tenantId: session.tenantId },
    });

    let totalEc2Spend = 1450;

    if (activeConnection) {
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
    }

    const clusterData = analyzeKubernetesCluster(totalEc2Spend);

    return NextResponse.json({
      success: true,
      cluster: clusterData,
    });
  } catch (error: any) {
    console.error('Kubernetes API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
