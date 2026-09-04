import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { runStorageLensSimulation } from '@/lib/storage-lens/lens-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const transitionIaDays = url.searchParams.has('iaDays')
      ? parseInt(url.searchParams.get('iaDays')!)
      : undefined;
    const transitionGlacierDays = url.searchParams.has('glacierDays')
      ? parseInt(url.searchParams.get('glacierDays')!)
      : undefined;
    const transitionDeepArchiveDays = url.searchParams.has('deepArchiveDays')
      ? parseInt(url.searchParams.get('deepArchiveDays')!)
      : undefined;
    const abortIncompleteMpuDays = url.searchParams.has('abortMpuDays')
      ? parseInt(url.searchParams.get('abortMpuDays')!)
      : undefined;

    const summary = runStorageLensSimulation({
      transitionIaDays,
      transitionGlacierDays,
      transitionDeepArchiveDays,
      abortIncompleteMpuDays,
    });

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/storage-lens:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
