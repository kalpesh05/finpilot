import {
  DataSourceMetadata,
  DataSourceType,
  EnvironmentType,
  DeliveryType,
} from './types';

export interface RouteRegistryEntry {
  endpoint: string;
  name: string;
  dataType: DataSourceType;
  environment: EnvironmentType;
  source: string;
  delivery: DeliveryType;
  details?: Record<string, any>;
}

/**
 * Central registry mapping all FinPilot routes and backend services to their
 * data classifications, origin infrastructure, and execution models.
 */
export const ROUTE_DATA_REGISTRY: Record<string, RouteRegistryEntry> = {
  // ─── Real AWS / SQLite DB Endpoints ──────────────────────────────────────────
  '/api/accounts': {
    endpoint: '/api/accounts',
    name: 'AWS Account Connections',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'SQLite (AwsConnection) + AWS STS',
    delivery: 'DB_SNAPSHOT',
    details: { table: 'AwsConnection', infrastructure: 'AWS IAM / STS' },
  },
  '/api/sync': {
    endpoint: '/api/sync',
    name: 'AWS Cost Explorer Sync',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'AWS Cost Explorer API (us-east-1)',
    delivery: 'LIVE',
    details: { service: 'ce:GetCostAndUsage', target: 'SQLite: CostDailySnapshot' },
  },
  '/api/tags': {
    endpoint: '/api/tags',
    name: 'AWS Cost Allocation Tags',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'SQLite (CostDailySnapshot tags) & AWS CE',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/cost-categories': {
    endpoint: '/api/cost-categories',
    name: 'Cost Categories & Allocation Rules',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'SQLite Database & Tag Enforcer Rules',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/auth': {
    endpoint: '/api/auth',
    name: 'User Authentication & Session',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (User / Session)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/users': {
    endpoint: '/api/users',
    name: 'Tenant Team Roster',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (User)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/branding': {
    endpoint: '/api/branding',
    name: 'Platform Branding Configuration',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (BrandingConfig)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/webhooks': {
    endpoint: '/api/webhooks',
    name: 'Alert Webhooks Configuration',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (WebhookConfig)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/connect': {
    endpoint: '/api/connect',
    name: 'AWS IAM Role Connection Handshake',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'AWS STS:AssumeRole',
    delivery: 'LIVE',
  },
  '/api/connect-direct': {
    endpoint: '/api/connect-direct',
    name: 'AWS IAM Direct Access Validation',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'AWS STS:GetCallerIdentity',
    delivery: 'LIVE',
  },
  '/api/verify': {
    endpoint: '/api/verify',
    name: 'AWS Credential Verification',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'AWS STS:GetCallerIdentity',
    delivery: 'LIVE',
  },
  '/api/disconnect': {
    endpoint: '/api/disconnect',
    name: 'AWS Account Disconnect',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (AwsConnection)',
    delivery: 'LIVE',
  },
  '/api/admin': {
    endpoint: '/api/admin',
    name: 'Admin Telemetry & Tenant Stats',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (Tenant, PlatformAuditLog)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/admin/operations': {
    endpoint: '/api/admin/operations',
    name: 'Admin Database Operations',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite Database Prune / Vaccum',
    delivery: 'LIVE',
  },
  '/api/admin/users': {
    endpoint: '/api/admin/users',
    name: 'User Directory & Role Management',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'Prisma User & Tenant Stores',
    delivery: 'LIVE',
  },
  '/api/admin/activity': {
    endpoint: '/api/admin/activity',
    name: 'User Activity & Audit Stream',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'PlatformAuditLog & User Activity Engine',
    delivery: 'LIVE',
  },
  '/api/alerts/config': {
    endpoint: '/api/alerts/config',
    name: 'Alert Notification Settings',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (Tenant settings)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/alerts/history': {
    endpoint: '/api/alerts/history',
    name: 'Alert Delivery Audit Log',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (AlertDeliveryLog)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/alerts/test': {
    endpoint: '/api/alerts/test',
    name: 'Live Webhook / Slack Test Dispatcher',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'Live Outbound HTTP Dispatcher',
    delivery: 'LIVE',
  },
  '/api/remediate': {
    endpoint: '/api/remediate',
    name: 'AWS Actionable Remediation',
    dataType: 'REAL',
    environment: 'DEVELOPMENT',
    source: 'AWS EC2/RDS API via Assumed Role',
    delivery: 'LIVE',
  },
  '/api/health': {
    endpoint: '/api/health',
    name: 'System Health Check Probe',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'System Runtime & Database Ping',
    delivery: 'LIVE',
  },

  // ─── Hardcoded / Dummy Data Endpoints ─────────────────────────────────────────
  '/api/unit-economics': {
    endpoint: '/api/unit-economics',
    name: 'FinOps Unit Economics & SaaS COGS',
    dataType: 'HARDCODED',
    environment: 'LOCAL',
    source: 'src/lib/unit-economics/cogs-engine.ts',
    delivery: 'STATIC_BUNDLE',
    details: {
      type: 'Static SaaS Tenant Profiles & MRR Baseline',
      note: 'Simulated customer revenue ($28.5k MRR) & hardcoded customer split',
    },
  },
  '/api/iac/samples': {
    endpoint: '/api/iac/samples',
    name: 'IaC Terraform Templates & Fixtures',
    dataType: 'FIXTURE',
    environment: 'LOCAL',
    source: 'src/lib/iac-samples/templates.ts',
    delivery: 'STATIC_BUNDLE',
  },
  '/api/cloudformation': {
    endpoint: '/api/cloudformation',
    name: 'CloudFormation Read-Only IAM Role Template',
    dataType: 'FIXTURE',
    environment: 'LOCAL',
    source: 'src/lib/aws/cloudformation-template.ts',
    delivery: 'STATIC_BUNDLE',
  },
  '/api/demo': {
    endpoint: '/api/demo',
    name: 'Demo Mode Dataset Switcher & Seeder',
    dataType: 'MOCK',
    environment: 'LOCAL',
    source: 'src/lib/aws/mock-provider.ts (seedDemoDataset)',
    delivery: 'LIVE',
    details: {
      note: 'Generates 30-day realistic mock AWS spend (~$14.3k/mo across 15 services)',
    },
  },

  // ─── Generated / Simulation / Algorithmic Endpoints ─────────────────────────
  '/api/database-tuner': {
    endpoint: '/api/database-tuner',
    name: 'RDS & DynamoDB Modernization Tuner',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/database-tuner/tuner-engine.ts',
    delivery: 'IN_MEMORY',
    details: {
      model: 'Heuristic What-If Database Cost Reduction Engine',
    },
  },
  '/api/rds-mysql': {
    endpoint: '/api/rds-mysql',
    name: 'Aurora & RDS MySQL DBA Studio & Query Optimizer',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/rds-mysql/mysql-engine.ts',
    delivery: 'IN_MEMORY',
    details: {
      model: 'Aurora Distributed Storage, Parameter Calculator & MySQL EXPLAIN Engine',
    },
  },
  '/api/forecast': {
    endpoint: '/api/forecast',
    name: 'Cost Forecast & Monte Carlo Projection',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/forecast/forecast-engine.ts',
    delivery: 'IN_MEMORY',
    details: {
      model: 'Linear Trend & Monte Carlo 95% Confidence Simulator',
    },
  },
  '/api/k8s-headroom': {
    endpoint: '/api/k8s-headroom',
    name: 'Kubernetes Headroom & Bin-Packing Analyzer',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/k8s-headroom/headroom-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/kubernetes/autoscale': {
    endpoint: '/api/kubernetes/autoscale',
    name: 'Kubernetes HPA & KEDA Recommender',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/kubernetes/autoscale-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/kubernetes': {
    endpoint: '/api/kubernetes',
    name: 'Kubernetes EKS Cost & Pod Allocation',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/kubernetes/k8s-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/edge-optimizer': {
    endpoint: '/api/edge-optimizer',
    name: 'CloudFront & Edge CDN Cache Optimizer',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/edge-optimizer/edge-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/data-transfer': {
    endpoint: '/api/data-transfer',
    name: 'Data Transfer & NAT Gateway Egress Matrix',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/data-transfer/transfer-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/resilience/audit': {
    endpoint: '/api/resilience/audit',
    name: 'Resilience & High Availability Audit',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/resilience/resilience-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/resilience/simulate': {
    endpoint: '/api/resilience/simulate',
    name: 'Chaos Engineering Outage Simulation',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/resilience/chaos-simulator.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/savings-plans': {
    endpoint: '/api/savings-plans',
    name: 'Savings Plans & Reserved Instance Modeler',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/savings-plans/sp-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/sp-autopilot': {
    endpoint: '/api/sp-autopilot',
    name: 'Savings Plan Commitment Autopilot',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/sp-autopilot/autopilot-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/storage-lens': {
    endpoint: '/api/storage-lens',
    name: 'S3 Storage Lens & Lifecycle Tiering',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/storage-lens/storage-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/migration': {
    endpoint: '/api/migration',
    name: 'Cloud Migration TCO & Wave Planner',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/migration/migration-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/multicloud': {
    endpoint: '/api/multicloud',
    name: 'AWS vs GCP vs Azure Price Arbitrage',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/multicloud/multicloud-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/cicd': {
    endpoint: '/api/cicd',
    name: 'CI/CD FinOps Cost Gate & Pull Request Check',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/cicd/cicd-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/copilot': {
    endpoint: '/api/copilot',
    name: 'FinPilot AI Copilot Recommendations',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/ai/copilot-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/topology': {
    endpoint: '/api/topology',
    name: 'AWS Infrastructure Graph Topology',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/aws/topology-engine.ts',
    delivery: 'IN_MEMORY',
  },

  // ─── Mixed Data Endpoints (Real Ingested + Algorithmic Heuristics) ───────────
  '/api/anomalies': {
    endpoint: '/api/anomalies',
    name: 'Cost Anomaly Detection Hunter',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'SQLite (CostDailySnapshot) + Anomaly Hunter Algorithmic Engine',
    delivery: 'DB_SNAPSHOT',
    details: {
      underlyingData: 'Real AWS daily spend snapshots in SQLite',
      algorithm: 'Z-score standard deviation anomaly detector',
    },
  },
  '/api/billing': {
    endpoint: '/api/billing',
    name: 'FinPilot SaaS Subscription & Invoicing',
    dataType: 'MIXED',
    environment: 'LOCAL',
    source: 'SQLite (Subscription) + Stripe Gateway Mock Tiers',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/cleanup': {
    endpoint: '/api/cleanup',
    name: 'Unattached EBS & Zombie Asset Cleaner',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'AWS EC2 DescribeVolumes / DB Snapshots',
    delivery: 'LIVE',
  },
  '/api/cloudtrail': {
    endpoint: '/api/cloudtrail',
    name: 'CloudTrail High-Cost API Mutation Tracker',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'AWS CloudTrail API / Synthetic Activity Stream',
    delivery: 'LIVE',
  },
  '/api/cloudwatch': {
    endpoint: '/api/cloudwatch',
    name: 'CloudWatch Alarms & Underutilized Assets',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'AWS CloudWatch API / Heuristic Threshold Model',
    delivery: 'LIVE',
  },
  '/api/digest': {
    endpoint: '/api/digest',
    name: 'Weekly FinOps & DevOps Digest Generator',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'SQLite Database + Markdown Digest Template Engine',
    delivery: 'LIVE',
  },
  '/api/health-events': {
    endpoint: '/api/health-events',
    name: 'AWS Health Dashboard Service Disruptions',
    dataType: 'MOCK',
    environment: 'LOCAL',
    source: 'src/lib/health-events/health-engine.ts',
    delivery: 'IN_MEMORY',
    details: {
      note: 'AWS Health API requires Business/Enterprise Support. Simulates regional disruption events for Basic accounts.',
    },
  },
  '/api/iac/drift': {
    endpoint: '/api/iac/drift',
    name: 'Terraform Infrastructure Drift Detection',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'SQLite (CloudDrift) & AWS Resource Scan',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/iac/scan': {
    endpoint: '/api/iac/scan',
    name: 'Infrastructure-as-Code Static Security & Cost Scan',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/iac/scanner-engine.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/organizations': {
    endpoint: '/api/organizations',
    name: 'AWS Organizations Multi-Account Fleet',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'AWS Organizations API / SQLite Fleet Cache',
    delivery: 'LIVE',
  },
  '/api/policies': {
    endpoint: '/api/policies',
    name: 'FinOps Governance Policies',
    dataType: 'REAL',
    environment: 'LOCAL',
    source: 'SQLite (FinOpsPolicy)',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/policies/evaluate': {
    endpoint: '/api/policies/evaluate',
    name: 'Policy Rule Compliance Evaluation',
    dataType: 'GENERATED',
    environment: 'LOCAL',
    source: 'src/lib/governance/policy-evaluator.ts',
    delivery: 'IN_MEMORY',
  },
  '/api/quotas': {
    endpoint: '/api/quotas',
    name: 'AWS Service Quotas & Limit Saturation',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'AWS Service Quotas API / Local Default Thresholds',
    delivery: 'LIVE',
  },
  '/api/reports': {
    endpoint: '/api/reports',
    name: 'Executive PDF & FinOps Board Pack Generator',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'SQLite Database + Executive Report Generator Engine',
    delivery: 'LIVE',
  },
  '/api/tag-enforcer': {
    endpoint: '/api/tag-enforcer',
    name: 'Tag Enforcement Compliance Engine',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'SQLite (CostDailySnapshot) + Tag Policy Engine',
    delivery: 'DB_SNAPSHOT',
  },
  '/api/trusted-advisor': {
    endpoint: '/api/trusted-advisor',
    name: 'AWS Trusted Advisor Recommendations',
    dataType: 'MIXED',
    environment: 'DEVELOPMENT',
    source: 'AWS Support API (Business tier) / Mock Advisor Fallback (Basic tier)',
    delivery: 'LIVE',
    details: {
      tierDependent: true,
      note: 'Basic tier accounts fall back to synthesized optimization checks',
    },
  },
};

/**
 * Resolves metadata for an endpoint or URL path.
 * If not registered explicitly, extracts heuristics based on path.
 */
export function lookupRouteDataSource(urlOrPath: string): DataSourceMetadata {
  let pathname = urlOrPath;
  try {
    if (urlOrPath.startsWith('http')) {
      pathname = new URL(urlOrPath).pathname;
    } else {
      pathname = urlOrPath.split('?')[0];
    }
  } catch {}

  const match = ROUTE_DATA_REGISTRY[pathname];
  if (match) {
    return {
      id: `${pathname}-${Date.now()}`,
      name: match.name,
      dataType: match.dataType,
      environment: match.environment,
      source: match.source,
      delivery: match.delivery,
      endpoint: pathname,
      timestamp: new Date().toISOString(),
      details: match.details,
    };
  }

  // Fallback heuristic for unknown endpoints
  const isApi = pathname.startsWith('/api/');
  return {
    id: `${pathname}-${Date.now()}`,
    name: pathname,
    dataType: isApi ? 'UNKNOWN' : 'REAL',
    environment: 'UNKNOWN',
    source: isApi ? 'Backend API (Unregistered)' : 'Client Page Route',
    delivery: 'LIVE',
    endpoint: pathname,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Computes overall page status from a collection of data source records.
 */
export function computeOverallStatus(sources: DataSourceMetadata[]): {
  overallStatus: DataSourceType;
  primaryEnvironment: EnvironmentType;
} {
  if (!sources || sources.length === 0) {
    return { overallStatus: 'UNKNOWN', primaryEnvironment: 'UNKNOWN' };
  }

  const types = new Set(sources.map((s) => s.dataType));
  const envs = new Set(sources.map((s) => s.environment));

  // Determine primary environment
  let primaryEnvironment: EnvironmentType = 'LOCAL';
  if (envs.has('PRODUCTION')) primaryEnvironment = 'PRODUCTION';
  else if (envs.has('STAGING')) primaryEnvironment = 'STAGING';
  else if (envs.has('DEVELOPMENT')) primaryEnvironment = 'DEVELOPMENT';
  else if (envs.has('LOCAL')) primaryEnvironment = 'LOCAL';
  else primaryEnvironment = 'UNKNOWN';

  // Single type
  if (types.size === 1) {
    const singleType = Array.from(types)[0];
    return { overallStatus: singleType, primaryEnvironment };
  }

  // Mixed type determination
  const hasReal = types.has('REAL');
  const hasSynthetic =
    types.has('MOCK') ||
    types.has('DUMMY') ||
    types.has('HARDCODED') ||
    types.has('FIXTURE') ||
    types.has('GENERATED');

  if (hasReal && hasSynthetic) {
    return { overallStatus: 'MIXED', primaryEnvironment };
  }

  if (types.has('HARDCODED') && !hasReal && !types.has('GENERATED')) {
    return { overallStatus: 'HARDCODED', primaryEnvironment };
  }

  if (types.has('MOCK') && !hasReal) {
    return { overallStatus: 'MOCK', primaryEnvironment };
  }

  if (types.has('GENERATED') && !hasReal) {
    return { overallStatus: 'GENERATED', primaryEnvironment };
  }

  return { overallStatus: 'MIXED', primaryEnvironment };
}
