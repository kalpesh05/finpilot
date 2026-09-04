import { TagRuleDefinition, TagCorrection } from './types';

export const ENTERPRISE_TAG_RULES: TagRuleDefinition[] = [
  {
    key: 'Environment',
    allowedValues: ['production', 'staging', 'development', 'sandbox'],
    description: 'Deployment lifecycle stage for blast radius & cost splitting',
    financialImpact: 'Maps directly to AWS Cost Categories for budget alerting',
  },
  {
    key: 'Owner',
    allowedValues: [
      'platform-eng',
      'data-team',
      'sre-leads',
      'security',
      'core-infra',
      'product-eng',
    ],
    description: 'Engineering team or lead responsible for resource cost',
    financialImpact: 'Enables chargeback / showback reports per department',
  },
  {
    key: 'Project',
    allowedValues: [
      'ecommerce-api',
      'checkout-service',
      'analytics-pipeline',
      'internal-auth',
      'data-warehouse',
    ],
    description: 'Business product or digital service initiative',
    financialImpact: 'Calculates Unit Economics and Gross Margin per product',
  },
  {
    key: 'CostCenter',
    allowedValues: ['CC-1042', 'CC-2088', 'CC-3015', 'CC-4099'],
    description: 'Corporate General Ledger accounting billing code',
    financialImpact: 'Required for GAAP cloud accounting reconciliation',
  },
];

export const MANDATORY_KEYS = ENTERPRISE_TAG_RULES.map((r) => r.key);

// Key alias normalization mapping
const KEY_ALIASES: Record<string, string> = {
  env: 'Environment',
  environment: 'Environment',
  stage: 'Environment',
  tier: 'Environment',
  owner: 'Owner',
  team: 'Owner',
  author: 'Owner',
  lead: 'Owner',
  project: 'Project',
  service: 'Project',
  application: 'Project',
  app: 'Project',
  costcenter: 'CostCenter',
  cost_center: 'CostCenter',
  'cost-center': 'CostCenter',
  cc: 'CostCenter',
};

// Value alias normalization mapping
const VALUE_ALIASES: Record<string, Record<string, string>> = {
  Environment: {
    prod: 'production',
    prd: 'production',
    live: 'production',
    production: 'production',
    stage: 'staging',
    stg: 'staging',
    staging: 'staging',
    dev: 'development',
    development: 'development',
    sandbox: 'sandbox',
    test: 'sandbox',
    qa: 'sandbox',
  },
  Owner: {
    platform: 'platform-eng',
    'platform-eng': 'platform-eng',
    data: 'data-team',
    'data-team': 'data-team',
    sre: 'sre-leads',
    'sre-leads': 'sre-leads',
    sec: 'security',
    security: 'security',
    infra: 'core-infra',
    'core-infra': 'core-infra',
    product: 'product-eng',
    'product-eng': 'product-eng',
  },
  CostCenter: {
    '1042': 'CC-1042',
    'cc-1042': 'CC-1042',
    '2088': 'CC-2088',
    'cc-2088': 'CC-2088',
    '3015': 'CC-3015',
    'cc-3015': 'CC-3015',
    '4099': 'CC-4099',
    'cc-4099': 'CC-4099',
  },
};

/**
 * Normalizes a key and value into canonical enterprise schema
 */
export function normalizeTag(
  rawKey: string,
  rawValue: string
): { canonicalKey: string; canonicalValue: string; wasCorrected: boolean; reason?: string } {
  const lowerKey = rawKey.trim().toLowerCase();
  const canonicalKey = KEY_ALIASES[lowerKey] || rawKey.trim();

  let canonicalValue = rawValue.trim();
  let wasCorrected = canonicalKey !== rawKey;
  let reason = wasCorrected ? `Corrected casing/alias '${rawKey}' to '${canonicalKey}'` : undefined;

  // Value normalization
  if (VALUE_ALIASES[canonicalKey]) {
    const valLower = canonicalValue.toLowerCase();
    const mappedVal = VALUE_ALIASES[canonicalKey][valLower];
    if (mappedVal && mappedVal !== canonicalValue) {
      wasCorrected = true;
      reason = reason
        ? `${reason} and standardized value '${canonicalValue}' to '${mappedVal}'`
        : `Standardized value '${canonicalValue}' to canonical '${mappedVal}'`;
      canonicalValue = mappedVal;
    }
  }

  return {
    canonicalKey,
    canonicalValue,
    wasCorrected,
    reason,
  };
}

/**
 * Validates a resource's tag dictionary against enterprise policies
 */
export function auditResourceTags(tags: Record<string, string>) {
  const currentTags: Record<string, string> = { ...tags };
  const normalizedTags: Record<string, string> = {};
  const corrections: TagCorrection[] = [];

  // First pass: normalize existing tags
  for (const [key, value] of Object.entries(currentTags)) {
    const norm = normalizeTag(key, value);
    normalizedTags[norm.canonicalKey] = norm.canonicalValue;
    if (norm.wasCorrected && norm.reason) {
      corrections.push({
        originalKey: key,
        originalValue: value,
        suggestedKey: norm.canonicalKey,
        suggestedValue: norm.canonicalValue,
        reason: norm.reason,
      });
    }
  }

  const missingTags: string[] = [];
  const invalidTags: { key: string; value: string; expected: string }[] = [];
  const suggestedTags: Record<string, string> = { ...normalizedTags };

  // Check mandatory keys
  for (const rule of ENTERPRISE_TAG_RULES) {
    const val = normalizedTags[rule.key];
    if (!val) {
      missingTags.push(rule.key);
      // provide default fallback
      if (rule.key === 'Environment') suggestedTags.Environment = 'production';
      if (rule.key === 'Owner') suggestedTags.Owner = 'platform-eng';
      if (rule.key === 'Project') suggestedTags.Project = 'ecommerce-api';
      if (rule.key === 'CostCenter') suggestedTags.CostCenter = 'CC-1042';
    } else {
      // Validate allowed values if constrained
      if (rule.allowedValues.length > 0 && !rule.allowedValues.includes(val)) {
        invalidTags.push({
          key: rule.key,
          value: val,
          expected: rule.allowedValues.join(', '),
        });
      }
    }
  }

  let complianceStatus: 'compliant' | 'missing_partial' | 'missing_all' | 'invalid_value';
  const totalMandatory = MANDATORY_KEYS.length;

  if (missingTags.length === totalMandatory) {
    complianceStatus = 'missing_all';
  } else if (missingTags.length > 0) {
    complianceStatus = 'missing_partial';
  } else if (invalidTags.length > 0) {
    complianceStatus = 'invalid_value';
  } else {
    complianceStatus = 'compliant';
  }

  return {
    complianceStatus,
    missingTags,
    invalidTags,
    suggestedTags,
    corrections,
  };
}
