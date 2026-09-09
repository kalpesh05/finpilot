import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getUnitEconomicsSummary } from '@/lib/unit-economics/cogs-engine';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);
    const health = url.searchParams.get('health') || 'all';

    const summary = getUnitEconomicsSummary(tenant.id, health);

    const response = NextResponse.json({
      success: true,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-unit-economics',
      name: 'FinOps Unit Economics & SaaS COGS',
      dataType: 'HARDCODED',
      environment: 'LOCAL',
      source: 'src/lib/unit-economics/cogs-engine.ts',
      delivery: 'STATIC_BUNDLE',
      endpoint: '/api/unit-economics',
      details: {
        reason: 'Static SaaS Tenant Profiles & MRR Baseline ($28.5k MRR, hardcoded customers)',
        activeTenants: 1250,
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/unit-economics:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
