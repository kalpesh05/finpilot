export type AiServiceCategory = 'bedrock' | 'sagemaker' | 'managed-ai';
export type BurnRateStatus = 'normal' | 'elevated' | 'runaway';
export type AiEnvironment = 'production' | 'staging' | 'sandbox';

export interface BedrockModelUsage {
  modelId: string;
  modelName: string;
  provider: string;
  region: string;
  environment: AiEnvironment;
  invocations24h: number;
  inputTokens24h: number;
  outputTokens24h: number;
  avgLatencyMs: number;
  errorRatePct: number;
  throttleCount24h: number;
  hourlyBurnRateUsd: number;
  baselineHourlyBurnUsd: number;
  estimatedDailySpendUsd: number;
  projectedMonthlySpendUsd: number;
  burnRateStatus: BurnRateStatus;
  promptCachingEnabled: boolean;
  batchEligiblePct: number;
  guardrailAttached: boolean;
  telemetryKnown?: {
    promptCaching?: boolean;
    batchEligibility?: boolean;
  };
}

export interface BedrockProvisionedThroughputItem {
  provisionedModelArn: string;
  provisionedModelName: string;
  modelId: string;
  region: string;
  modelUnits: number;
  commitmentDuration: string;
  status: string;
  utilizationPct: number;
  isEstimatedUtilization?: boolean;
  monthlyCostUsd: number;
}

export interface SageMakerEndpointItem {
  endpointName: string;
  endpointArn: string;
  region: string;
  environment: AiEnvironment;
  instanceType: string;
  instanceCount: number;
  status: string;
  invocations24h: number;
  avgLatencyMs: number;
  gpuUtilizationPct: number;
  cpuUtilizationPct: number;
  idleHours24h: number;
  monthlyCostUsd: number;
  hourlyCostUsd: number;
}

export interface ManagedAiServiceUsage {
  serviceKey: string;
  serviceName: string;
  region: string;
  dailySpendUsd: number;
  monthlySpendUsd: number;
  trendPct: number;
  usageSummary: string;
}

export interface AiFinOpsRecommendation {
  id: string;
  service: AiServiceCategory;
  resourceId: string;
  resourceName: string;
  title: string;
  category:
    | 'model-rightsizing'
    | 'idle-gpu'
    | 'prompt-caching'
    | 'batch-inference'
    | 'provisioned-throughput'
    | 'runaway-guardrail';
  severity: 'critical' | 'high' | 'medium';
  currentMonthlyCostUsd: number;
  projectedMonthlySavingsUsd: number;
  description: string;
  risk: 'Zero Downtime' | 'Low Risk' | 'Requires Eval';
  cliCommand?: string;
  terraformCode?: string;
}

export interface AiSpendGuardrailAlert {
  id: string;
  resourceId: string;
  resourceName: string;
  service: AiServiceCategory;
  currentHourlyBurnUsd: number;
  baselineHourlyBurnUsd: number;
  surgeFactor: number;
  dailyBudgetCapUsd: number;
  projectedDailySpendUsd: number;
  hoursUntilBudgetBreach: number | null;
  status: 'breach_imminent' | 'warning' | 'healthy';
  recommendedAction: string;
}

export interface ModelEvalCandidate {
  modelId: string;
  modelName: string;
  provider: string;
  tier: 'frontier' | 'balanced' | 'fast-economy';
  inputPricePer1M: number;
  outputPricePer1M: number;
  estimatedMonthlyCostUsd: number;
  monthlySavingsVsCurrentUsd: number;
  savingsPct: number;
  estimatedLatencyMs: number;
  recommendedUseCases: string[];
  liveOutput?: string;
  liveLatencyMs?: number;
  liveInputTokens?: number;
  liveOutputTokens?: number;
}

export interface ModelEvalComparison {
  currentModelId: string;
  requestsPerDay: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  promptPreview: string;
  mode: 'simulated' | 'live-bedrock';
  candidates: ModelEvalCandidate[];
}

export interface AiFinOpsSummary {
  totalMonthlyAiSpendUsd: number;
  projectedMonthlyAiSpendUsd: number;
  potentialMonthlySavingsUsd: number;
  totalHourlyBurnRateUsd: number;
  totalBedrockTokens24h: number;
  bedrockModelsCount: number;
  sageMakerEndpointsCount: number;
  idleSageMakerEndpointsCount: number;
  runawayRiskCount: number;
  activeGuardrailAlertsCount: number;
}
