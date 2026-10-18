import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { 
  getSleepWakeSummary, 
  toggleAllSchedules, 
  toggleResourceSchedule, 
  generateEventBridgeTerraform 
} from '@/lib/sleep-wake/scheduler-engine';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const summary = await getSleepWakeSummary(tenant.id);
    const terraformConfig = generateEventBridgeTerraform(summary.resources);

    const response = NextResponse.json({
      success: true,
      summary,
      terraformConfig,
    });

    return withDataSourceMeta(response, {
      id: 'api-sleep-wake-summary',
      name: 'Dev/Staging Off-Hours Sleep/Wake Scheduler',
      dataType: 'REAL',
      environment: 'DEVELOPMENT',
      source: 'AWS EventBridge Scheduler & EC2/RDS/ECS State API',
      delivery: 'LIVE',
      endpoint: '/api/sleep-wake',
      details: {
        totalNonProdResources: summary.totalNonProdResources,
        activeScheduledCount: summary.activeScheduledCount,
        totalProjectedMonthlySavingsUsd: summary.totalProjectedMonthlySavingsUsd,
        weeklyHoursSaved: summary.weeklyHoursSaved,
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
    const { action, resourceId, enabled } = body;

    if (action === 'toggle_all') {
      const updated = toggleAllSchedules(Boolean(enabled));
      return NextResponse.json({ success: true, updated });
    }

    if (action === 'toggle_single') {
      if (!resourceId) {
        return NextResponse.json({ error: 'Missing resourceId' }, { status: 400 });
      }
      const updated = toggleResourceSchedule(resourceId, Boolean(enabled));
      return NextResponse.json({ success: true, updated });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
