import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getClusterHeadroomSummary } from '@/lib/k8s-headroom/headroom-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);
    const cluster = url.searchParams.get('cluster') || 'prod-eks-core-cluster';

    const summary = getClusterHeadroomSummary(cluster);

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/k8s-headroom:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
