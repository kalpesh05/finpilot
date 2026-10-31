export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_CLOSURE';
export type AccountType = 'PAYER' | 'MEMBER';
export type AccountEnvironment = 'production' | 'staging' | 'core' | 'sandbox';

export interface AwsAccountNode {
  id: string; // 12-digit AWS Account ID
  name: string;
  email: string;
  status: AccountStatus;
  type: AccountType;
  environment: AccountEnvironment;
  monthlySpendUsd: number;
  spendChangePercent: number; // Month-over-month
  budgetLimitUsd: number;
  budgetUtilizationPercent: number;
  directScpIds: string[];
  effectiveScpIds: string[];
  owner: string;
  tags: Record<string, string>;
  joinedDate: string;
}

export interface OrganizationalUnit {
  id: string; // ou-xxxx-xxxx
  name: string;
  parentOuId: string | null;
  monthlySpendUsd: number;
  spendSharePercent: number;
  accounts: AwsAccountNode[];
  childOus: OrganizationalUnit[];
  attachedScpIds: string[];
}

export interface ServiceControlPolicy {
  id: string; // p-xxxx
  name: string;
  description: string;
  type: 'SERVICE_CONTROL_POLICY';
  awsManaged: boolean;
  targetCount: number;
  targets: string[]; // OU or Account IDs
  policyJson: string;
}

export interface VolumeDiscountTier {
  service: string;
  metric: string;
  standaloneUnitRate: string;
  consolidatedUnitRate: string;
  monthlySavingsUsd: number;
}

export interface OrganizationsSummary {
  organizationId: string;
  organizationArn: string;
  masterAccountId: string;
  masterAccountName: string;
  masterAccountEmail: string;
  featureSet: 'ALL' | 'CONSOLIDATED_BILLING';
  totalAccounts: number;
  activeAccounts: number;
  totalOus: number;
  totalMonthlySpendUsd: number;
  spendChangeMoMPercent: number;
  pooledSavingsUsd: number;
  volumeDiscountTiers: VolumeDiscountTier[];
  root: OrganizationalUnit;
  scps: ServiceControlPolicy[];
  terraformSnippet: string;
  cliSnippet: string;
  lastSyncedAt: string;
}

export interface ActiveOrgSelection {
  mode: 'consolidated_payer' | 'member_account' | 'none';
  accountId: string;
  accountName: string;
  environment?: AccountEnvironment;
  monthlySpendUsd: number;
  ouName?: string;
  ouId?: string;
  lastSwitchedAt: string;
}
