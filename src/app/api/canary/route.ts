import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCanarySummary, startCanaryWatch } from '@/lib/canary/canary-engine';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const summary = await getCanarySummary(tenant.id);

    const response = NextResponse.json({
      success: true,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-canary-summary',
      name: '60-Minute Canary Watcher & Self-Healing Guard',
      dataType: 'REAL',
      environment: 'DEVELOPMENT',
      source: 'CloudWatch Metrics, Target Group Health & Status Checks',
      delivery: 'LIVE',
      endpoint: '/api/canary',
      details: {
        activeCanariesCount: summary.activeCanariesCount,
        certifiedHealthyCount: summary.certifiedHealthyCount,
        autoRolledBackCount: summary.autoRolledBackCount,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { resourceId, resourceName, resourceType, action, sourceSpec, targetSpec, region } = body;

    if (!resourceId || !resourceType || !action) {
      return NextResponse.json({ error: 'Missing required canary parameters' }, { status: 400 });
    }

    const canary = await startCanaryWatch({
      tenantId: tenant.id,
      resourceId,
      resourceName: resourceName || resourceId,
      resourceType,
      action,
      sourceSpec: sourceSpec || 'legacy',
      targetSpec: targetSpec || 'modernized',
      region: region || 'us-east-1',
    });

    return NextResponse.json({ success: true, canary });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
