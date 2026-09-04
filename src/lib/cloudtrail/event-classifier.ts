import {
  CloudTrailAuditEvent,
  CloudTrailEventCategory,
  CloudTrailEventRisk,
  IamGuardrailPolicy,
} from './types';

export const FINOPS_IAM_GUARDRAILS: IamGuardrailPolicy[] = [
  {
    id: 'guard-deny-expensive-instances',
    title: 'Block Unauthorized Launch of Expensive EC2 & GPU Instances',
    category: 'cost_limiter',
    description: 'Denies ec2:RunInstances for expensive instance classes (> $1.00/hr, e.g. p4d, p3, g5, *.16xlarge, *.metal) unless tagged with FinOpsApproval=Approved.',
    policyDocumentJson: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyExpensiveInstanceTypesWithoutApproval",
      "Effect": "Deny",
      "Action": "ec2:RunInstances",
      "Resource": "arn:aws:ec2:*:*:instance/*",
      "Condition": {
        "StringLike": {
          "ec2:InstanceType": [
            "*.16xlarge",
            "*.24xlarge",
            "*.32xlarge",
            "*.metal",
            "p4d.*",
            "p3.*",
            "g5.*",
            "trn1.*"
          ]
        },
        "StringNotEqualsIfExists": {
          "aws:RequestTag/FinOpsApproval": "Approved"
        }
      }
    }
  ]
}`,
    terraformSnippet: `resource "aws_iam_policy" "deny_expensive_instances" {
  name        = "FinOpsDenyExpensiveInstanceTypes"
  description = "Deny launch of EC2/GPU instances exceeding $1.00/hr without explicit FinOps approval tag"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "DenyExpensiveInstanceTypes"
        Effect    = "Deny"
        Action    = "ec2:RunInstances"
        Resource  = "arn:aws:ec2:*:*:instance/*"
        Condition = {
          StringLike = {
            "ec2:InstanceType" = [
              "*.16xlarge", "*.24xlarge", "*.32xlarge", "*.metal",
              "p4d.*", "p3.*", "g5.*", "trn1.*"
            ]
          }
          StringNotEqualsIfExists = {
            "aws:RequestTag/FinOpsApproval" = "Approved"
          }
        }
      }
    ]
  })
}`,
  },
  {
    id: 'guard-lock-cost-alarms',
    title: 'Prevent Deletion or Tampering of FinOps CloudWatch Alarms',
    category: 'alarm_protection',
    description: 'Locks all CloudWatch alarms prefixed with "finops-" and AWS Budget caps, preventing accidental deletion or silencing during cost surges.',
    policyDocumentJson: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyDeletionOfFinOpsAlarms",
      "Effect": "Deny",
      "Action": [
        "cloudwatch:DeleteAlarms",
        "cloudwatch:DisableAlarmActions",
        "budgets:DeleteBudget"
      ],
      "Resource": [
        "arn:aws:cloudwatch:*:*:alarm:finops-*",
        "arn:aws:budgets::*:budget/*"
      ]
    }
  ]
}`,
    terraformSnippet: `resource "aws_iam_policy" "lock_finops_alarms" {
  name        = "FinOpsLockCostAlarms"
  description = "Prohibit deletion or disabling of finops-prefixed alarms and AWS budgets"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "LockFinOpsAlarms"
        Effect   = "Deny"
        Action   = [
          "cloudwatch:DeleteAlarms",
          "cloudwatch:DisableAlarmActions",
          "budgets:DeleteBudget"
        ]
        Resource = [
          "arn:aws:cloudwatch:*:*:alarm:finops-*",
          "arn:aws:budgets::*:budget/*"
        ]
      }
    ]
  })
}`,
  },
  {
    id: 'guard-enforce-cost-tags',
    title: 'Mandate Required FinOps Tags on Resource Creation',
    category: 'tag_enforcement',
    description: 'Requires Environment, Owner, and Project tags on all newly created EC2 instances, EBS volumes, and RDS databases.',
    policyDocumentJson: `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EnforceFinOpsTagsOnCreation",
      "Effect": "Deny",
      "Action": [
        "ec2:RunInstances",
        "ec2:CreateVolume",
        "rds:CreateDBInstance"
      ],
      "Resource": [
        "arn:aws:ec2:*:*:instance/*",
        "arn:aws:ec2:*:*:volume/*",
        "arn:aws:rds:*:*:db:*"
      ],
      "Condition": {
        "Null": {
          "aws:RequestTag/Environment": "true",
          "aws:RequestTag/Owner": "true"
        }
      }
    }
  ]
}`,
    terraformSnippet: `resource "aws_iam_policy" "enforce_cost_tags" {
  name        = "FinOpsEnforceMandatoryTags"
  description = "Block resource provisioning if Environment and Owner tags are missing"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "EnforceTags"
        Effect    = "Deny"
        Action    = [
          "ec2:RunInstances",
          "ec2:CreateVolume",
          "rds:CreateDBInstance"
        ]
        Resource  = [
          "arn:aws:ec2:*:*:instance/*",
          "arn:aws:ec2:*:*:volume/*",
          "arn:aws:rds:*:*:db:*"
        ]
        Condition = {
          Null = {
            "aws:RequestTag/Environment" = "true"
            "aws:RequestTag/Owner"       = "true"
          }
        }
      }
    ]
  })
}`,
  },
];

/**
 * Returns a high-fidelity catalog of FinOps and Security audit events
 */
export function getSampleCloudTrailEvents(): CloudTrailAuditEvent[] {
  const now = Date.now();

  return [
    {
      id: 'evt-ultra-gpu-1',
      eventId: '9c81a2e4-08d1-419b-a012-e81f9a24d001',
      eventTime: new Date(now - 15 * 60 * 1000).toISOString(), // 15 mins ago
      eventName: 'RunInstances',
      eventSource: 'ec2.amazonaws.com',
      username: 'research-ai-worker',
      userType: 'AssumedRole',
      sourceIpAddress: '198.51.100.42',
      awsRegion: 'us-east-1',
      category: 'expensive_resource_launch',
      riskLevel: 'critical',
      resourceName: 'i-0a81c2d9e48f01b (p4d.24xlarge)',
      resourceType: 'AWS::EC2::Instance',
      estimatedMonthlyCostImpactUsd: 23922.0, // $32.77/hr * 730
      description: 'Ultra-GPU instance (8x NVIDIA A100 40GB) provisioned without FinOpsApproval tag ($32.77/hr).',
      investigationCliCommand: 'aws ec2 describe-instances --instance-ids i-0a81c2d9e48f01b',
      remediationPolicySnippet: 'FINOPS_IAM_GUARDRAILS.guard-deny-expensive-instances',
      rawEventPayload: {
        instanceType: 'p4d.24xlarge',
        imageId: 'ami-0c7217cdde317cfec',
        keyName: 'ai-research-key',
        vpcId: 'vpc-091a2b3c4d5e',
      },
    },
    {
      id: 'evt-alarm-deleted-2',
      eventId: '8b70a1d3-07c0-408a-9011-d70e8a13c002',
      eventTime: new Date(now - 45 * 60 * 1000).toISOString(), // 45 mins ago
      eventName: 'DeleteAlarms',
      eventSource: 'monitoring.amazonaws.com',
      username: 'devops-intern-alex',
      userType: 'IAMUser',
      sourceIpAddress: '203.0.113.88',
      awsRegion: 'us-east-1',
      category: 'cost_guardrail_modified',
      riskLevel: 'critical',
      resourceName: 'finops-nat-gateway-runaway-egress',
      resourceType: 'AWS::CloudWatch::Alarm',
      estimatedMonthlyCostImpactUsd: 0.0,
      description: 'Critical spend protection alarm deleted directly via AWS Console, disabling runaway VPC fee notifications.',
      investigationCliCommand: 'aws cloudwatch describe-alarm-history --alarm-name finops-nat-gateway-runaway-egress',
      remediationPolicySnippet: 'FINOPS_IAM_GUARDRAILS.guard-lock-cost-alarms',
      rawEventPayload: {
        alarmNames: ['finops-nat-gateway-runaway-egress'],
      },
    },
    {
      id: 'evt-gpu-launch-3',
      eventId: '7a69a0c2-06b9-3979-8010-c69d7a02b003',
      eventTime: new Date(now - 2 * 3600 * 1000).toISOString(), // 2 hours ago
      eventName: 'RunInstances',
      eventSource: 'ec2.amazonaws.com',
      username: 'ml-engineer-kevin',
      userType: 'IAMUser',
      sourceIpAddress: '198.51.100.15',
      awsRegion: 'us-east-1',
      category: 'expensive_resource_launch',
      riskLevel: 'high',
      resourceName: '3x i-091b2c3d4e (g5.4xlarge)',
      resourceType: 'AWS::EC2::Instance',
      estimatedMonthlyCostImpactUsd: 3555.1, // 3x $1.624/hr * 730
      description: 'Batch of 3 NVIDIA A10G GPU instances launched for ad-hoc model fine-tuning ($4.87/hr combined).',
      investigationCliCommand: 'aws ec2 describe-instances --filters "Name=instance-type,Values=g5.4xlarge"',
      remediationPolicySnippet: 'FINOPS_IAM_GUARDRAILS.guard-deny-expensive-instances',
      rawEventPayload: {
        instanceCount: 3,
        instanceType: 'g5.4xlarge',
        launchTime: new Date(now - 2 * 3600 * 1000).toISOString(),
      },
    },
    {
      id: 'evt-admin-escalation-4',
      eventId: '6f589fb1-05a8-2868-7009-b58c69f1a004',
      eventTime: new Date(now - 5 * 3600 * 1000).toISOString(), // 5 hours ago
      eventName: 'AttachUserPolicy',
      eventSource: 'iam.amazonaws.com',
      username: 'dev-admin-priya',
      userType: 'IAMUser',
      sourceIpAddress: '192.0.2.77',
      awsRegion: 'us-east-1',
      category: 'security_privilege_escalation',
      riskLevel: 'critical',
      resourceName: 'temp-qa-user (AdministratorAccess)',
      resourceType: 'AWS::IAM::User',
      estimatedMonthlyCostImpactUsd: 0.0,
      description: 'Attached AdministratorAccess full-privilege managed policy to temporary contractor user.',
      investigationCliCommand: 'aws iam list-attached-user-policies --user-name temp-qa-user',
      rawEventPayload: {
        userName: 'temp-qa-user',
        policyArn: 'arn:aws:iam::aws:policy/AdministratorAccess',
      },
    },
    {
      id: 'evt-aurora-cluster-5',
      eventId: '5e478ea0-0497-1757-6008-a47b58e09005',
      eventTime: new Date(now - 9 * 3600 * 1000).toISOString(), // 9 hours ago
      eventName: 'CreateDBCluster',
      eventSource: 'rds.amazonaws.com',
      username: 'backend-lead-marcus',
      userType: 'IAMUser',
      sourceIpAddress: '198.51.100.99',
      awsRegion: 'us-east-1',
      category: 'expensive_resource_launch',
      riskLevel: 'high',
      resourceName: 'production-aurora-analytics-cluster',
      resourceType: 'AWS::RDS::DBCluster',
      estimatedMonthlyCostImpactUsd: 748.25,
      description: 'Multi-AZ Aurora PostgreSQL cluster provisioned with 2x db.r6g.2xlarge reader nodes ($1.025/hr).',
      investigationCliCommand: 'aws rds describe-db-clusters --db-cluster-identifier production-aurora-analytics-cluster',
      rawEventPayload: {
        engine: 'aurora-postgresql',
        allocatedStorage: 500,
        multiAZ: true,
      },
    },
    {
      id: 'evt-nat-gateway-6',
      eventId: '4d367d9f-0386-0646-5007-936a47df8006',
      eventTime: new Date(now - 14 * 3600 * 1000).toISOString(), // 14 hours ago
      eventName: 'CreateNatGateway',
      eventSource: 'ec2.amazonaws.com',
      username: 'infra-deployer-bot',
      userType: 'AssumedRole',
      sourceIpAddress: '54.210.12.3',
      awsRegion: 'us-east-1',
      category: 'expensive_resource_launch',
      riskLevel: 'medium',
      resourceName: 'nat-0a91b2c3d4e5f6g7h',
      resourceType: 'AWS::EC2::NatGateway',
      estimatedMonthlyCostImpactUsd: 32.85, // $0.045/hr baseline
      description: 'New NAT Gateway deployed in public subnet us-east-1a, incurring $0.045/hr baseline fee.',
      investigationCliCommand: 'aws ec2 describe-nat-gateways --nat-gateway-ids nat-0a91b2c3d4e5f6g7h',
      rawEventPayload: {
        subnetId: 'subnet-091a2b3c4',
        allocationId: 'eipalloc-0a12f94b8',
      },
    },
    {
      id: 'evt-terminate-instances-7',
      eventId: '3c256c8e-0275-9535-4006-825936ce7007',
      eventTime: new Date(now - 18 * 3600 * 1000).toISOString(), // 18 hours ago
      eventName: 'TerminateInstances',
      eventSource: 'ec2.amazonaws.com',
      username: 'jenkins-cleanup-worker',
      userType: 'AssumedRole',
      sourceIpAddress: '52.90.14.88',
      awsRegion: 'us-east-1',
      category: 'resource_termination',
      riskLevel: 'low',
      resourceName: '5x i-0a123b (m5.large Staging)',
      resourceType: 'AWS::EC2::Instance',
      estimatedMonthlyCostImpactUsd: -350.4, // -$0.096 * 5 * 730
      description: 'Routine automated pipeline tear-down terminated 5 idle staging compute nodes (-$350.40/mo).',
      investigationCliCommand: 'aws ec2 describe-instances --instance-ids i-0a123b4c5d6e7f8g9',
      rawEventPayload: {
        instanceIds: ['i-0a123b', 'i-0b234c', 'i-0c345d', 'i-0d456e', 'i-0e567f'],
      },
    },
    {
      id: 'evt-create-bucket-8',
      eventId: '2b145b7d-0164-8424-3005-714825bd6008',
      eventTime: new Date(now - 22 * 3600 * 1000).toISOString(), // 22 hours ago
      eventName: 'CreateBucket',
      eventSource: 's3.amazonaws.com',
      username: 'airflow-scheduler',
      userType: 'AssumedRole',
      sourceIpAddress: '10.0.4.12',
      awsRegion: 'us-east-1',
      category: 'routine_operation',
      riskLevel: 'low',
      resourceName: 'data-pipeline-temp-scratch-2026',
      resourceType: 'AWS::S3::Bucket',
      estimatedMonthlyCostImpactUsd: 5.0,
      description: 'Scheduled batch pipeline initialized ephemeral S3 bucket for nightly transform jobs.',
      investigationCliCommand: 'aws s3api get-bucket-location --bucket data-pipeline-temp-scratch-2026',
      rawEventPayload: {
        bucketName: 'data-pipeline-temp-scratch-2026',
      },
    },
  ];
}
