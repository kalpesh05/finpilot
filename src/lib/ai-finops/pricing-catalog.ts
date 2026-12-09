export interface BedrockModelPricing {
  modelId: string;
  modelName: string;
  provider: string;
  tier: 'frontier' | 'balanced' | 'fast-economy';
  inputPer1MUsd: number;
  outputPer1MUsd: number;
  avgLatencyMs: number;
  recommendedUseCases: string[];
}

export const BEDROCK_MODEL_PRICING: Record<string, BedrockModelPricing> = {
  'anthropic.claude-3-opus-20240229-v1:0': {
    modelId: 'anthropic.claude-3-opus-20240229-v1:0',
    modelName: 'Claude 3 Opus',
    provider: 'Anthropic',
    tier: 'frontier',
    inputPer1MUsd: 15.0,
    outputPer1MUsd: 75.0,
    avgLatencyMs: 2400,
    recommendedUseCases: ['Complex multi-step reasoning', 'Deep research synthesis', 'Architecture review'],
  },
  'anthropic.claude-3-5-sonnet-20241022-v2:0': {
    modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
    modelName: 'Claude 3.5 Sonnet v2',
    provider: 'Anthropic',
    tier: 'balanced',
    inputPer1MUsd: 3.0,
    outputPer1MUsd: 15.0,
    avgLatencyMs: 1150,
    recommendedUseCases: ['Code generation', 'RAG synthesis', 'Agentic tool calling'],
  },
  'anthropic.claude-3-5-haiku-20241022-v1:0': {
    modelId: 'anthropic.claude-3-5-haiku-20241022-v1:0',
    modelName: 'Claude 3.5 Haiku',
    provider: 'Anthropic',
    tier: 'fast-economy',
    inputPer1MUsd: 0.8,
    outputPer1MUsd: 4.0,
    avgLatencyMs: 480,
    recommendedUseCases: ['Classification & routing', 'Fast chat support', 'Structured extraction'],
  },
  'amazon.nova-pro-v1:0': {
    modelId: 'amazon.nova-pro-v1:0',
    modelName: 'Amazon Nova Pro',
    provider: 'Amazon',
    tier: 'balanced',
    inputPer1MUsd: 0.8,
    outputPer1MUsd: 3.2,
    avgLatencyMs: 720,
    recommendedUseCases: ['Multimodal RAG', 'Document analysis', 'General enterprise tasks'],
  },
  'amazon.nova-lite-v1:0': {
    modelId: 'amazon.nova-lite-v1:0',
    modelName: 'Amazon Nova Lite',
    provider: 'Amazon',
    tier: 'fast-economy',
    inputPer1MUsd: 0.06,
    outputPer1MUsd: 0.24,
    avgLatencyMs: 360,
    recommendedUseCases: ['High-volume summarization', 'Tagging & triage', 'Low-cost chat'],
  },
  'amazon.nova-micro-v1:0': {
    modelId: 'amazon.nova-micro-v1:0',
    modelName: 'Amazon Nova Micro',
    provider: 'Amazon',
    tier: 'fast-economy',
    inputPer1MUsd: 0.035,
    outputPer1MUsd: 0.14,
    avgLatencyMs: 220,
    recommendedUseCases: ['Text classification', 'Intent detection', 'Ultra-low-latency routing'],
  },
  'meta.llama3-1-70b-instruct-v1:0': {
    modelId: 'meta.llama3-1-70b-instruct-v1:0',
    modelName: 'Llama 3.1 70B Instruct',
    provider: 'Meta',
    tier: 'balanced',
    inputPer1MUsd: 0.72,
    outputPer1MUsd: 0.72,
    avgLatencyMs: 680,
    recommendedUseCases: ['Open-weights reasoning', 'Batch summarization', 'Synthetic data'],
  },
  'meta.llama3-1-8b-instruct-v1:0': {
    modelId: 'meta.llama3-1-8b-instruct-v1:0',
    modelName: 'Llama 3.1 8B Instruct',
    provider: 'Meta',
    tier: 'fast-economy',
    inputPer1MUsd: 0.22,
    outputPer1MUsd: 0.22,
    avgLatencyMs: 290,
    recommendedUseCases: ['Simple Q&A', 'Entity extraction', 'High-throughput batch'],
  },
};

export const SAGEMAKER_INSTANCE_HOURLY_USD: Record<string, number> = {
  'ml.m5.xlarge': 0.23,
  'ml.m5.2xlarge': 0.46,
  'ml.c6i.xlarge': 0.204,
  'ml.g4dn.xlarge': 0.736,
  'ml.g5.xlarge': 1.408,
  'ml.g5.2xlarge': 1.515,
  'ml.g5.12xlarge': 7.09,
  'ml.p4d.24xlarge': 37.688,
  'ml.inf2.xlarge': 0.99,
};

export function getBedrockModelPricing(modelId: string): BedrockModelPricing {
  if (BEDROCK_MODEL_PRICING[modelId]) {
    return BEDROCK_MODEL_PRICING[modelId];
  }

  const lower = modelId.toLowerCase();
  if (lower.includes('opus')) return BEDROCK_MODEL_PRICING['anthropic.claude-3-opus-20240229-v1:0'];
  if (lower.includes('sonnet')) return BEDROCK_MODEL_PRICING['anthropic.claude-3-5-sonnet-20241022-v2:0'];
  if (lower.includes('haiku')) return BEDROCK_MODEL_PRICING['anthropic.claude-3-5-haiku-20241022-v1:0'];
  if (lower.includes('nova-pro')) return BEDROCK_MODEL_PRICING['amazon.nova-pro-v1:0'];
  if (lower.includes('nova-lite')) return BEDROCK_MODEL_PRICING['amazon.nova-lite-v1:0'];
  if (lower.includes('nova-micro')) return BEDROCK_MODEL_PRICING['amazon.nova-micro-v1:0'];
  if (lower.includes('llama') && lower.includes('8b')) return BEDROCK_MODEL_PRICING['meta.llama3-1-8b-instruct-v1:0'];
  if (lower.includes('llama')) return BEDROCK_MODEL_PRICING['meta.llama3-1-70b-instruct-v1:0'];

  return {
    modelId,
    modelName: modelId,
    provider: 'AWS Bedrock',
    tier: 'balanced',
    inputPer1MUsd: 1.5,
    outputPer1MUsd: 5.0,
    avgLatencyMs: 800,
    recommendedUseCases: ['General inference'],
  };
}

export function estimateBedrockTokenCostUsd(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = getBedrockModelPricing(modelId);
  const inputCost = (Math.max(0, inputTokens) / 1_000_000) * pricing.inputPer1MUsd;
  const outputCost = (Math.max(0, outputTokens) / 1_000_000) * pricing.outputPer1MUsd;
  return Math.round((inputCost + outputCost) * 10000) / 10000;
}

export function estimateSageMakerHourlyCostUsd(instanceType: string, instanceCount: number): number {
  const rate = SAGEMAKER_INSTANCE_HOURLY_USD[instanceType] ?? 1.25;
  return Math.round(rate * Math.max(1, instanceCount) * 1000) / 1000;
}

export function estimateSageMakerMonthlyCostUsd(instanceType: string, instanceCount: number): number {
  return Math.round(estimateSageMakerHourlyCostUsd(instanceType, instanceCount) * 730 * 100) / 100;
}
