import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { executeEmergencyQuarantine, releaseQuarantine } from '@/lib/circuit-breaker/circuit-breaker-engine';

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
    const { action } = body;

    if (action === 'quarantine') {
      const incident = await executeEmergencyQuarantine(tenant.id, id);
      return NextResponse.json({ success: true, incident });
    }

    if (action === 'release') {
      const incident = await releaseQuarantine(tenant.id, id);
      return NextResponse.json({ success: true, incident });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
