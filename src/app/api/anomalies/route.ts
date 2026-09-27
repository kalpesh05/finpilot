import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { detectCostAnomalies } from '@/lib/aws/anomaly-hunter';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    // Query cost snapshots to compute actual service costs
    const snapshots = await db.costDailySnapshot.findMany({
      where: { tenantId: session.tenantId },
      select: {
        serviceName: true,
        usageDate: true,
        amountUsd: true,
      },
      orderBy: { usageDate: 'asc' },
    });

    const anomalySummary = detectCostAnomalies(snapshots);

    const response = NextResponse.json({
      success: true,
      summary: anomalySummary,
    });

    return withDataSourceMeta(response, {
      id: 'api-anomalies',
      name: 'Cost Anomaly Hunter',
      dataType: 'MIXED',
      environment: 'DEVELOPMENT',
      source: 'SQLite (CostDailySnapshot) + Anomaly Hunter Algorithmic Model',
      delivery: 'DB_SNAPSHOT',
      endpoint: '/api/anomalies',
      details: {
        recordsAnalyzed: snapshots.length,
        algorithm: 'Standard deviation z-score spike detector',
      },
    });
  } catch (error: any) {
    console.error('Anomalies API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }
    const { incidentId, status } = await req.json();

    if (!incidentId || !status) {
      return NextResponse.json({ error: 'incidentId and status are required' }, { status: 400 });
    }

    // Log the remediation/investigation action in platform audit logs
    await db.platformAuditLog.create({
      data: {
        tenantId: session.tenantId,
        action: `ANOMALY_STATUS_UPDATE_${status.toUpperCase()}`,
        status: 'success',
        initiatedBy: session.email || 'User',
        apiEndpoint: '/api/anomalies',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Incident ${incidentId} status updated to ${status}`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
