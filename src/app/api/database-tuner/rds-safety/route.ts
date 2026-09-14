import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { evaluateRdsSafety } from '@/lib/database-tuner/rds-safety-engine';
import {
  ingestRdsInstanceDetails,
  mapIngestedToEvaluationRequest,
  KNOWN_RDS_INSTANCES,
} from '@/lib/aws/rds-client';
import { RdsSafetyEvaluationRequest } from '@/lib/database-tuner/types';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);

    const identifier = url.searchParams.get('identifier') || 'prod-orders-aurora-cluster';
    const targetClass = url.searchParams.get('targetClass') || 'db.r5.xlarge';

    // Ingest RDS data
    const ingested = await ingestRdsInstanceDetails(identifier);
    const evalRequest = mapIngestedToEvaluationRequest(ingested, targetClass);

    // Run safety evaluation
    const evaluation = evaluateRdsSafety(evalRequest);

    const availableInstances = Object.keys(KNOWN_RDS_INSTANCES).map((key) => ({
      identifier: key,
      instanceClass: KNOWN_RDS_INSTANCES[key].instanceClass,
      engine: KNOWN_RDS_INSTANCES[key].engine,
    }));

    const response = NextResponse.json({
      success: true,
      tenantId: tenant.id,
      evaluation,
      availableInstances,
    });

    return withDataSourceMeta(response, {
      id: 'api-rds-safety',
      name: 'RDS Rightsizing & Reboot Safety Engine',
      dataType: 'GENERATED',
      environment: 'LOCAL',
      source: 'src/lib/database-tuner/rds-safety-engine.ts',
      delivery: 'IN_MEMORY',
      endpoint: '/api/database-tuner/rds-safety',
      details: {
        model: 'Deterministic connection and buffer-pool safety evaluator',
      },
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
    const body = (await req.json()) as RdsSafetyEvaluationRequest;

    if (!body.currentInstanceClass || !body.targetInstanceClass || !body.engine) {
      return NextResponse.json(
        {
          success: false,
          error: 'currentInstanceClass, targetInstanceClass, and engine are required fields.',
        },
        { status: 400 }
      );
    }

    // Run safety evaluation with user-supplied custom parameters
    const evaluation = evaluateRdsSafety(body);

    const response = NextResponse.json({
      success: true,
      tenantId: tenant.id,
      evaluation,
    });

    return withDataSourceMeta(response, {
      id: 'api-rds-safety-eval',
      name: 'Custom RDS Safety Interactive Evaluator',
      dataType: 'GENERATED',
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
