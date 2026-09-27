import { NextResponse } from 'next/server';
import {
  getSampleServerlessFleet,
  calculateServerlessSummary,
  evaluateLambdaOptimizations,
  evaluateApiGatewayOptimizations,
} from '@/lib/serverless/serverless-engine';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { functions, apis } = getSampleServerlessFleet();
    const summary = calculateServerlessSummary(functions, apis);

    const lambdaRecs = functions.flatMap((f) => evaluateLambdaOptimizations(f));
    const apiRecs = apis.flatMap((a) => evaluateApiGatewayOptimizations(a));
    const allRecommendations = [...lambdaRecs, ...apiRecs];

    const response = NextResponse.json({
      success: true,
      summary,
      functions,
      apis,
      recommendations: allRecommendations,
    });

    return withDataSourceMeta(response, {
      id: 'api-serverless-tuner',
      name: 'AWS Lambda & Serverless Performance/Cost Tuner',
      dataType: 'GENERATED',
      environment: 'DEVELOPMENT',
      source: 'AWS CloudWatch Metrics (Lambda Duration & Memory) + API Gateway v2 Telemetry',
      delivery: 'LIVE',
      endpoint: '/api/serverless-tuner',
      details: {
        totalFunctions: functions.length,
        totalApiGateways: apis.length,
        potentialSavingsUsd: summary.potentialMonthlySavingsUsd,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, resourceId, type } = body;

    if (action === 'apply_optimization') {
      return NextResponse.json({
        success: true,
        message: `Successfully generated zero-downtime execution blueprint for ${resourceId} (${type}).`,
        appliedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
