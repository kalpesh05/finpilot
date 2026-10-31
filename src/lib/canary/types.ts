/**
 * FinPilot Autonomous Canary Watcher & Self-Healing Guard - Type Definitions
 * 
 * Defines schemas for the 60-minute post-deployment canary monitor,
 * real-time CloudWatch telemetry sampling, threshold evaluation,
 * and automated self-healing rollback executions.
 */

export type CanaryStatus = 
  | 'active_monitoring' 
  | 'healthy_certified' 
  | 'auto_rolled_back' 
  | 'manual_override';

export type MonitoredResourceType = 
  | 'ec2_instance' 
  | 'ebs_volume' 
  | 'rds_instance' 
  | 'alb_target_group' 
  | 'dynamodb_table';

export type ModernizationAction = 
  | 'blue_green_graviton_clone' 
  | 'gp3_live_modernize' 
  | 'gitops_pr_merge' 
  | 'rds_instance_downsize' 
  | 'dynamodb_ondemand_switch';

export interface CanaryBaselineMetrics {
  avgLatencyMs: number;
  p99LatencyMs: number;
  errorRate5xxPct: number;
  healthyHostCount: number;
  cpuUtilizationPct: number;
}

export interface CanaryTelemetrySample {
  timestamp: string;
  minuteOffset: number;
  latencyMs: number;
  p99LatencyMs: number;
  errorRate5xxPct: number;
  healthyHostCount: number;
  statusCheckPassed: boolean;
  isAnomaly: boolean;
}

export interface CanaryAnomaly {
  detectedAt: string;
  minuteOffset: number;
  metric: '5xx_error_rate' | 'p99_latency' | 'healthy_hosts' | 'instance_status_check';
  baselineValue: number;
  observedValue: number;
  thresholdExceeded: string;
  reason: string;
}

export interface CanaryRollbackExecution {
  triggeredAt: string;
  completedAt: string;
  rollbackDurationSec: number;
  revertedToResourceId: string;
  status: 'success' | 'failed';
  postMortemSummary: string;
  trafficReverted: boolean;
  legacyStarted: boolean;
}

export interface CanaryExecution {
  id: string;
  tenantId: string;
  resourceId: string;
  resourceName: string;
  resourceType: MonitoredResourceType;
  action: ModernizationAction;
  sourceSpec: string;
  targetSpec: string;
  region: string;
  startTime: string;
  expiryTime: string; // startTime + 60 minutes
  safetyHoldExpiry: string; // startTime + 72 hours
  status: CanaryStatus;
  progressPercent: number; // 0 - 100
  baselineMetrics: CanaryBaselineMetrics;
  telemetrySamples: CanaryTelemetrySample[];
  anomaly?: CanaryAnomaly;
  rollback?: CanaryRollbackExecution;
  remediationActionId?: string;
  rollbackToken?: string;
  isLiveAwsPolled?: boolean;
}

export interface CanarySummary {
  activeCanariesCount: number;
  certifiedHealthyCount: number;
  autoRolledBackCount: number;
  canaries: CanaryExecution[];
}
