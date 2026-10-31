export type WorkspaceLens = 'my_footprint' | 'executive' | 'devops' | 'finops' | 'all';

export type FeaturePackId =
  | 'core'
  | 'devops_k8s'
  | 'database_storage'
  | 'governance_enterprise'
  | 'multicloud';

export type CommercialTier = 'starter' | 'growth' | 'enterprise';

export interface FeaturePackDefinition {
  id: FeaturePackId;
  name: string;
  badge: string;
  badgeColor: 'blue' | 'amber' | 'emerald' | 'rose' | 'indigo';
  description: string;
  tier: CommercialTier;
  monthlyPriceUsd: number;
  routes: string[];
  iconName: string;
}

export const PACK_DEFINITIONS: Record<FeaturePackId, FeaturePackDefinition> = {
  core: {
    id: 'core',
    name: 'Core FinOps & Anomaly Pack',
    badge: 'Essential',
    badgeColor: 'blue',
    description: 'Executive overview, statistical cost anomaly spike alerts, 1-click zombie cloud waste cleanup, and basic savings.',
    tier: 'starter',
    monthlyPriceUsd: 99,
    routes: ['/', '/cost-explorer', '/docs', '/anomalies', '/cleanup', '/savings-plans', '/connect', '/settings', '/pricing-radar'],
    iconName: 'LayoutDashboard',
  },
  devops_k8s: {
    id: 'devops_k8s',
    name: 'Kubernetes & DevOps Engineering Pack',
    badge: 'K8s & CI',
    badgeColor: 'indigo',
    description: 'EKS pod & namespace economics, Karpenter fleet headroom optimizer, IaC drift guard, and CI/CD PR troubleshooting.',
    tier: 'growth',
    monthlyPriceUsd: 299,
    routes: [
      '/architecture',
      '/kubernetes',
      '/k8s-autoscale',
      '/k8s-headroom',
      '/devops',
      '/cicd',
      '/iac',
      '/cloudwatch',
    ],
    iconName: 'Boxes',
  },
  database_storage: {
    id: 'database_storage',
    name: 'Database & Storage Optimization Pack',
    badge: 'DB & S3',
    badgeColor: 'emerald',
    description: 'RDS & DynamoDB tuner (io1 to gp3, dev Multi-AZ, dead GSIs), S3 Storage Lens with ghost MPU cleanup, and data egress radar.',
    tier: 'growth',
    monthlyPriceUsd: 299,
    routes: [
      '/database-tuner',
      '/rds-mysql',
      '/storage-lens',
      '/data-transfer',
      '/edge-optimizer',
    ],
    iconName: 'Database',
  },
  governance_enterprise: {
    id: 'governance_enterprise',
    name: 'Enterprise Governance & Chargeback Pack',
    badge: 'Enterprise',
    badgeColor: 'amber',
    description: 'OPA Rego Policy-as-Code engine, spend-proportional split chargeback, AWS Organizations tree, and team quotas showback.',
    tier: 'enterprise',
    monthlyPriceUsd: 799,
    routes: [
      '/governance',
      '/cost-categories',
      '/quotas',
      '/organizations',
      '/trusted-advisor',
      '/digest',
      '/billing',
      '/admin',
      '/reports',
      '/tag-enforcer',
    ],
    iconName: 'ShieldCheck',
  },
  multicloud: {
    id: 'multicloud',
    name: 'Multi-Cloud & TCO Migration Pack',
    badge: 'Cross-Cloud',
    badgeColor: 'rose',
    description: 'Unified cross-cloud spend monitoring across AWS, GCP, and Microsoft Azure with automated workload parity calculators.',
    tier: 'enterprise',
    monthlyPriceUsd: 799,
    routes: [
      '/multicloud',
      '/migration',
      '/resilience',
      '/alerts',
      '/health-events',
      '/cloudtrail',
    ],
    iconName: 'Cloud',
  },
};

export const LENS_ROUTES: Record<WorkspaceLens, string[]> = {
  my_footprint: [
    '/',
    '/cost-explorer',
    '/autopilot',
    '/copilot',
    '/services',
    '/anomalies',
    '/docs',
    '/connect',
    '/settings',
    '/billing',
    '/pricing-radar',
  ],
  executive: [
    '/',
    '/cost-explorer',
    '/autopilot',
    '/docs',
    '/forecast',
    '/unit-economics',
    '/quotas',
    '/reports',
    '/digest',
    '/billing',
    '/settings',
  ],
  devops: [
    '/',
    '/cost-explorer',
    '/autopilot',
    '/docs',
    '/copilot',
    '/architecture',
    '/kubernetes',
    '/k8s-autoscale',
    '/k8s-headroom',
    '/database-tuner',
    '/rds-mysql',
    '/storage-lens',
    '/serverless-tuner',
    '/cleanup',
    '/devops',
    '/iac',
    '/cicd',
    '/cloudwatch',
    '/pricing-radar',
    '/settings',
  ],
  finops: [
    '/',
    '/cost-explorer',
    '/autopilot',
    '/docs',
    '/services',
    '/tags',
    '/tag-enforcer',
    '/anomalies',
    '/savings-plans',
    '/sp-autopilot',
    '/unit-economics',
    '/data-transfer',
    '/forecast',
    '/serverless-tuner',
    '/cost-categories',
    '/organizations',
    '/governance',
    '/trusted-advisor',
    '/pricing-radar',
    '/settings',
  ],
  all: [
    '/',
    '/cost-explorer',
    '/autopilot',
    '/serverless-tuner',
    '/docs',
    '/copilot',
    '/multicloud',
    '/migration',
    '/services',
    '/tags',
    '/tag-enforcer',
    '/anomalies',
    '/savings-plans',
    '/sp-autopilot',
    '/unit-economics',
    '/data-transfer',
    '/pricing-radar',
    '/forecast',
    '/edge-optimizer',
    '/storage-lens',
    '/database-tuner',
    '/rds-mysql',
    '/architecture',
    '/kubernetes',
    '/k8s-autoscale',
    '/k8s-headroom',
    '/devops',
    '/cicd',
    '/iac',
    '/health-events',
    '/cloudwatch',
    '/cleanup',
    '/cloudtrail',
    '/resilience',
    '/alerts',
    '/trusted-advisor',
    '/organizations',
    '/cost-categories',
    '/quotas',
    '/governance',
    '/reports',
    '/digest',
    '/billing',
    '/connect',
    '/settings',
    '/admin',
  ],
};

export const LENS_DEFINITIONS: Record<
  WorkspaceLens,
  {
    label: string;
    shortLabel: string;
    description: string;
    emoji: string;
    badgeColor: 'blue' | 'amber' | 'emerald' | 'indigo';
    defaultToolCount: number;
  }
> = {
  my_footprint: {
    label: 'My Footprint (Connected Stack)',
    shortLabel: 'My Footprint',
    description: 'Only services actively running or incurring spend in your connected AWS account.',
    emoji: '⚡',
    badgeColor: 'emerald',
    defaultToolCount: 8,
  },
  executive: {
    label: 'Executive & C-Suite',
    shortLabel: 'Exec',
    description: 'High-level budget forecast, SaaS margins, board reporting, and digests.',
    emoji: '👔',
    badgeColor: 'blue',
    defaultToolCount: 7,
  },
  devops: {
    label: 'DevOps & Infrastructure',
    shortLabel: 'DevOps',
    description: 'Architecture, EKS pods, RDS/DynamoDB tuner, S3 lens, and IaC drift.',
    emoji: '🛠️',
    badgeColor: 'indigo',
    defaultToolCount: 13,
  },
  finops: {
    label: 'FinOps Specialist',
    shortLabel: 'FinOps',
    description: 'Commitments autopilot, tag hygiene, multi-account tree, and split chargebacks.',
    emoji: '💰',
    badgeColor: 'emerald',
    defaultToolCount: 14,
  },
  all: {
    label: 'All Features (Power User)',
    shortLabel: 'All',
    description: 'Complete 34-tool platform catalog with live keyword search.',
    emoji: '🌐',
    badgeColor: 'amber',
    defaultToolCount: 34,
  },
};

export function isRouteInLens(route: string, lens: WorkspaceLens, customFootprintRoutes?: string[]): boolean {
  if (lens === 'all') return true;
  if (lens === 'my_footprint' && customFootprintRoutes && customFootprintRoutes.length > 0) {
    return customFootprintRoutes.some((prefix) => route === prefix || (prefix !== '/' && route.startsWith(prefix)));
  }
  const allowed = LENS_ROUTES[lens];
  if (!allowed) return true;
  return allowed.some((prefix) => route === prefix || (prefix !== '/' && route.startsWith(prefix)));
}

export function isRouteInActivePacks(route: string, activePacks: FeaturePackId[]): boolean {
  // Core routes are always accessible
  if (PACK_DEFINITIONS.core.routes.some((r) => route === r || (r !== '/' && route.startsWith(r)))) {
    return true;
  }
  // Check if any active pack contains this route
  for (const packId of activePacks) {
    const pack = PACK_DEFINITIONS[packId];
    if (pack && pack.routes.some((r) => route === r || (r !== '/' && route.startsWith(r)))) {
      return true;
    }
  }
  // If route is not categorized in any non-core pack, default to allowed
  let inAnyNonCorePack = false;
  for (const [id, def] of Object.entries(PACK_DEFINITIONS)) {
    if (id === 'core') continue;
    if (def.routes.some((r) => route === r || (r !== '/' && route.startsWith(r)))) {
      inAnyNonCorePack = true;
      break;
    }
  }
  return !inAnyNonCorePack;
}
