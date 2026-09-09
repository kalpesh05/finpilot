import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { runDatabaseTunerSimulation } from '@/lib/database-tuner/tuner-engine';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const convertIoToGp3 = url.searchParams.has('convertIoToGp3')
      ? url.searchParams.get('convertIoToGp3') === 'true'
      : undefined;
    const disableDevMultiAz = url.searchParams.has('disableDevMultiAz')
      ? url.searchParams.get('disableDevMultiAz') === 'true'
      : undefined;
    const gravitonAdoptionPct = url.searchParams.has('gravitonPct')
      ? parseInt(url.searchParams.get('gravitonPct')!)
      : undefined;
    const optimizeDynamoMode = url.searchParams.has('optimizeDynamoMode')
      ? url.searchParams.get('optimizeDynamoMode') === 'true'
      : undefined;
    const pruneUnusedGsi = url.searchParams.has('pruneUnusedGsi')
      ? url.searchParams.get('pruneUnusedGsi') === 'true'
      : undefined;

    const summary = runDatabaseTunerSimulation({
      convertIoToGp3,
      disableDevMultiAz,
      gravitonAdoptionPct,
      optimizeDynamoMode,
      pruneUnusedGsi,
    });

    const response = NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });

    return withDataSourceMeta(response, {
      id: 'api-database-tuner',
      name: 'RDS & DynamoDB Modernization Tuner',
      dataType: 'GENERATED',
      environment: 'LOCAL',
      source: 'src/lib/database-tuner/tuner-engine.ts',
      delivery: 'IN_MEMORY',
      endpoint: '/api/database-tuner',
      details: {
        model: 'Algorithmic what-if simulation model for Graviton & GP3 conversion',
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/database-tuner:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
