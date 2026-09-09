/**
 * FinPilot Safe Automation Model & Risk Tier Classification
 * Defines formal safety levels, blast-radius rules, and auto-execution eligibility.
 */

export type RiskTier = 'TIER_0' | 'TIER_1' | 'TIER_2';

export interface RiskTierInfo {
  tier: RiskTier;
  levelNumber: 0 | 1 | 2;
  label: string;
  shortTag: string;
  colorClass: string;
  badgeBg: string;
  description: string;
  autoExecutable: boolean;
  requiresRollbackWindow: boolean;
  defaultRollbackWindowMinutes: number;
}

export const RISK_TIER_DEFINITIONS: Record<RiskTier, RiskTierInfo> = {
  TIER_0: {
    tier: 'TIER_0',
    levelNumber: 0,
    label: 'Tier 0 — Zero Risk (Fully Reversible / Non-Destructive)',
    shortTag: 'Tier 0: Safe',
    colorClass: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    description: 'Safe for automated cleanup: releasing unattached Elastic IPs, deleting orphaned snapshots, or removing unattached EBS volumes idle 14+ days.',
    autoExecutable: true,
    requiresRollbackWindow: false,
    defaultRollbackWindowMinutes: 0,
  },
  TIER_1: {
    tier: 'TIER_1',
    levelNumber: 1,
    label: 'Tier 1 — Low Risk (Online & Reversible with Rollback)',
    shortTag: 'Tier 1: Guarded',
    colorClass: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
    badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    description: 'Online modifications with zero downtime: gp2 ➔ gp3 volume conversions, non-prod rightsizing. Requires a 24h rollback window.',
    autoExecutable: true,
    requiresRollbackWindow: true,
    defaultRollbackWindowMinutes: 1440, // 24 hours
  },
  TIER_2: {
    tier: 'TIER_2',
    levelNumber: 2,
    label: 'Tier 2 — High Risk (Production / Destructive / Hard to Reverse)',
    shortTag: 'Tier 2: Recommend Only',
    colorClass: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description: 'Manual approval required: instance terminations, production database resizing, commitment purchases. NEVER auto-executed.',
    autoExecutable: false,
    requiresRollbackWindow: false,
    defaultRollbackWindowMinutes: 0,
  },
};

/**
 * Evaluates the safety tier for an action, enforcing production blast-radius overrides.
 */
export function classifyActionRisk(
  actionType: string,
  tags?: Record<string, string> | string[]
): RiskTierInfo {
  // Blast Radius Rule 1: Any production-tagged resource is strictly TIER_2
  let isProduction = false;
  if (tags) {
    if (Array.isArray(tags)) {
      isProduction = tags.some((t) => t.toLowerCase().includes('prod'));
    } else {
      isProduction = Object.entries(tags).some(
        ([k, v]) =>
          k.toLowerCase().includes('env') && v.toLowerCase().includes('prod')
      );
    }
  }

  if (isProduction) {
    return RISK_TIER_DEFINITIONS.TIER_2;
  }

  // Action Classification
  switch (actionType.toLowerCase()) {
    // TIER_0: Zero risk, unattached, safe to cleanup
    case 'release_idle_eip':
    case 'release_eip':
    case 'delete_orphan_ebs':
    case 'delete_unattached_snapshot':
    case 'abort_multipart_upload':
    case 'delete_stopped_instance_90d':
      return RISK_TIER_DEFINITIONS.TIER_0;

    // TIER_1: Online non-breaking modifications
    case 'modify_ebs_gp3':
    case 'upgrade_gp2_to_gp3':
    case 'downsize_dev_staging':
    case 'enable_s3_intelligent_tiering':
    case 'cleanup_noncurrent_versions':
      return RISK_TIER_DEFINITIONS.TIER_1;

    // TIER_2: Hard-to-reverse / destructive
    case 'terminate_instance':
    case 'terminate_ec2':
    case 'resize_rds':
    case 'delete_rds':
    case 'purchase_savings_plan':
    case 'drain_k8s_node':
    default:
      return RISK_TIER_DEFINITIONS.TIER_2;
  }
}

/**
 * Hard blast-radius safeguard limits per day per tenant
 */
export const BLAST_RADIUS_LIMITS = {
  maxAutoActionsPerDay: 5,
  maxDailyDollarsAtRisk: 250.0,
  minimumIdleDays: 14,
};
