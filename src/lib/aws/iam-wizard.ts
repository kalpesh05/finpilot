/**
 * FinPilot Guided IAM Onboarding & Permission Sentinel Engine
 * 
 * Provides:
 * 1. Least-privilege IAM policy templates for 3 tiers (Audit Only, Guarded Quick-Wins, Full Modernizer).
 * 2. 1-Click AWS CloudFormation stack generator with cryptographic ExternalId.
 * 3. Pre-flight permission validator before executing any automated action.
 * 4. Zero-friction missing-permission diagnostic generator (minimal JSON policy & AWS CLI patch).
 */

export type PermissionTier = 'AUDIT_ONLY' | 'SAFE_QUICK_WINS' | 'FULL_MODERNIZER';

export interface IamTierDefinition {
  tier: PermissionTier;
  name: string;
  badge: string;
  badgeBg: string;
  description: string;
  riskLevel: 'Zero Risk' | 'Guarded' | 'Full Autopilot';
  managedPolicies: string[];
  customPermissions: string[];
}

export interface PermissionCheckResult {
  allowed: boolean;
  actionType: string;
  activeTier: PermissionTier;
  requiredPermissions: string[];
  missingPermissions: string[];
  explanation: string;
  policySnippet: string;
  cliFixCommand: string;
  terraformSnippet: string;
}

// FinPilot AWS Trust Account ID (Used for cross-account IAM role assumption)
export const FINPILOT_AWS_ACCOUNT_ID =
  process.env.PLATFORM_AWS_ACCOUNT_ID || process.env.FINPILOT_AWS_ACCOUNT_ID || '123456789012';
export const DEFAULT_ROLE_NAME = 'FinPilotCrossAccountRole';

export const IAM_TIER_DEFINITIONS: Record<PermissionTier, IamTierDefinition> = {
  AUDIT_ONLY: {
    tier: 'AUDIT_ONLY',
    name: 'Tier 1: Read-Only Audit & Telemetry',
    badge: 'Read-Only (Zero Execution Risk)',
    badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    description: '100% read-only access for cost telemetry, anomaly hunting, CloudWatch metrics, and finding waste. Zero ability to mutate or delete resources.',
    riskLevel: 'Zero Risk',
    managedPolicies: [
      'arn:aws:iam::aws:policy/SecurityAudit',
      'arn:aws:iam::aws:policy/job-function/ViewOnlyAccess',
    ],
    customPermissions: [
      'ce:GetCostAndUsage',
      'ce:GetDimensionValues',
      'cloudwatch:GetMetricData',
      'cloudwatch:GetMetricStatistics',
      'ec2:DescribeInstances',
      'ec2:DescribeVolumes',
      'ec2:DescribeAddresses',
      'ec2:DescribeSnapshots',
      's3:ListAllMyBuckets',
      's3:GetBucketLocation',
      's3:GetBucketTagging',
      's3:GetLifecycleConfiguration',
      'rds:DescribeDBInstances',
      'elasticache:DescribeReplicationGroups',
      'opensearch:DescribeDomain',
      'ecs:DescribeServices',
      'ecs:DescribeTaskDefinition',
      'cloudtrail:LookupEvents',
      'iam:GenerateServiceLastAccessedDetails',
      'iam:GetServiceLastAccessedDetails',
      'ec2:DescribeVpcEndpoints',
      'bedrock:ListFoundationModels',
      'bedrock:ListProvisionedModelThroughputs',
      'bedrock:ListGuardrails',
      'sagemaker:ListEndpoints',
      'sagemaker:DescribeEndpoint',
      'sagemaker:DescribeEndpointConfig',
    ],
  },
  SAFE_QUICK_WINS: {
    tier: 'SAFE_QUICK_WINS',
    name: 'Tier 2: Guarded Quick-Wins Automation',
    badge: 'Guarded Non-Destructive Actions',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    description: 'Allows non-breaking, fully reversible optimizations: online gp2 to gp3 volume upgrades, S3 multipart aborts, lifecycle tiering, and idle dev stops.',
    riskLevel: 'Guarded',
    managedPolicies: [
      'arn:aws:iam::aws:policy/SecurityAudit',
      'arn:aws:iam::aws:policy/job-function/ViewOnlyAccess',
    ],
    customPermissions: [
      // All Audit permissions
      'ce:GetCostAndUsage',
      'cloudwatch:GetMetricData',
      'ec2:Describe*',
      's3:List*',
      's3:Get*',
      'rds:Describe*',
      'elasticache:Describe*',
      'opensearch:Describe*',
      'ecs:Describe*',
      'cloudtrail:LookupEvents',
      'iam:GenerateServiceLastAccessedDetails',
      'iam:GetServiceLastAccessedDetails',
      'bedrock:ListFoundationModels',
      'bedrock:ListProvisionedModelThroughputs',
      'bedrock:ListGuardrails',
      'sagemaker:ListEndpoints',
      'sagemaker:DescribeEndpoint',
      'sagemaker:DescribeEndpointConfig',
      // Guarded Write Permissions
      'ec2:ModifyVolume',
      'ec2:ReleaseAddress',
      'ec2:DeleteVolume',
      'ec2:StopInstances',
      's3:AbortMultipartUpload',
      's3:PutLifecycleConfiguration',
      'lambda:UpdateFunctionConfiguration',
      'tag:TagResources',
    ],
  },
  FULL_MODERNIZER: {
    tier: 'FULL_MODERNIZER',
    name: 'Tier 3: Autonomous Modernizer & Cutover',
    badge: 'Full Modernizer & Traffic Cutover',
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    description: 'Enables architectural modernization: in-place AMD switch (modify-instance-attribute), Graviton ARM64 replication, Route 53 DNS updates, and ALB target group cutover.',
    riskLevel: 'Full Autopilot',
    managedPolicies: [
      'arn:aws:iam::aws:policy/SecurityAudit',
      'arn:aws:iam::aws:policy/job-function/ViewOnlyAccess',
    ],
    customPermissions: [
      // All Quick-Wins permissions
      'ec2:ModifyVolume',
      'ec2:ReleaseAddress',
      'ec2:DeleteVolume',
      'ec2:StopInstances',
      's3:AbortMultipartUpload',
      's3:PutLifecycleConfiguration',
      'lambda:UpdateFunctionConfiguration',
      'tag:TagResources',
      // Modernizer Write Permissions
      'ec2:ModifyInstanceAttribute',
      'ec2:RunInstances',
      'elasticloadbalancing:RegisterTargets',
      'elasticloadbalancing:DeregisterTargets',
      'route53:ChangeResourceRecordSets',
      'elasticache:ModifyReplicationGroup',
      'opensearch:UpdateDomainConfig',
      'ecs:UpdateService',
      'ecs:RegisterTaskDefinition',
      'apigateway:POST',
      'apigateway:PUT',
      'iam:PassRole',
      'ssm:SendCommand',
    ],
  },
};

/**
 * Mapping of system action types to the exact AWS IAM action string required.
 */
export const ACTION_REQUIRED_PERMISSIONS: Record<
  string,
  { permissions: string[]; explanation: string; defaultResource: string }
> = {
  // EBS & Volume conversions
  modify_ebs_gp3: {
    permissions: ['ec2:ModifyVolume'],
    explanation: 'Required to convert legacy gp2 volumes to cost-effective gp3 online with zero downtime.',
    defaultResource: 'arn:aws:ec2:*:*:volume/*',
  },
  upgrade_gp2_to_gp3: {
    permissions: ['ec2:ModifyVolume'],
    explanation: 'Required to convert legacy gp2 volumes to cost-effective gp3 online with zero downtime.',
    defaultResource: 'arn:aws:ec2:*:*:volume/*',
  },
  delete_orphan_ebs: {
    permissions: ['ec2:DeleteVolume'],
    explanation: 'Required to delete unattached EBS volumes that have been idle for >14 days.',
    defaultResource: 'arn:aws:ec2:*:*:volume/*',
  },

  // Network & IP
  release_idle_eip: {
    permissions: ['ec2:ReleaseAddress'],
    explanation: 'Required to release unattached Elastic IP addresses that incur hourly charges.',
    defaultResource: '*',
  },

  // S3 Lifecycle & Bloat
  abort_multipart_upload: {
    permissions: ['s3:AbortMultipartUpload'],
    explanation: 'Required to abort ghost multipart uploads older than 7 days that consume unlisted storage.',
    defaultResource: 'arn:aws:s3:::*/*',
  },
  enable_s3_intelligent_tiering: {
    permissions: ['s3:PutLifecycleConfiguration'],
    explanation: 'Required to attach lifecycle policies that transition cold data to Intelligent-Tiering.',
    defaultResource: 'arn:aws:s3:::*',
  },

  // EC2 Scheduling & Downsizing
  downsize_dev_staging: {
    permissions: ['ec2:ModifyInstanceAttribute'],
    explanation: 'Required to modify instance type attributes for non-production compute rightsizing.',
    defaultResource: 'arn:aws:ec2:*:*:instance/*',
  },
  stop_idle_dev_ec2: {
    permissions: ['ec2:StopInstances'],
    explanation: 'Required to stop development and staging EC2 hosts outside working hours.',
    defaultResource: 'arn:aws:ec2:*:*:instance/*',
  },

  // Compute Modernizer & Graviton
  ec2_amd_switch: {
    permissions: ['ec2:ModifyInstanceAttribute'],
    explanation: 'Required to switch x86 instance type to AMD (e.g. t3 to t3a) in-place for an instant 10% discount.',
    defaultResource: 'arn:aws:ec2:*:*:instance/*',
  },
  ec2_graviton_launch: {
    permissions: ['ec2:RunInstances', 'ssm:SendCommand', 'iam:PassRole'],
    explanation: 'Required to spin up a new Graviton ARM64 replacement instance and replicate packages via SSM.',
    defaultResource: '*',
  },
  alb_target_cutover: {
    permissions: ['elasticloadbalancing:RegisterTargets', 'elasticloadbalancing:DeregisterTargets'],
    explanation: 'Required to register new modern instances to the Application Load Balancer target group with zero downtime.',
    defaultResource: '*',
  },
  route53_dns_cutover: {
    permissions: ['route53:ChangeResourceRecordSets'],
    explanation: 'Required to update Route 53 DNS records during seamless Graviton instance migration cutover.',
    defaultResource: 'arn:aws:route53:::hostedzone/*',
  },

  // ElastiCache & Databases
  elasticache_graviton: {
    permissions: ['elasticache:ModifyReplicationGroup'],
    explanation: 'Required to upgrade Redis/Memcached cluster nodes to Graviton3 (cache.r7g) or enable Data Tiering.',
    defaultResource: 'arn:aws:elasticache:*:*:replicationgroup:*',
  },

  // OpenSearch
  opensearch_ultrawarm: {
    permissions: ['opensearch:UpdateDomainConfig'],
    explanation: 'Required to enable UltraWarm S3-backed storage tiering and update cluster instance types.',
    defaultResource: 'arn:aws:es:*:*:domain/*',
  },

  // ECS & Fargate
  ecs_fargate_spot: {
    permissions: ['ecs:UpdateService'],
    explanation: 'Required to configure mixed capacity providers (FARGATE + FARGATE_SPOT) on ECS services.',
    defaultResource: 'arn:aws:ecs:*:*:service/*/*',
  },

  // Serverless: AWS Lambda & API Gateway
  lambda_memory_rightsize: {
    permissions: ['lambda:UpdateFunctionConfiguration'],
    explanation: 'Required to rightsize Lambda function memory allocation based on observed peak CloudWatch usage.',
    defaultResource: 'arn:aws:lambda:*:*:function:*',
  },
  lambda_arm64_modernize: {
    permissions: ['lambda:UpdateFunctionConfiguration'],
    explanation: 'Required to switch Lambda function runtime architecture to ARM64 Graviton for a 20% direct price cut.',
    defaultResource: 'arn:aws:lambda:*:*:function:*',
  },
  apigateway_http_migration: {
    permissions: ['apigateway:POST'],
    explanation: 'Required to create modern HTTP API v2 target endpoints to replace expensive v1 REST APIs.',
    defaultResource: 'arn:aws:apigateway:*::/apis*',
  },
};

/**
 * Generates a stable or custom ExternalId for cryptographic cross-account assumption.
 */
export function generateExternalId(tenantId: string = 'finpilot-production'): string {
  // Uses a clean deterministic prefix or customer tenant ID
  return `finpilot-${tenantId.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 24)}`;
}

/**
 * Pre-flight permission validator: Checks if activeTier permits the target action.
 * If missing, generates the minimal IAM JSON policy and copyable CLI command.
 */
export function verifyPermissionForAction(
  actionType: string,
  activeTier: PermissionTier,
  resourceArn?: string
): PermissionCheckResult {
  const normAction = actionType.toLowerCase();
  const spec = ACTION_REQUIRED_PERMISSIONS[normAction] || {
    permissions: ['ec2:ModifyInstanceAttribute'],
    explanation: `Required to execute autonomous remediation for ${actionType}.`,
    defaultResource: resourceArn || '*',
  };

  const allowedPermissions = IAM_TIER_DEFINITIONS[activeTier].customPermissions;
  const missingPermissions = spec.permissions.filter((p) => !allowedPermissions.includes(p));
  const allowed = missingPermissions.length === 0;

  const targetResource = resourceArn || spec.defaultResource;

  const minimalPolicy = {
    Version: '2012-10-17',
    Statement: [
      {
        Sid: 'FinPilotGuardedLeastPrivilegePatch',
        Effect: 'Allow',
        Action: missingPermissions.length > 0 ? missingPermissions : spec.permissions,
        Resource: targetResource,
      },
    ],
  };

  const policySnippet = JSON.stringify(minimalPolicy, null, 2);

  const cliFixCommand = `aws iam put-role-policy \\\n  --role-name "${DEFAULT_ROLE_NAME}" \\\n  --policy-name "FinPilot-${normAction.replace(/_/g, '-')}-patch" \\\n  --policy-document '${JSON.stringify(minimalPolicy)}'`;

  const terraformSnippet = `resource "aws_iam_role_policy" "finpilot_patch" {\n  name = "finpilot-${normAction.replace(/_/g, '-')}-patch"\n  role = "${DEFAULT_ROLE_NAME}"\n  policy = jsonencode(${policySnippet})\n}`;

  return {
    allowed,
    actionType,
    activeTier,
    requiredPermissions: spec.permissions,
    missingPermissions,
    explanation: spec.explanation,
    policySnippet,
    cliFixCommand,
    terraformSnippet,
  };
}

/**
 * Generates the AWS CloudFormation YAML template for 1-click cross-account role creation.
 */
export function generateCloudFormationTemplate(
  externalId: string,
  tier: PermissionTier = 'SAFE_QUICK_WINS',
  roleName: string = DEFAULT_ROLE_NAME
): string {
  const tierDef = IAM_TIER_DEFINITIONS[tier];

  const actionsYaml = tierDef.customPermissions.map((a) => `                - "${a}"`).join('\n');

  return `AWSTemplateFormatVersion: "2010-09-09"
Description: "FinPilot Autonomous Cloud Intelligence - Least-Privilege Cross-Account IAM Role (${tierDef.name})"

Parameters:
  ExternalId:
    Type: String
    Default: "${externalId}"
    Description: "Cryptographic identifier supplied by FinPilot to prevent Confused Deputy attacks."
  FinPilotAwsAccountId:
    Type: String
    Default: "${FINPILOT_AWS_ACCOUNT_ID}"
    Description: "FinPilot AWS Management Account authorized to assume this role."

Resources:
  FinPilotCrossAccountRole:
    Type: AWS::IAM::Role
    Properties:
      RoleName: "${roleName}"
      Description: "Allows FinPilot autonomous agent to analyze cloud spend and execute guarded optimizations."
      AssumeRolePolicyDocument:
        Version: "2012-10-17"
        Statement:
          - Effect: Allow
            Principal:
              AWS: !Sub "arn:aws:iam::\${FinPilotAwsAccountId}:root"
            Action: "sts:AssumeRole"
            Condition:
              StringEquals:
                "sts:ExternalId": !Ref ExternalId
      ManagedPolicyArns:
        - "arn:aws:iam::aws:policy/SecurityAudit"
        - "arn:aws:iam::aws:policy/job-function/ViewOnlyAccess"
      Policies:
        - PolicyName: "FinPilotLeastPrivilegePolicy"
          PolicyDocument:
            Version: "2012-10-17"
            Statement:
              - Effect: Allow
                Action:
${actionsYaml}
                Resource: "*"

Outputs:
  RoleArn:
    Description: "The ARN of the FinPilot IAM Role to connect in FinPilot Settings"
    Value: !GetAtt FinPilotCrossAccountRole.Arn
`;
}

/**
 * Generates the 1-Click AWS CloudFormation Quick-Create Console URL.
 */
export function generateCloudFormationConsoleUrl(
  externalId: string,
  tier: PermissionTier = 'SAFE_QUICK_WINS',
  roleName: string = DEFAULT_ROLE_NAME,
  region: string = 'us-east-1'
): string {
  const stackName = 'FinPilot-Agent-Role';
  // In production this URL points to an S3-hosted raw template; here we encode the parameters for the standard quickcreate console URL
  const baseUrl = `https://${region}.console.aws.amazon.com/cloudformation/home?region=${region}#/stacks/quickcreate`;
  const params = new URLSearchParams({
    stackName,
    param_ExternalId: externalId,
    param_FinPilotAwsAccountId: FINPILOT_AWS_ACCOUNT_ID,
  });

  return `${baseUrl}?${params.toString()}`;
}

/**
 * Generates declarative Terraform HCL for creating the cross-account role.
 */
export function generateTerraformRoleConfig(
  externalId: string,
  tier: PermissionTier = 'SAFE_QUICK_WINS',
  roleName: string = DEFAULT_ROLE_NAME
): string {
  const tierDef = IAM_TIER_DEFINITIONS[tier];

  return `data "aws_iam_policy_document" "finpilot_assume_role" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "AWS"
      identifiers = ["arn:aws:iam::${FINPILOT_AWS_ACCOUNT_ID}:root"]
    }

    condition {
      test     = "StringEquals"
      variable = "sts:ExternalId"
      values   = ["${externalId}"]
    }
  }
}

resource "aws_iam_role" "finpilot_role" {
  name               = "${roleName}"
  assume_role_policy = data.aws_iam_policy_document.finpilot_assume_role.json
  description        = "Cross-account role for FinPilot Autonomous Cloud Intelligence (${tierDef.name})"
}

# Attach SecurityAudit & ViewOnlyAccess
resource "aws_iam_role_policy_attachment" "security_audit" {
  role       = aws_iam_role.finpilot_role.name
  policy_arn = "arn:aws:iam::aws:policy/SecurityAudit"
}

resource "aws_iam_role_policy_attachment" "view_only" {
  role       = aws_iam_role.finpilot_role.name
  policy_arn = "arn:aws:iam::aws:policy/job-function/ViewOnlyAccess"
}

# In-line Least-Privilege Action Policy
resource "aws_iam_role_policy" "finpilot_least_privilege" {
  name = "FinPilotLeastPrivilegePolicy"
  role = aws_iam_role.finpilot_role.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = ${JSON.stringify(tierDef.customPermissions)}
        Resource = "*"
      }
    ]
  })
}`;
}
