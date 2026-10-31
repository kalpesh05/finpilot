import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { 
  getCanarySummary, 
  simulateCanaryAnomaly, 
  pollCanaryCloudWatchTelemetry,
  triggerManualRollback 
} from '@/lib/canary/canary-engine';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const summary = await getCanarySummary(tenant.id);
    const canary = summary.canaries.find((c) => c.id === id);

    if (!canary) {
      return NextResponse.json({ error: `Canary ${id} not found` }, { status: 404 });
    }

    return NextResponse.json({ success: true, canary });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { action, anomalyType, reason } = body;

    if (action === 'simulate_anomaly') {
      const canary = await simulateCanaryAnomaly(id, anomalyType || '5xx_spike');
      return NextResponse.json({ success: true, canary });
    }

    if (action === 'poll_cloudwatch') {
      const result = await pollCanaryCloudWatchTelemetry(id, tenant.id);
      return NextResponse.json({ success: true, canary: result.canary, triggeredRollback: result.triggeredRollback });
    }

    if (action === 'manual_rollback') {
      const canary = await triggerManualRollback(id, reason);
      return NextResponse.json({ success: true, canary, message: 'Emergency manual rollback executed successfully' });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
