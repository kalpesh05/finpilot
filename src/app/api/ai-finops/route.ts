import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { withDataSourceMeta } from '@/lib/data-source/server-helper';
import {
  calculateAiFinOpsSummary,
  evaluateBedrockOptimizations,
  evaluateModelAlternatives,
  evaluateProvisionedThroughputOptimizations,
  evaluateSageMakerOptimizations,
  evaluateSpendGuardrails,
  getSampleAiFinOpsFleet,
} from '@/lib/ai-finops/ai-finops-engine';
import {
  fetchLiveAiFinOpsFleet,
  runLiveBedrockEvaluation,
} from '@/lib/ai-finops/live-ai-discovery';
import { dispatchAiGuardrailAlerts } from '@/lib/ai-finops/ai-guardrail-alerts';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const dailyBudgetCapUsd = Math.max(
      100,
      Number(searchParams.get('dailyBudgetCapUsd') || 1500)
    );

    const tenant = await getOrCreateDefaultTenant();
    const awsAuth = await getTenantAwsAuth(tenant.id);

    let fleet = getSampleAiFinOpsFleet();
    let isLiveAws = false;

    if (awsAuth && !awsAuth.isDemoMode) {
      try {
        fleet = await fetchLiveAiFinOpsFleet(awsAuth.creds, awsAuth.region);
        isLiveAws = true;
      } catch (err: any) {
        console.error('Failed to fetch live AI FinOps telemetry:', err?.message || err);
        fleet = {
          bedrockModels: [],
          provisionedThroughputs: [],
          sageMakerEndpoints: [],
          managedAiServices: [],
          warnings: [
            `Failed to load live AWS AI telemetry: ${err?.message || 'Unknown error'}`,
          ],
        };
      }
    }

    const recommendations = [
      ...fleet.bedrockModels.flatMap((m) => evaluateBedrockOptimizations(m)),
      ...fleet.provisionedThroughputs.flatMap((pt) =>
        evaluateProvisionedThroughputOptimizations(pt)
      ),
      ...fleet.sageMakerEndpoints.flatMap((ep) => evaluateSageMakerOptimizations(ep)),
    ].sort((a, b) => b.projectedMonthlySavingsUsd - a.projectedMonthlySavingsUsd);

    const guardrails = evaluateSpendGuardrails(
      fleet.bedrockModels,
      fleet.sageMakerEndpoints,
      dailyBudgetCapUsd
    );

    const summary = calculateAiFinOpsSummary(fleet, recommendations, guardrails);

    const response = NextResponse.json({
      success: true,
      isLiveAws,
      awsAccountId: awsAuth?.accountId || null,
      accountName: awsAuth?.accountName || null,
      dailyBudgetCapUsd,
      warnings: fleet.warnings || [],
      summary,
      fleet,
      recommendations,
      guardrails,
    });

    return withDataSourceMeta(response, {
      id: 'api-ai-finops',
      name: 'AWS AI FinOps Monitor & Evaluator',
      dataType: isLiveAws ? 'REAL' : 'MOCK',
      environment: isLiveAws ? 'PRODUCTION' : 'LOCAL',
      source: isLiveAws
        ? 'AWS Bedrock + SageMaker + CloudWatch (AWS/Bedrock, AWS/SageMaker) + Cost Explorer'
        : 'FinPilot AI Telemetry & Token Burn-Rate Simulator',
      delivery: 'LIVE',
      endpoint: '/api/ai-finops',
      details: {
        bedrockModels: fleet.bedrockModels.length,
        sageMakerEndpoints: fleet.sageMakerEndpoints.length,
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
    const { action } = body;

    if (action === 'evaluate_models') {
      const prompt = String(
        body.prompt || 'Summarize this customer support ticket and extract sentiment + action items.'
      );
      const currentModelId = String(
        body.currentModelId || 'anthropic.claude-3-opus-20240229-v1:0'
      );
      const requestsPerDay = Math.max(1, Number(body.requestsPerDay || 25000));
      const avgInputTokens = Math.max(10, Number(body.avgInputTokens || 850));
      const avgOutputTokens = Math.max(10, Number(body.avgOutputTokens || 180));
      const runLive = Boolean(body.runLive);
      const candidateModelIds: string[] = Array.isArray(body.candidateModelIds)
        ? body.candidateModelIds
        : [
            'anthropic.claude-3-5-sonnet-20241022-v2:0',
            'anthropic.claude-3-5-haiku-20241022-v1:0',
            'amazon.nova-lite-v1:0',
          ];

      if (runLive) {
        const tenant = await getOrCreateDefaultTenant();
        const awsAuth = await getTenantAwsAuth(tenant.id);
        if (awsAuth && !awsAuth.isDemoMode) {
          const liveEval = await runLiveBedrockEvaluation({
            creds: awsAuth.creds,
            region: awsAuth.region,
            prompt,
            currentModelId,
            candidateModelIds,
            requestsPerDay,
            avgInputTokens,
            avgOutputTokens,
          });
          return NextResponse.json({ success: true, evaluation: liveEval });
        }
      }

      const evaluation = evaluateModelAlternatives({
        prompt,
        currentModelId,
        requestsPerDay,
        avgInputTokens,
        avgOutputTokens,
      });

      return NextResponse.json({ success: true, evaluation });
    }

    if (action === 'dispatch_guardrail_alerts') {
      const tenant = await getOrCreateDefaultTenant();
      const dailyBudgetCapUsd = Math.max(100, Number(body.dailyBudgetCapUsd || 1500));
      const awsAuth = await getTenantAwsAuth(tenant.id);
      const fleet =
        awsAuth && !awsAuth.isDemoMode
          ? await fetchLiveAiFinOpsFleet(awsAuth.creds, awsAuth.region)
          : getSampleAiFinOpsFleet();
      const guardrails = evaluateSpendGuardrails(
        fleet.bedrockModels,
        fleet.sageMakerEndpoints,
        dailyBudgetCapUsd
      );
      const dispatchSummary = await dispatchAiGuardrailAlerts(tenant.id, guardrails);
      return NextResponse.json({ success: true, ...dispatchSummary });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
