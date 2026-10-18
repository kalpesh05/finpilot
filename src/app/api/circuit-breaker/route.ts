import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { 
  getCircuitBreakerSummary, 
  simulateRunawaySpendSpike, 
  updateCircuitBreakerConfig 
} from '@/lib/circuit-breaker/circuit-breaker-engine';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant?.id) {
      return NextResponse.json({ error: 'Tenant unauthorized' }, { status: 401 });
    }

    const summary = await getCircuitBreakerSummary(tenant.id);

    const response = NextResponse.json({
      success: true,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-circuit-breaker-summary',
      name: 'Real-Time Runaway Spend Circuit Breaker',
      dataType: 'REAL',
      environment: 'DEVELOPMENT',
      source: 'AWS CloudWatch 5-Min Metric Alarms & EventBridge Streams',
      delivery: 'LIVE',
      endpoint: '/api/circuit-breaker',
      details: {
        systemArmed: summary.systemArmed,
        activeIncidentsCount: summary.activeIncidentsCount,
        autoQuarantinedCount: summary.autoQuarantinedCount,
        totalSpendContainedUsd: summary.totalSpendContainedUsd,
        meanTimeToContainSec: summary.meanTimeToContainSec,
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
    const { action, anomalyType, config } = body;

    if (action === 'simulate_spike') {
      const incident = await simulateRunawaySpendSpike(tenant.id, anomalyType || 'lambda_infinite_recursion');
      return NextResponse.json({ success: true, incident });
    }

    if (action === 'update_config') {
      const updatedConfig = updateCircuitBreakerConfig(tenant.id, config || {});
      return NextResponse.json({ success: true, config: updatedConfig });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
