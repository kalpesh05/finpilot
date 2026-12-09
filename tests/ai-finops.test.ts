import assert from 'node:assert/strict';
import {
  calculateAiFinOpsSummary,
  evaluateBedrockOptimizations,
  evaluateModelAlternatives,
  evaluateProvisionedThroughputOptimizations,
  evaluateSageMakerOptimizations,
  evaluateSpendGuardrails,
  getSampleAiFinOpsFleet,
} from '../src/lib/ai-finops/ai-finops-engine';
import {
  estimateBedrockTokenCostUsd,
  estimateSageMakerMonthlyCostUsd,
} from '../src/lib/ai-finops/pricing-catalog';
import { getServiceStrategyKey } from '../src/lib/aws/service-strategies';
import { buildAiGuardrailAlertEvent } from '../src/lib/ai-finops/ai-guardrail-alerts';

export async function runAiFinOpsTests() {
  console.log('🧪 Running AI FinOps Monitor & Evaluator tests...');

  // 1. Token & SageMaker cost estimators
  const opusCost = estimateBedrockTokenCostUsd(
    'anthropic.claude-3-opus-20240229-v1:0',
    1_000_000,
    1_000_000
  );
  assert.equal(opusCost, 90, 'Opus 1M in + 1M out should equal $90');

  const novaMicroCost = estimateBedrockTokenCostUsd(
    'amazon.nova-micro-v1:0',
    1_000_000,
    1_000_000
  );
  assert.ok(novaMicroCost < 0.2, 'Nova Micro 1M in + 1M out should be under $0.20');

  const g5Monthly = estimateSageMakerMonthlyCostUsd('ml.g5.12xlarge', 1);
  assert.ok(g5Monthly > 5000, 'ml.g5.12xlarge monthly cost should exceed $5000');

  // 2. Fleet evaluation & runaway guardrail detection
  const fleet = getSampleAiFinOpsFleet();
  const recs = [
    ...fleet.bedrockModels.flatMap((m) => evaluateBedrockOptimizations(m)),
    ...fleet.provisionedThroughputs.flatMap((pt) => evaluateProvisionedThroughputOptimizations(pt)),
    ...fleet.sageMakerEndpoints.flatMap((ep) => evaluateSageMakerOptimizations(ep)),
  ];
  assert.ok(recs.length >= 5, 'Should generate at least 5 AI optimization recommendations');

  const guardrails = evaluateSpendGuardrails(fleet.bedrockModels, fleet.sageMakerEndpoints, 1000);
  const breachAlerts = guardrails.filter((g) => g.status === 'breach_imminent');
  assert.ok(breachAlerts.length >= 2, 'Should flag runaway Bedrock model and idle SageMaker GPU');

  const summary = calculateAiFinOpsSummary(fleet, recs, guardrails);
  assert.ok(summary.potentialMonthlySavingsUsd > 0, 'Potential savings should be positive');
  assert.equal(summary.idleSageMakerEndpointsCount, 2, 'Should detect 2 idle/low-traffic endpoints');

  // 3. Model Cost-vs-Quality Evaluator
  const evalResult = evaluateModelAlternatives({
    prompt: 'Classify support ticket urgency',
    currentModelId: 'anthropic.claude-3-opus-20240229-v1:0',
    requestsPerDay: 10000,
    avgInputTokens: 500,
    avgOutputTokens: 100,
  });
  assert.ok(evalResult.candidates.length >= 6, 'Should evaluate at least 6 Bedrock models');
  const haiku = evalResult.candidates.find((c) => c.modelId.includes('haiku'));
  assert.ok(haiku && haiku.savingsPct > 90, 'Haiku should save >90% vs Opus');

  // 4. Service strategies mapping
  assert.equal(getServiceStrategyKey('Amazon Bedrock'), 'bedrock');
  assert.equal(getServiceStrategyKey('Amazon SageMaker'), 'sagemaker');

  // 5. Alert event formatting
  const alertEvent = buildAiGuardrailAlertEvent(breachAlerts[0]);
  assert.equal(alertEvent.eventType, 'budget_alarm');
  assert.equal(alertEvent.severity, 'critical');
  assert.equal(alertEvent.ctaUrl, '/ai-finops');

  console.log('   ✅ AI FinOps tests passed!');
}

if (require.main === module) {
  runAiFinOpsTests().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
