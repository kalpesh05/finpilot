import {
  AwsAccountNode,
  OrganizationalUnit,
  ServiceControlPolicy,
  VolumeDiscountTier,
  OrganizationsSummary,
  ActiveOrgSelection,
} from './types';

// ─── Service Control Policies (SCPs) ──────────────────────────────────────────
export const SCP_CATALOG: ServiceControlPolicy[] = [
  {
    id: 'p-deny-leave-org',
    name: 'DenyLeavingOrganization',
    description: 'Prevents member accounts from removing themselves from the AWS Organization.',
    type: 'SERVICE_CONTROL_POLICY',
    awsManaged: false,
    targetCount: 1, // Attached to Root (inherited by all)
    targets: ['r-root-001'],
    policyJson: JSON.stringify(
      {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'DenyLeavingOrganization',
            Effect: 'Deny',
            Action: ['organizations:LeaveOrganization'],
            Resource: '*',
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: 'p-protect-audit',
    name: 'ProtectSecurityAuditLogging',
    description: 'Prevents disabling or altering centralized CloudTrail logs and GuardDuty detectors in member accounts.',
    type: 'SERVICE_CONTROL_POLICY',
    awsManaged: false,
    targetCount: 1, // Attached to Root
    targets: ['r-root-001'],
    policyJson: JSON.stringify(
      {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'DenyTamperingAuditLogs',
            Effect: 'Deny',
            Action: [
              'cloudtrail:DeleteTrail',
              'cloudtrail:StopLogging',
              'cloudtrail:UpdateTrail',
              'guardduty:DeleteDetector',
              'guardduty:DisassociateFromMasterAccount',
            ],
            Resource: '*',
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: 'p-deny-unapproved-regions',
    name: 'DenyUnapprovedRegions',
    description: 'Enforces strict sovereign data boundaries by denying resource creation outside us-east-1 and eu-west-1.',
    type: 'SERVICE_CONTROL_POLICY',
    awsManaged: false,
    targetCount: 2, // Attached to Core & Prod OUs
    targets: ['ou-core-001', 'ou-workloads-prod'],
    policyJson: JSON.stringify(
      {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'DenyNonApprovedRegions',
            Effect: 'Deny',
            NotAction: [
              'cloudfront:*',
              'iam:*',
              'route53:*',
              'support:*',
              'waf:*',
              'health:*',
            ],
            Resource: '*',
            Condition: {
              StringNotEquals: {
                'aws:RequestedRegion': ['us-east-1', 'eu-west-1'],
              },
            },
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: 'p-enforce-tags',
    name: 'EnforceMandatoryTagging',
    description: 'Blocks the creation of EC2 instances and EBS volumes that lack mandatory Environment and Owner tags.',
    type: 'SERVICE_CONTROL_POLICY',
    awsManaged: false,
    targetCount: 1, // Attached to Prod OU
    targets: ['ou-workloads-prod'],
    policyJson: JSON.stringify(
      {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'DenyUntaggedEC2Creation',
            Effect: 'Deny',
            Action: ['ec2:RunInstances', 'ec2:CreateVolume'],
            Resource: ['arn:aws:ec2:*:*:instance/*', 'arn:aws:ec2:*:*:volume/*'],
            Condition: {
              'Null': {
                'aws:RequestTag/Environment': 'true',
                'aws:RequestTag/Owner': 'true',
              },
            },
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: 'p-restrict-expensive-instances',
    name: 'RestrictExpensiveInstanceFamilies',
    description: 'Prevents accidentally provisioning multi-thousand dollar GPU (p4d, g5) or high-memory instances in sandbox environments.',
    type: 'SERVICE_CONTROL_POLICY',
    awsManaged: false,
    targetCount: 1, // Attached to Sandbox OU
    targets: ['ou-sandbox-rnd'],
    policyJson: JSON.stringify(
      {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'DenyExpensiveGPUInstances',
            Effect: 'Deny',
            Action: ['ec2:RunInstances'],
            Resource: ['arn:aws:ec2:*:*:instance/*'],
            Condition: {
              'StringLike': {
                'ec2:InstanceType': ['p4d.*', 'p5.*', 'g5.*', 'x2iedn.*'],
              },
            },
          },
        ],
      },
      null,
      2
    ),
  },
];

// ─── Cross-Account Pooled Volume Discount Tiers ──────────────────────────────
export const VOLUME_DISCOUNT_TIERS: VolumeDiscountTier[] = [
  {
    service: 'Amazon S3 Storage',
    metric: '480 TB Combined Data Lake',
    standaloneUnitRate: '$0.0230 / GB (Tier 1)',
    consolidatedUnitRate: '$0.0210 / GB (Tier 3)',
    monthlySavingsUsd: 960.0,
  },
  {
    service: 'Pooled Compute Savings Plans',
    metric: '$18.50/hr Floating Baseline',
    standaloneUnitRate: 'Fragmented Coverage (62%)',
    consolidatedUnitRate: 'Organization Shared (94%)',
    monthlySavingsUsd: 2180.0,
  },
  {
    service: 'AWS Data Transfer Out',
    metric: '120 TB Combined Internet Egress',
    standaloneUnitRate: '$0.0900 / GB',
    consolidatedUnitRate: '$0.0820 / GB',
    monthlySavingsUsd: 500.0,
  },
];

// ─── Organizational Units & Member Accounts Baseline Hierarchy ─────────────────
const CORE_OU_ACCOUNTS: AwsAccountNode[] = [
  {
    id: '222233334444',
    name: 'Shared Services & CI/CD',
    email: 'aws-shared-services@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'core',
    monthlySpendUsd: 2400.0,
    spendChangePercent: 2.1,
    budgetLimitUsd: 3000.0,
    budgetUtilizationPercent: 80.0,
    directScpIds: [],
    effectiveScpIds: ['p-deny-leave-org', 'p-protect-audit', 'p-deny-unapproved-regions'],
    owner: 'devops-infra@finpilot.io',
    tags: { Tier: 'Mission-Critical', OU: 'Core' },
    joinedDate: '2025-01-15',
  },
  {
    id: '333344445555',
    name: 'Security & Audit Central',
    email: 'aws-security@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'core',
    monthlySpendUsd: 1600.0,
    spendChangePercent: -1.4,
    budgetLimitUsd: 2000.0,
    budgetUtilizationPercent: 80.0,
    directScpIds: [],
    effectiveScpIds: ['p-deny-leave-org', 'p-protect-audit', 'p-deny-unapproved-regions'],
    owner: 'secops@finpilot.io',
    tags: { Tier: 'Security-Audit', OU: 'Core' },
    joinedDate: '2025-01-15',
  },
  {
    id: '444455556666',
    name: 'Transit Gateway & Network Hub',
    email: 'aws-networking@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'core',
    monthlySpendUsd: 2200.0,
    spendChangePercent: 3.5,
    budgetLimitUsd: 2500.0,
    budgetUtilizationPercent: 88.0,
    directScpIds: [],
    effectiveScpIds: ['p-deny-leave-org', 'p-protect-audit', 'p-deny-unapproved-regions'],
    owner: 'netops@finpilot.io',
    tags: { Tier: 'Networking', OU: 'Core' },
    joinedDate: '2025-02-01',
  },
];

const PROD_OU_ACCOUNTS: AwsAccountNode[] = [
  {
    id: '555566667777',
    name: 'Production API & Microservices',
    email: 'aws-prod-api@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'production',
    monthlySpendUsd: 11400.0,
    spendChangePercent: 4.8,
    budgetLimitUsd: 12500.0,
    budgetUtilizationPercent: 91.2,
    directScpIds: [],
    effectiveScpIds: [
      'p-deny-leave-org',
      'p-protect-audit',
      'p-deny-unapproved-regions',
      'p-enforce-tags',
    ],
    owner: 'backend-leads@finpilot.io',
    tags: { Tier: 'Production', Compliance: 'SOC2-PCI' },
    joinedDate: '2025-01-20',
  },
  {
    id: '666677778888',
    name: 'Production Data Lake & Analytics',
    email: 'aws-prod-analytics@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'production',
    monthlySpendUsd: 6400.0,
    spendChangePercent: 1.2,
    budgetLimitUsd: 7000.0,
    budgetUtilizationPercent: 91.4,
    directScpIds: [],
    effectiveScpIds: [
      'p-deny-leave-org',
      'p-protect-audit',
      'p-deny-unapproved-regions',
      'p-enforce-tags',
    ],
    owner: 'data-engineering@finpilot.io',
    tags: { Tier: 'Production', Compliance: 'SOC2' },
    joinedDate: '2025-02-10',
  },
];

const PREPROD_OU_ACCOUNTS: AwsAccountNode[] = [
  {
    id: '777788889999',
    name: 'Staging & QA Environment',
    email: 'aws-staging@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'staging',
    monthlySpendUsd: 2850.0,
    spendChangePercent: -2.3,
    budgetLimitUsd: 3500.0,
    budgetUtilizationPercent: 81.4,
    directScpIds: [],
    effectiveScpIds: ['p-deny-leave-org', 'p-protect-audit'],
    owner: 'qa-leads@finpilot.io',
    tags: { Tier: 'Pre-Production', Environment: 'Staging' },
    joinedDate: '2025-01-25',
  },
  {
    id: '888899990000',
    name: 'Integration Testing Cluster',
    email: 'aws-integ-test@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'staging',
    monthlySpendUsd: 600.0,
    spendChangePercent: 0.0,
    budgetLimitUsd: 1000.0,
    budgetUtilizationPercent: 60.0,
    directScpIds: [],
    effectiveScpIds: ['p-deny-leave-org', 'p-protect-audit'],
    owner: 'qa-leads@finpilot.io',
    tags: { Tier: 'Pre-Production', Ephemeral: 'true' },
    joinedDate: '2025-03-01',
  },
];

const SANDBOX_OU_ACCOUNTS: AwsAccountNode[] = [
  {
    id: '999900001111',
    name: 'Developer Sandboxes (Isolated)',
    email: 'aws-sandboxes@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'sandbox',
    monthlySpendUsd: 750.0,
    spendChangePercent: 12.0,
    budgetLimitUsd: 1000.0,
    budgetUtilizationPercent: 75.0,
    directScpIds: [],
    effectiveScpIds: ['p-deny-leave-org', 'p-protect-audit', 'p-restrict-expensive-instances'],
    owner: 'engineering-managers@finpilot.io',
    tags: { Tier: 'Sandbox', AutoShutdown: '20:00-UTC' },
    joinedDate: '2025-02-15',
  },
  {
    id: '000011112222',
    name: 'AI Innovation Lab',
    email: 'aws-ai-lab@finpilot.io',
    status: 'ACTIVE',
    type: 'MEMBER',
    environment: 'sandbox',
    monthlySpendUsd: 250.0,
    spendChangePercent: -5.0,
    budgetLimitUsd: 500.0,
    budgetUtilizationPercent: 50.0,
    directScpIds: [],
    effectiveScpIds: ['p-deny-leave-org', 'p-protect-audit', 'p-restrict-expensive-instances'],
    owner: 'research-team@finpilot.io',
    tags: { Tier: 'Sandbox', Research: 'Bedrock-POC' },
    joinedDate: '2025-04-01',
  },
];

// ─── Declarative Terraform IaC Generator ──────────────────────────────────────
function generateTerraformManifest(): string {
  return `# ─────────────────────────────────────────────────────────────────────────────
# FinPilot AWS Organizations Declarative Terraform Blueprint
# Generated automatically under Strict Read-Only AWS Guarantee
# ─────────────────────────────────────────────────────────────────────────────

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
  }
}

# 1. Root AWS Organization
resource "aws_organizations_organization" "org" {
  aws_service_access_principals = [
    "cloudtrail.amazonaws.com",
    "sso.amazonaws.com",
    "guardduty.amazonaws.com",
    "compute-optimizer.amazonaws.com",
    "cost-analyzer.finpilot.io"
  ]
  feature_set = "ALL"
  enabled_policy_types = ["SERVICE_CONTROL_POLICY"]
}

# 2. Organizational Units (OUs)
resource "aws_organizations_organizational_unit" "core" {
  name      = "Core & Infrastructure"
  parent_id = aws_organizations_organization.org.roots[0].id
}

resource "aws_organizations_organizational_unit" "prod" {
  name      = "Workloads - Production"
  parent_id = aws_organizations_organization.org.roots[0].id
}

resource "aws_organizations_organizational_unit" "preprod" {
  name      = "Workloads - Pre-Production"
  parent_id = aws_organizations_organization.org.roots[0].id
}

resource "aws_organizations_organizational_unit" "sandbox" {
  name      = "Sandbox & R&D"
  parent_id = aws_organizations_organization.org.roots[0].id
}

# 3. Core Service Control Policies (SCPs)
resource "aws_organizations_policy" "deny_regions" {
  name        = "DenyUnapprovedRegions"
  description = "Denies resource creation outside us-east-1 and eu-west-1"
  type        = "SERVICE_CONTROL_POLICY"
  content     = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "DenyNonApprovedRegions"
      Effect    = "Deny"
      NotAction = ["cloudfront:*", "iam:*", "route53:*", "support:*"]
      Resource  = "*"
      Condition = {
        StringNotEquals = {
          "aws:RequestedRegion" = ["us-east-1", "eu-west-1"]
        }
      }
    }]
  })
}

# 4. Attach SCPs to OUs
resource "aws_organizations_policy_attachment" "prod_regions" {
  policy_id = aws_organizations_policy.deny_regions.id
  target_id = aws_organizations_organizational_unit.prod.id
}
`;
}

export function getOrganizationsSummary(connectedAccount?: {
  accountNumber?: string;
  accountName?: string;
  monthlySpendUsd?: number;
  connections?: Array<{
    id: string;
    awsAccountId?: string;
    name: string;
    roleArn?: string;
    region?: string;
    isDefault?: boolean;
    monthlySpendUsd?: number;
  }>;
}): OrganizationsSummary {
  const connections = connectedAccount?.connections || [];
  const primaryAccountNum = connectedAccount?.accountNumber || connections[0]?.awsAccountId || connections[0]?.id || '';
  const primaryAccountName = connectedAccount?.accountName || connections[0]?.name || 'AWS Connected Account';

  // When no connected account or connections are passed, return the standard baseline organization
  if (!primaryAccountNum && connections.length === 0) {
    const coreSpend = CORE_OU_ACCOUNTS.reduce((sum, a) => sum + a.monthlySpendUsd, 0);
    const prodSpend = PROD_OU_ACCOUNTS.reduce((sum, a) => sum + a.monthlySpendUsd, 0);
    const preprodSpend = PREPROD_OU_ACCOUNTS.reduce((sum, a) => sum + a.monthlySpendUsd, 0);
    const sandboxSpend = SANDBOX_OU_ACCOUNTS.reduce((sum, a) => sum + a.monthlySpendUsd, 0);
    const totalMonthlySpendUsd = coreSpend + prodSpend + preprodSpend + sandboxSpend;

    const coreOu: OrganizationalUnit = {
      id: 'ou-core-001',
      name: 'Core & Infrastructure',
      parentOuId: 'r-root-001',
      monthlySpendUsd: coreSpend,
      spendSharePercent: Number(((coreSpend / totalMonthlySpendUsd) * 100).toFixed(1)),
      accounts: CORE_OU_ACCOUNTS,
      childOus: [],
      attachedScpIds: ['p-deny-unapproved-regions'],
    };

    const prodOu: OrganizationalUnit = {
      id: 'ou-workloads-prod',
      name: 'Workloads - Production',
      parentOuId: 'r-root-001',
      monthlySpendUsd: prodSpend,
      spendSharePercent: Number(((prodSpend / totalMonthlySpendUsd) * 100).toFixed(1)),
      accounts: PROD_OU_ACCOUNTS,
      childOus: [],
      attachedScpIds: ['p-deny-unapproved-regions', 'p-enforce-tags'],
    };

    const preprodOu: OrganizationalUnit = {
      id: 'ou-workloads-preprod',
      name: 'Workloads - Pre-Production',
      parentOuId: 'r-root-001',
      monthlySpendUsd: preprodSpend,
      spendSharePercent: Number(((preprodSpend / totalMonthlySpendUsd) * 100).toFixed(1)),
      accounts: PREPROD_OU_ACCOUNTS,
      childOus: [],
      attachedScpIds: [],
    };

    const sandboxOu: OrganizationalUnit = {
      id: 'ou-sandbox-rnd',
      name: 'Sandbox & R&D',
      parentOuId: 'r-root-001',
      monthlySpendUsd: sandboxSpend,
      spendSharePercent: Number(((sandboxSpend / totalMonthlySpendUsd) * 100).toFixed(1)),
      accounts: SANDBOX_OU_ACCOUNTS,
      childOus: [],
      attachedScpIds: ['p-restrict-expensive-instances'],
    };

    const rootOu: OrganizationalUnit = {
      id: 'r-root-001',
      name: 'FinPilot Organization Root',
      parentOuId: null,
      monthlySpendUsd: totalMonthlySpendUsd,
      spendSharePercent: 100.0,
      accounts: [],
      childOus: [coreOu, prodOu, preprodOu, sandboxOu],
      attachedScpIds: ['p-deny-leave-org', 'p-protect-audit'],
    };

    const totalAccounts =
      CORE_OU_ACCOUNTS.length +
      PROD_OU_ACCOUNTS.length +
      PREPROD_OU_ACCOUNTS.length +
      SANDBOX_OU_ACCOUNTS.length;

    return {
      organizationId: 'o-finpilot-org-root',
      organizationArn: 'arn:aws:organizations::111122223333:organization/o-finpilot-org-root',
      masterAccountId: '111122223333',
      masterAccountName: 'FinPilot Master Consolidated Payer',
      masterAccountEmail: 'billing-master@finpilot.io',
      featureSet: 'ALL',
      totalAccounts,
      activeAccounts: totalAccounts,
      totalOus: 4,
      totalMonthlySpendUsd,
      spendChangeMoMPercent: 3.4,
      pooledSavingsUsd: 3640.0,
      volumeDiscountTiers: VOLUME_DISCOUNT_TIERS,
      root: rootOu,
      scps: SCP_CATALOG,
      terraformSnippet: generateTerraformManifest(),
      cliSnippet: `# 1. Describe AWS Organization root and features\naws organizations describe-organization\naws organizations list-roots\n\n# 2. List all member accounts and organizational units\naws organizations list-accounts\naws organizations list-organizational-units-for-parent --parent-id r-root-001\n\n# 3. List Service Control Policies (SCPs) attached to production OU\naws organizations list-policies-for-target --target-id ou-workloads-prod --filter SERVICE_CONTROL_POLICY`,
      lastSyncedAt: new Date().toISOString(),
    };
  }

  // Build real account nodes strictly from actual active connections
  const realAccounts: AwsAccountNode[] = connections.length > 0
    ? connections.map((c) => ({
        id: c.awsAccountId || c.id,
        name: c.name || 'Connected AWS Account',
        email: 'active-connection@cloud',
        status: 'ACTIVE',
        type: c.isDefault ? 'PAYER' : 'MEMBER',
        environment: 'production',
        monthlySpendUsd: c.monthlySpendUsd || (c.isDefault ? (connectedAccount?.monthlySpendUsd || 0) : 0),
        spendChangePercent: 0,
        budgetLimitUsd: 0,
        budgetUtilizationPercent: 0,
        directScpIds: [],
        effectiveScpIds: [],
        owner: 'Cloud Administrator',
        tags: { Source: 'AwsConnection', Region: c.region || 'us-east-1' },
        joinedDate: new Date().toISOString().split('T')[0],
      }))
    : primaryAccountNum
    ? [
        {
          id: primaryAccountNum,
          name: primaryAccountName,
          email: 'active-connection@cloud',
          status: 'ACTIVE',
          type: 'PAYER',
          environment: 'production',
          monthlySpendUsd: connectedAccount?.monthlySpendUsd || 0,
          spendChangePercent: 0,
          budgetLimitUsd: 0,
          budgetUtilizationPercent: 0,
          directScpIds: [],
          effectiveScpIds: [],
          owner: 'Cloud Administrator',
          tags: { Source: 'AwsConnection' },
          joinedDate: new Date().toISOString().split('T')[0],
        },
      ]
    : [];

  const totalMonthlySpendUsd = realAccounts.reduce((sum, a) => sum + (a.monthlySpendUsd || 0), 0);
  const totalAccounts = realAccounts.length;

  const rootOu: OrganizationalUnit = {
    id: 'r-root',
    name: primaryAccountName ? `${primaryAccountName} (Root)` : 'AWS Organization Root',
    parentOuId: null,
    monthlySpendUsd: totalMonthlySpendUsd,
    spendSharePercent: 100.0,
    accounts: realAccounts,
    childOus: [],
    attachedScpIds: [],
  };

  const orgAcctId = primaryAccountNum || 'none';
  const orgId = primaryAccountNum ? `o-${primaryAccountNum.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)}` : 'none';

  return {
    organizationId: orgId,
    organizationArn: primaryAccountNum ? `arn:aws:organizations::${orgAcctId}:organization/${orgId}` : 'none',
    masterAccountId: primaryAccountNum || 'Not Connected',
    masterAccountName: primaryAccountName || 'No AWS Account Connected',
    masterAccountEmail: 'billing@cloud',
    featureSet: 'ALL',
    totalAccounts,
    activeAccounts: totalAccounts,
    totalOus: 0,
    totalMonthlySpendUsd,
    spendChangeMoMPercent: 0,
    pooledSavingsUsd: 0,
    volumeDiscountTiers: [],
    root: rootOu,
    scps: [],
    terraformSnippet: generateTerraformManifest(),
    cliSnippet: `# 1. Describe AWS Organization root and features\naws organizations describe-organization\naws organizations list-roots`,
    lastSyncedAt: new Date().toISOString(),
  };
}

export function getAllAccounts(connections?: Array<{ id: string; name: string; awsAccountId?: string; region?: string; monthlySpendUsd?: number }>): AwsAccountNode[] {
  if (connections && connections.length > 0) {
    return connections.map((c) => ({
      id: c.awsAccountId || c.id,
      name: c.name || 'Connected AWS Account',
      email: 'active-connection@cloud',
      status: 'ACTIVE',
      type: 'MEMBER',
      environment: 'production',
      monthlySpendUsd: c.monthlySpendUsd || 0,
      spendChangePercent: 0,
      budgetLimitUsd: 0,
      budgetUtilizationPercent: 0,
      directScpIds: [],
      effectiveScpIds: [],
      owner: 'Cloud Administrator',
      tags: { Source: 'AwsConnection', Region: c.region || 'us-east-1' },
      joinedDate: new Date().toISOString().split('T')[0],
    }));
  }
  return [
    ...CORE_OU_ACCOUNTS,
    ...PROD_OU_ACCOUNTS,
    ...PREPROD_OU_ACCOUNTS,
    ...SANDBOX_OU_ACCOUNTS,
  ];
}

export function getAccountById(id: string, connections?: any[]): AwsAccountNode | undefined {
  return getAllAccounts(connections).find((a) => a.id === id);
}

// ─── Active Organization Selection State ──────────────────────────────────────
const activeSelectionStore: Record<string, ActiveOrgSelection> = {};

export function getActiveOrgSelection(
  tenantId: string = 'default-tenant',
  connectedAccount?: { accountNumber?: string; accountName?: string; monthlySpendUsd?: number }
): ActiveOrgSelection {
  if (activeSelectionStore[tenantId]) {
    if (activeSelectionStore[tenantId].accountId === '111122223333' && connectedAccount?.accountNumber) {
      activeSelectionStore[tenantId] = {
        mode: 'consolidated_payer',
        accountId: connectedAccount.accountNumber,
        accountName: connectedAccount.accountName || `AWS Account (${connectedAccount.accountNumber})`,
        monthlySpendUsd: connectedAccount.monthlySpendUsd || 0,
        ouName: 'AWS Organization Root',
        ouId: 'r-root',
        lastSwitchedAt: new Date().toISOString(),
      };
    }
    return activeSelectionStore[tenantId];
  }

  if (connectedAccount?.accountNumber) {
    const selection: ActiveOrgSelection = {
      mode: 'consolidated_payer',
      accountId: connectedAccount.accountNumber,
      accountName: connectedAccount.accountName || `AWS Account (${connectedAccount.accountNumber})`,
      monthlySpendUsd: connectedAccount.monthlySpendUsd || 0,
      ouName: 'AWS Organization Root',
      ouId: 'r-root',
      lastSwitchedAt: new Date().toISOString(),
    };
    activeSelectionStore[tenantId] = selection;
    return selection;
  }

  // When no AWS account is connected, return clean disconnected state (No dummy accounts)
  const defaultSelection: ActiveOrgSelection = {
    mode: 'none' as any,
    accountId: 'not_connected',
    accountName: 'No AWS Account Connected',
    monthlySpendUsd: 0,
    ouName: 'Unassigned',
    ouId: 'none',
    lastSwitchedAt: new Date().toISOString(),
  };
  return defaultSelection;
}

export function setActiveOrgSelection(
  tenantId: string = 'default-tenant',
  selection: {
    accountId: string;
    mode?: 'consolidated_payer' | 'member_account' | 'none';
  },
  connectedAccount?: { accountNumber?: string; accountName?: string; monthlySpendUsd?: number }
): ActiveOrgSelection {
  const summary = getOrganizationsSummary(connectedAccount);
  const masterId = connectedAccount?.accountNumber || summary.masterAccountId;
  const isMaster =
    selection.mode === 'consolidated_payer' ||
    selection.accountId === masterId ||
    selection.accountId === summary.masterAccountId ||
    selection.accountId === 'r-root' ||
    selection.accountId === 'r-root-001';

  if (isMaster) {
    const rootSelection: ActiveOrgSelection = {
      mode: 'consolidated_payer',
      accountId: masterId,
      accountName: connectedAccount?.accountName ? `${connectedAccount.accountName} (Payer Rollup)` : summary.masterAccountName,
      monthlySpendUsd: connectedAccount?.monthlySpendUsd || summary.totalMonthlySpendUsd,
      ouName: 'AWS Organization Root',
      ouId: 'r-root-001',
      lastSwitchedAt: new Date().toISOString(),
    };
    activeSelectionStore[tenantId] = rootSelection;
    return rootSelection;
  }

  const member = getAccountById(selection.accountId);
  if (member) {
    let foundOuName = 'Workloads';
    let foundOuId = 'ou-workloads';
    for (const ou of summary.root.childOus) {
      if (ou.accounts.some((a) => a.id === member.id)) {
        foundOuName = ou.name;
        foundOuId = ou.id;
        break;
      }
    }

    const memberSelection: ActiveOrgSelection = {
      mode: 'member_account',
      accountId: member.id,
      accountName: member.name,
      environment: member.environment,
      monthlySpendUsd: member.monthlySpendUsd,
      ouName: foundOuName,
      ouId: foundOuId,
      lastSwitchedAt: new Date().toISOString(),
    };
    activeSelectionStore[tenantId] = memberSelection;
    return memberSelection;
  }

  return getActiveOrgSelection(tenantId, connectedAccount);
}
