import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const logs = await db.alertDeliveryLog.findMany({
      where: { tenantId: tenant.id },
      orderBy: { dispatchedAt: 'desc' },
      take: 30,
    });

    const totalDelivered = logs.filter((l) => l.status === 'delivered' || l.status === 'mocked_success').length;
    const avgLatency = logs.length > 0 ? Math.round(logs.reduce((acc, curr) => acc + curr.latencyMs, 0) / logs.length) : 38;

    return NextResponse.json({
      success: true,
      stats: {
        totalDispatched: logs.length,
        deliveredSuccessRate: logs.length > 0 ? Number(((totalDelivered / logs.length) * 100).toFixed(1)) : 100,
        averageLatencyMs: avgLatency,
      },
      logs,
    });
  } catch (error: any) {
    console.error('Error in GET /api/alerts/history:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
