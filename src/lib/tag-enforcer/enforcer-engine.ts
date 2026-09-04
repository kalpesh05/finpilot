import {
  ResourceTagAudit,
  TagEnforcementSummary,
  TerraformTagPatch,
  TagComplianceStatus,
} from './types';
import { ENTERPRISE_TAG_RULES, MANDATORY_KEYS, auditResourceTags } from './tag-schema';

interface RawCloudResource {
  id: string;
  name: string;
  type: 'ec2' | 'rds' | 's3' | 'ebs' | 'lambda' | 'nat_gateway';
  region: string;
  monthlyCostUsd: number;
  tags: Record<string, string>;
}

const SAMPLE_RAW_RESOURCES: RawCloudResource[] = [
  {
    id: 'i-09f1a23847b2c5e01',
    name: 'checkout-worker-01',
    type: 'ec2',
    region: 'us-east-1',
    monthlyCostUsd: 138.7,
    tags: {
      env: 'prod',
      team: 'sre',
    },
  },
  {
    id: 'i-0418bc27f910a76e2',
    name: 'legacy-batch-runner',
    type: 'ec2',
    region: 'us-east-1',
    monthlyCostUsd: 248.2,
    tags: {},
  },
  {
    id: 'vol-0b78c91a45d02341e',
    name: 'pg-main-data-vol',
    type: 'ebs',
    region: 'us-east-1',
    monthlyCostUsd: 40.0,
    tags: {
      Project: 'checkout-service',
    },
  },
  {
    id: 'rds-prod-aurora-cluster-01',
    name: 'prod-aurora-cluster-01',
    type: 'rds',
    region: 'us-east-1',
    monthlyCostUsd: 730.0,
    tags: {
      Environment: 'production',
      Owner: 'data-team',
      Project: 'checkout-service',
      CostCenter: 'CC-1042',
    },
  },
  {
    id: 's3-corporate-data-lake-raw-east',
    name: 'corporate-data-lake-raw-east',
    type: 's3',
    region: 'us-east-1',
    monthlyCostUsd: 345.0,
    tags: {
      Environment: 'production',
      Owner: 'data-team',
      Project: 'data-warehouse',
    },
  },
  {
    id: 'lambda-order-webhook-processor',
    name: 'order-webhook-processor',
    type: 'lambda',
    region: 'us-east-1',
    monthlyCostUsd: 62.5,
    tags: {
      Environment: 'live', // normalized to production
      Owner: 'dev-team', // invalid value
      Project: 'ecommerce-api',
      CostCenter: 'CC-9999', // invalid value
    },
  },
  {
    id: 'nat-0ab7492c1840ef992',
    name: 'vpc-main-nat-gw-1',
    type: 'nat_gateway',
    region: 'us-east-1',
    monthlyCostUsd: 184.0,
    tags: {},
  },
  {
    id: 'i-078a1bc4903df25a1',
    name: 'api-gateway-core',
    type: 'ec2',
    region: 'us-east-1',
    monthlyCostUsd: 99.28,
    tags: {
      Environment: 'production',
      Owner: 'platform-eng',
      Project: 'ecommerce-api',
      CostCenter: 'CC-1042',
    },
  },
  {
    id: 'vol-0e54d762981bc901a',
    name: 'unattached-temp-scratch',
    type: 'ebs',
    region: 'us-east-1',
    monthlyCostUsd: 195.0,
    tags: {},
  },
  {
    id: 'rds-analytics-reporting-readreplica',
    name: 'analytics-reporting-readreplica',
    type: 'rds',
    region: 'us-east-1',
    monthlyCostUsd: 124.1,
    tags: {
      Environment: 'production',
      Owner: 'platform-eng',
    },
  },
];

/**
 * Builds AWS CLI command to apply suggested tags to a resource
 */
function buildCliTagCommand(
  resource: RawCloudResource,
  suggestedTags: Record<string, string>
): string {
  const pairs = Object.entries(suggestedTags)
    .map(([k, v]) => `Key=${k},Value=${v}`)
    .join(' ');

  switch (resource.type) {
    case 'ec2':
    case 'ebs':
    case 'nat_gateway':
      return `aws ec2 create-tags --resources ${resource.id} --tags ${pairs}`;
    case 'rds':
      return `aws rds add-tags-to-resource --resource-name arn:aws:rds:${resource.region}:123456789012:db:${resource.id} --tags ${pairs}`;
    case 's3': {
      const tagSet = Object.entries(suggestedTags)
        .map(([k, v]) => `{Key=${k},Value=${v}}`)
        .join(',');
      return `aws s3api put-bucket-tagging --bucket ${resource.id} --tagging 'TagSet=[${tagSet}]'`;
    }
    case 'lambda': {
      const lambdaPairs = Object.entries(suggestedTags)
        .map(([k, v]) => `${k}=${v}`)
        .join(',');
      return `aws lambda tag-resource --resource arn:aws:lambda:${resource.region}:123456789012:function:${resource.id} --tags ${lambdaPairs}`;
    }
    default:
      return `aws resourcegroupstaggingapi tag-resources --resource-arn-list ${resource.id} --tags ${pairs}`;
  }
}

/**
 * Builds Terraform snippet for resource tags
 */
function buildTerraformSnippet(
  resource: RawCloudResource,
  suggestedTags: Record<string, string>
): string {
  const tagLines = Object.entries(suggestedTags)
    .map(([k, v]) => `    ${k.padEnd(12)} = "${v}"`)
    .join('\n');

  return `tags = {\n${tagLines}\n  }`;
}

/**
 * Evaluates all resources and computes full tag governance statistics
 */
export function auditAllResources(
  rawResources: RawCloudResource[] = SAMPLE_RAW_RESOURCES
): TagEnforcementSummary {
  const audits: ResourceTagAudit[] = [];
  let totalMonthlySpendUsd = 0;
  let unallocatedSpendUsd = 0;
  let compliantCount = 0;
  let nonCompliantCount = 0;
  let ghostResourcesCount = 0;
  let totalMandatorySlots = 0;
  let compliantMandatorySlots = 0;

  for (const res of rawResources) {
    totalMonthlySpendUsd += res.monthlyCostUsd;
    const audit = auditResourceTags(res.tags);

    totalMandatorySlots += MANDATORY_KEYS.length;
    const compliantSlotsForRes = MANDATORY_KEYS.length - audit.missingTags.length - audit.invalidTags.length;
    compliantMandatorySlots += Math.max(0, compliantSlotsForRes);

    if (audit.complianceStatus === 'compliant') {
      compliantCount++;
    } else {
      nonCompliantCount++;
      // If resource is missing tags or has invalid values, its spend is unallocated / untracked in billing
      if (audit.complianceStatus === 'missing_all') {
        ghostResourcesCount++;
        unallocatedSpendUsd += res.monthlyCostUsd;
      } else {
        // Partial or invalid: proportional or total unallocated
        const missingFraction = (audit.missingTags.length + audit.invalidTags.length) / MANDATORY_KEYS.length;
        unallocatedSpendUsd += res.monthlyCostUsd * missingFraction;
      }
    }

    const cliCommand = buildCliTagCommand(res, audit.suggestedTags);
    const terraformSnippet = buildTerraformSnippet(res, audit.suggestedTags);

    audits.push({
      resourceId: res.id,
      resourceName: res.name,
      resourceType: res.type,
      region: res.region,
      monthlyCostUsd: Math.round(res.monthlyCostUsd * 100) / 100,
      currentTags: res.tags,
      complianceStatus: audit.complianceStatus,
      missingTags: audit.missingTags,
      invalidTags: audit.invalidTags,
      suggestedTags: audit.suggestedTags,
      corrections: audit.corrections,
      cliCommand,
      terraformSnippet,
    });
  }

  const overallComplianceScorePercent =
    totalMandatorySlots > 0
      ? Math.round((compliantMandatorySlots / totalMandatorySlots) * 100)
      : 100;

  return {
    tenantId: 'default-tenant',
    scannedAt: new Date().toISOString(),
    totalResources: audits.length,
    overallComplianceScorePercent,
    totalMonthlySpendUsd: Math.round(totalMonthlySpendUsd * 100) / 100,
    unallocatedSpendUsd: Math.round(unallocatedSpendUsd * 100) / 100,
    compliantCount,
    nonCompliantCount,
    ghostResourcesCount,
    rules: ENTERPRISE_TAG_RULES,
    resources: audits,
  };
}

/**
 * Generates Root Terraform Provider default_tags block, Git diff patch, and batch shell script
 */
export function generateRemediationPatches(
  audits: ResourceTagAudit[]
): TerraformTagPatch {
  const rootModuleDefaultTagsHcl = `provider "aws" {
  region = var.aws_region

  # Automated Cost Allocation Tag Governance
  # Enforces baseline FinOps metadata across all managed resources
  default_tags {
    tags = {
      Environment = var.environment
      Owner       = "platform-eng"
      Project     = "ecommerce-api"
      CostCenter  = "CC-1042"
      ManagedBy   = "Terraform"
      FinOpsAudit = "compliant"
    }
  }
}`;

  const gitDiffPatch = `diff --git a/terraform/providers.tf b/terraform/providers.tf
index 48a209b..c9210fe 100644
--- a/terraform/providers.tf
+++ b/terraform/providers.tf
@@ -4,4 +4,16 @@ provider "aws" {
   region = var.aws_region
+
+  default_tags {
+    tags = {
+      Environment = var.environment
+      Owner       = "platform-eng"
+      Project     = "ecommerce-api"
+      CostCenter  = "CC-1042"
+      ManagedBy   = "Terraform"
+      FinOpsAudit = "compliant"
+    }
+  }
 }
`;

  const nonCompliant = audits.filter((a) => a.complianceStatus !== 'compliant');
  const cliCommands = nonCompliant.map((a) => `# Remediate ${a.resourceType} ${a.resourceId} (${a.complianceStatus})\n${a.cliCommand}`);

  const bashCliScript = `#!/usr/bin/env bash
# ==============================================================================
# AWS Cost Allocation Tag Auto-Enforcement Batch Remediation Playbook
# Generated automatically by AWS Analyzer Tag Enforcer Bot
# Mode: Non-destructive metadata tagging
# ==============================================================================
set -euo pipefail

echo "==> Starting AWS Cost Allocation Tag Batch Remediation..."
echo "==> Remediating ${nonCompliant.length} non-compliant resources..."

${cliCommands.join('\n\n')}

echo "==> Successfully tagged all non-compliant resources."
echo "==> Cost allocation reports in AWS Cost Explorer will reflect changes within 24h."
`;

  return {
    rootModuleDefaultTagsHcl,
    gitDiffPatch,
    bashCliScript,
  };
}
