import { PermissionTier } from '@/lib/aws/iam-wizard';

export type AutopilotBucket = 'safe_wins' | 'modernization' | 'data_tiering';
export type RiskTier = 'TIER_0' | 'TIER_1' | 'TIER_2';
export type ActionExecutionStatus =
  | 'pending'
  | 'executing'
  | 'completed'
  | 'failed'
  | 'rolled_back'
  | 'permission_blocked';

export interface AutopilotAction {
  id: string;
  serviceKey: 'ec2' | 'ebs' | 's3' | 'rds' | 'elasticache' | 'opensearch' | 'ecs' | 'networking' | 'lambda' | 'apigateway' | 'dynamodb';
  serviceName: string;
  title: string;
  description: string;
  resourceId: string;
  resourceArn: string;
  resourceType: string;
  environment: 'production' | 'staging' | 'development';
  isProduction: boolean;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  riskTier: RiskTier;
  bucket: AutopilotBucket;
  actionType: string;
  requiredPermission: string;
  isAutoExecutable: boolean;
  status: ActionExecutionStatus;
  rollbackAvailable: boolean;
  rollbackExpiresAt?: string;
  cliCommand: string;
  terraformCode: string;
}

export interface AutopilotSummary {
  totalMonthlySavingsUsd: number;
  totalAnnualSavingsUsd: number;
  safeWinsMonthlySavingsUsd: number;
  totalActionsCount: number;
  safeWinsCount: number;
  modernizationCount: number;
  dataTieringCount: number;
  productionProtectedCount: number;
  executedActionsCount: number;
  realizedMonthlySavingsUsd: number;
  activePermissionTier: PermissionTier;
  awsAccountId?: string;
  awsAccountName?: string;
  isLive?: boolean;
}

export interface BatchExecutionResult {
  success: boolean;
  executedCount: number;
  skippedCount: number;
  blockedCount: number;
  monthlySavingsUnlockedUsd: number;
  actionResults: Array<{
    actionId: string;
    resourceId: string;
    status: ActionExecutionStatus;
    message: string;
    rollbackToken?: string;
    missingPermission?: string;
  }>;
}
