/**
 * FinPilot Real-Time Runaway Spend Circuit Breaker - Type Definitions
 * 
 * Defines schemas for automated emergency quarantine of runaway spend anomalies
 * (infinite Lambda loops, rogue GPU cryptominers, compromised IAM credentials)
 * within 5 minutes of occurrence to cap catastrophic billing disasters.
 */

export type RunawayAnomalyType = 
  | 'lambda_infinite_recursion' 
  | 'rogue_gpu_crypto_spike' 
  | 'compromised_iam_credential' 
  | 's3_egress_scraping_flood';

export type QuarantineActionType = 
  | 'cap_lambda_concurrency_zero' 
  | 'stop_rogue_instance' 
  | 'revoke_iam_sessions_deny_all' 
  | 'apply_s3_bucket_deny';

export type CircuitBreakerStatus = 
  | 'monitoring' 
  | 'quarantined' 
  | 'released' 
  | 'dismissed';

export interface RunawayIncident {
  id: string;
  tenantId: string;
  title: string;
  anomalyType: RunawayAnomalyType;
  resourceId: string;
  resourceName: string;
  region: string;
  detectedAt: string;
  spendRatePerHourUsd: number;
  baselineSpendPerHourUsd: number;
  surgeFactor: number; // e.g. 14.8x baseline
  status: CircuitBreakerStatus;
  quarantineAction: QuarantineActionType;
  quarantineExecutedAt?: string;
  quarantineReleasedAt?: string;
  containmentTimeSec: number; // e.g. 24s
  blastRadiusContainedDollars: number;
  rcaSummary: string;
  remediationPayload: {
    commandUsed: string;
    awsService: string;
    targetSpec: string;
  };
}

export interface CircuitBreakerConfig {
  autoQuarantineEnabled: boolean;
  hourlySurgeThresholdPct: number; // default 300% (+3.0x)
  maxUncontainedSpendCapUsd: number; // default $250.00
  notificationChannels: string[];
}

export interface CircuitBreakerSummary {
  systemArmed: boolean;
  activeIncidentsCount: number;
  autoQuarantinedCount: number;
  totalSpendContainedUsd: number;
  meanTimeToContainSec: number;
  config: CircuitBreakerConfig;
  incidents: RunawayIncident[];
}
