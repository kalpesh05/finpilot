import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { runEdgeSimulation } from '@/lib/edge-optimizer/edge-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const trafficVolumeGb = url.searchParams.has('trafficGb')
      ? parseFloat(url.searchParams.get('trafficGb')!)
      : undefined;
    const cacheablePercent = url.searchParams.has('cachePercent')
      ? parseFloat(url.searchParams.get('cachePercent')!)
      : undefined;
    const enableOriginShield = url.searchParams.has('enableOriginShield')
      ? url.searchParams.get('enableOriginShield') === 'true'
      : undefined;

    const summary = runEdgeSimulation({
      trafficVolumeGb,
      cacheablePercent,
      enableOriginShield,
    });

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/edge-optimizer:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
