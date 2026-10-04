export type TagComplianceStatus =
  | 'compliant'
  | 'missing_partial'
  | 'missing_all'
  | 'invalid_value';

export type MandatoryTagKey = 'Environment' | 'Owner' | 'Project' | 'CostCenter';

export interface TagRuleDefinition {
  key: string;
  allowedValues: string[];
  description: string;
  financialImpact: string;
}

export interface TagCorrection {
  originalKey: string;
  originalValue: string;
  suggestedKey: string;
  suggestedValue: string;
  reason: string;
}

export interface ResourceTagAudit {
  resourceId: string;
  resourceName: string;
  resourceType: 'ec2' | 'rds' | 's3' | 'ebs' | 'lambda' | 'nat_gateway';
  region: string;
  monthlyCostUsd: number;
  currentTags: Record<string, string>;
  complianceStatus: TagComplianceStatus;
  missingTags: string[];
  invalidTags: { key: string; value: string; expected: string }[];
  suggestedTags: Record<string, string>;
  corrections: TagCorrection[];
  cliCommand: string;
  terraformSnippet: string;
}

export interface TagEnforcementSummary {
  tenantId: string;
  scannedAt: string;
  totalResources: number;
  overallComplianceScorePercent: number;
  totalMonthlySpendUsd: number;
  unallocatedSpendUsd: number;
  compliantCount: number;
  nonCompliantCount: number;
  ghostResourcesCount: number;
  rules: TagRuleDefinition[];
  resources: ResourceTagAudit[];
  awsAccountId?: string;
  awsAccountName?: string;
}

export interface TerraformTagPatch {
  rootModuleDefaultTagsHcl: string;
  gitDiffPatch: string;
  bashCliScript: string;
}
