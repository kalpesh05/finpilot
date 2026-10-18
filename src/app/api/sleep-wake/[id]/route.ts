import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { simulateSleepWakeAction, toggleResourceSchedule } from '@/lib/sleep-wake/scheduler-engine';

export const dynamic = 'force-dynamic';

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
    const { action, sleepWakeAction, enabled } = body;

    if (action === 'simulate') {
      const resource = simulateSleepWakeAction(id, sleepWakeAction || 'stop');
      return NextResponse.json({ success: true, resource });
    }

    if (action === 'toggle') {
      const resource = toggleResourceSchedule(id, Boolean(enabled));
      return NextResponse.json({ success: true, resource });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
