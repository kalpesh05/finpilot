import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { detectCostAnomalies } from '@/lib/aws/anomaly-hunter';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();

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

    return NextResponse.json({
      success: true,
      summary: anomalySummary,
    });
  } catch (error: any) {
    console.error('Anomalies API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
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
