import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getUnitEconomicsSummary } from '@/lib/unit-economics/cogs-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);
    const health = url.searchParams.get('health') || 'all';

    const summary = getUnitEconomicsSummary(tenant.id, health);

    return NextResponse.json({
      success: true,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/unit-economics:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
