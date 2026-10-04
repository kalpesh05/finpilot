import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getArbitrageScanSummary } from '@/lib/arbitrage/arbitrage-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const summary = getArbitrageScanSummary(tenant.id);

    return NextResponse.json({
      success: true,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/arbitrage:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
