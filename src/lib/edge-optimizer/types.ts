export type EdgeRoutingStrategy =
  | 'direct_internet'
  | 'cloudfront_standard'
  | 'cloudfront_origin_shield'
  | 'global_accelerator'
  | 'route53_latency_multi_region';

export interface GlobalRegionLatency {
  regionCode: string;
  regionName: string;
  directLatencyMs: number;
  cloudfrontLatencyMs: number;
  globalAcceleratorLatencyMs: number;
  trafficSharePercent: number;
}

export interface RoutingStrategyComparison {
  strategy: EdgeRoutingStrategy;
  name: string;
  description: string;
  monthlyCostUsd: number;
  egressCostPerGbUsd: number;
  averageGlobalLatencyMs: number;
  p95GlobalLatencyMs: number;
  cacheHitRatioPercent: number;
  originOffloadPercent: number;
  speedImprovementVsDirectPercent: number;
  monthlyCostDeltaVsDirectUsd: number; // Negative = savings
  recommended: boolean;
  pros: string[];
  cons: string[];
}

export interface OriginShieldMetrics {
  originEgressSavedGb: number;
  originEgressSavingsUsd: number;
  originShieldCostUsd: number;
  netOriginShieldRoiUsd: number;
  roiMultiplier: number;
}

export interface EdgeOptimizerSummary {
  monthlyTrafficVolumeGb: number;
  cacheableTrafficPercent: number;
  enableOriginShield: boolean;
  currentStrategy: EdgeRoutingStrategy;
  currentMonthlySpendUsd: number;
  optimizedStrategy: EdgeRoutingStrategy;
  optimizedMonthlySpendUsd: number;
  netMonthlySavingsUsd: number;
  savingsPercentage: number;
  p95LatencyReductionMs: number;
  speedupMultiplier: number;
  strategies: RoutingStrategyComparison[];
  regionalLatencies: GlobalRegionLatency[];
  originShieldMetrics: OriginShieldMetrics;
  terraformCloudFrontSnippet: string;
  terraformGlobalAcceleratorSnippet: string;
  terraformRoute53LbrSnippet: string;
  cliEdgeCommand: string;
}

export interface EdgeSimulationParams {
  trafficVolumeGb?: number;
  cacheablePercent?: number;
  enableOriginShield?: boolean;
}
