import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { evaluateRdsSafety } from '@/lib/database-tuner/rds-safety-engine';
import {
  ingestRdsInstanceDetails,
  mapIngestedToEvaluationRequest,
  fetchLiveRdsInstances,
} from '@/lib/aws/rds-client';
import { RdsSafetyEvaluationRequest } from '@/lib/database-tuner/types';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const identifier = url.searchParams.get('identifier');
    const targetClass = url.searchParams.get('targetClass') || 'db.r5.xlarge';

    const awsAuth = await getTenantAwsAuth(tenant.id);
    let evaluation = null;
    let availableInstances: Array<{ identifier: string; instanceClass: string; engine: string }> = [];

    if (awsAuth) {
      const liveInstances = await fetchLiveRdsInstances(awsAuth.creds, awsAuth.region);
      availableInstances = liveInstances.map((inst) => ({
        identifier: inst.dbInstanceIdentifier,
        instanceClass: inst.instanceClass,
        engine: inst.engine,
      }));

      const targetId = identifier || (availableInstances.length > 0 ? availableInstances[0].identifier : null);

      if (targetId) {
        const ingested = await ingestRdsInstanceDetails(targetId, awsAuth.creds, awsAuth.region);
        if (ingested) {
          const evalRequest = mapIngestedToEvaluationRequest(ingested, targetClass);
          evaluation = evaluateRdsSafety(evalRequest);
        }
      }
    }

    const response = NextResponse.json({
      success: true,
      tenantId: tenant.id,
      evaluation,
      availableInstances,
    });

    return withDataSourceMeta(response, {
      id: 'api-rds-safety',
      name: 'RDS Rightsizing & Reboot Safety Engine',
      dataType: awsAuth ? 'REAL' : 'REAL',
      environment: awsAuth ? 'DEVELOPMENT' : 'LOCAL',
      source: awsAuth ? 'AWS RDS Client Telemetry' : 'Live Connected Account (Empty/Zero)',
      delivery: awsAuth ? 'LIVE' : 'DB_SNAPSHOT',
      endpoint: '/api/database-tuner/rds-safety',
    });
  } catch (error: any) {
    console.error('Error in GET /api/database-tuner/rds-safety:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as RdsSafetyEvaluationRequest;

    if (!body.currentInstanceClass || !body.targetInstanceClass || !body.engine) {
      return NextResponse.json(
        {
          success: false,
          error: 'currentInstanceClass, targetInstanceClass, and engine are required',
        },
        { status: 400 }
      );
    }

    const evaluation = evaluateRdsSafety(body);

    const response = NextResponse.json({
      success: true,
      tenantId: tenant.id,
      evaluation,
    });

    return withDataSourceMeta(response, {
      id: 'api-rds-safety-eval',
      name: 'Custom Parameter Group & Reboot Safety Evaluator',
      dataType: 'REAL',
      environment: 'LOCAL',
      source: 'src/lib/database-tuner/rds-safety-engine.ts',
      delivery: 'IN_MEMORY',
      endpoint: '/api/database-tuner/rds-safety',
    });
  } catch (error: any) {
    console.error('Error in POST /api/database-tuner/rds-safety:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
