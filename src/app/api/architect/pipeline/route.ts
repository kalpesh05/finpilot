import { NextResponse } from 'next/server';
import { runFullArchitectPipeline } from '@/lib/architect/pipeline-orchestrator';
import { getFleetDatabaseErd } from '@/lib/architect/erd-engine';
import { getOptionalSession } from '@/lib/auth';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const prompt = body.prompt || 'Modern multi-tenant SaaS application with real-time notifications';
    const region = body.region || 'us-east-1';
    const scale = body.scale || 'growth';

    const session = await getOptionalSession();
    const tenantId = session?.tenantId;
    const awsAuth = tenantId ? await getTenantAwsAuth(tenantId).catch(() => null) : null;
    const accountId = awsAuth?.accountId || '123456789012';

    const result = runFullArchitectPipeline({
      prompt,
      region,
      accountId,
      desiredScale: scale,
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to execute architecture pipeline' },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const dbName = url.searchParams.get('dbName') || 'production_aurora_cluster';
    const fleetErd = getFleetDatabaseErd(dbName);

    return NextResponse.json({
      success: true,
      fleetErd,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch database ERD' },
      { status: 500 }
    );
  }
}
