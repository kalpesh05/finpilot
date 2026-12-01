'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Search,
  Compass,
  Code,
  Layers,
  ShieldCheck,
  Cpu,
  Zap,
  Cloud,
  Database,
  Boxes,
  FileText,
  Terminal,
  ExternalLink,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
  Filter,
  Sparkles,
  TrendingUp,
  Bot,
  Activity,
  Info,
  Lightbulb,
  Globe,
  Sliders,
  DollarSign,
  Lock,
  Tag,
  AlertTriangle,
  Coins,
  Network,
  Trash2,
  ShieldAlert,
  LineChart,
  Bell,
  Mail,
  CreditCard,
  FileCode,
  ArrowLeftRight,
  FolderTree,
  Award,
  KeyRound,
  Settings,
  Server,
  PlaneTakeoff,
  RefreshCw,
  GitPullRequest,
  Radio,
  Moon,
  HardDrive,
  SlidersHorizontal,
  MousePointerClick,
  Eye,
  X,
} from 'lucide-react';

// ─── Data Definitions ──────────────────────────────────────────────────────────

export interface RouteDoc {
  path: string;
  name: string;
  category: 'Core Platform' | 'Cost Intelligence' | 'Infrastructure & K8s' | 'Operations & Reliability' | 'Governance & Billing' | 'Public';
  lenses: ('executive' | 'devops' | 'finops')[];
  icon: React.ElementType;
  summary: string;
  whyNeeded: string;
  awsApis: string[];
  keyActions: string[];
  sourceFile: string;
  apiEndpoints: string[];
  previewImage?: string;
  badge?: string;
  badgeColor?: 'blue' | 'emerald' | 'indigo' | 'amber' | 'rose';
}

const ALL_ROUTES: RouteDoc[] = [
  // ─── Core Platform ───
  {
    path: '/',
    name: 'Executive & Operational Dashboard',
    category: 'Core Platform',
    lenses: ['executive', 'devops', 'finops'],
    icon: Sparkles,
    badge: 'Hub',
    badgeColor: 'blue',
    summary: 'The central cockpit of FinPilot. Displays the 30-day cloud burn rate, top 15 cost-driving services, budget consumption gauge, month-end forecast, and the Daily Action Center.',
    whyNeeded: 'Prevents bill shock by giving leadership and engineers an instant 60-second summary of spend velocity and top 3 high-ROI actions to take today.',
    awsApis: ['ce:GetCostAndUsage', 'ce:GetCostForecast', 'budgets:DescribeBudgets'],
    keyActions: ['View 30-day spend trajectory', 'Review top 3 daily high-priority fixes', 'Inspect service distribution', '1-Click Executive PDF generation'],
    sourceFile: 'src/app/page.tsx',
    apiEndpoints: ['/api/cron/sync-and-alert', '/api/accounts', '/api/anomalies', '/api/copilot'],
    previewImage: '/docs/overview.png',
  },
  {
    path: '/autopilot',
    name: 'Autopilot Action Center',
    category: 'Core Platform',
    lenses: ['devops', 'finops', 'executive'],
    icon: Zap,
    badge: '1-Click',
    badgeColor: 'emerald',
    summary: 'Centralized 1-click remediation hub grouping verified savings actions into Safe Wins, Modernization, and Data Tiering buckets with IAM permission tier checks and production safety confirmations.',
    whyNeeded: 'Eliminates manual console clicking and ticket backlogs by letting teams execute zero-downtime AWS optimizations (or batch-run safe quick wins) with built-in blast-radius guardrails.',
    awsApis: ['EC2 ModifyVolume', 'EC2 ReleaseAddress', 'S3 PutBucketLifecycleConfiguration', 'IAM SimulatePrincipalPolicy'],
    keyActions: ['Filter actions by Safe Wins, Modernization, or Data Tiering', 'Run 1-click or batch safe remediations', 'Verify IAM Permission Tier readiness', 'Confirm production safety checks before critical changes'],
    sourceFile: 'src/app/autopilot/page.tsx',
    apiEndpoints: ['/api/autopilot-center', '/api/remediate'],
    previewImage: '/docs/autopilot.png',
  },
  {
    path: '/copilot',
    name: 'AI FinOps & DevOps Copilot',
    category: 'Core Platform',
    lenses: ['devops', 'finops'],
    icon: Bot,
    badge: 'AI',
    badgeColor: 'indigo',
    summary: 'An autonomous conversational AI assistant with live access to cloud telemetry. Answers complex billing questions, diagnoses spikes, and outputs ready-to-merge Terraform/CLI code.',
    whyNeeded: 'Engineers spend hours deciphering cryptic AWS bills and searching StackOverflow for Terraform syntax. The Copilot solves it in seconds.',
    awsApis: ['Cost Explorer telemetry', 'Compute Optimizer DB', 'Local Prisma cache'],
    keyActions: ['Ask natural-language cost questions', 'Generate copyable Terraform patches', 'Request instant root-cause analysis for anomalies', 'Explain complex metrics in plain English'],
    sourceFile: 'src/app/copilot/page.tsx',
    apiEndpoints: ['/api/copilot'],
    previewImage: '/docs/copilot.png',
  },
  {
    path: '/docs',
    name: 'Platform Documentation & Route Guide',
    category: 'Core Platform',
    lenses: ['executive', 'devops', 'finops'],
    icon: BookOpen,
    badge: 'Guide',
    badgeColor: 'blue',
    summary: 'Comprehensive interactive directory explaining every single route, backend API, persona lens, and architecture concept in FinPilot.',
    whyNeeded: 'Ensures developers, founders, and new team members never feel lost. Clarifies how the platform simplifies FinOps and DevOps.',
    awsApis: ['In-app documentation & schema definitions'],
    keyActions: ['Search routes by keyword or category', 'Filter by persona lens', 'Inspect code file locations & API mappings', 'Understand core architecture'],
    sourceFile: 'src/app/docs/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/multicloud',
    name: 'Multi-Cloud Spend Hub',
    category: 'Core Platform',
    lenses: ['executive', 'finops'],
    icon: Cloud,
    badge: 'Multi-Cloud',
    badgeColor: 'rose',
    summary: 'Consolidates cloud billing across AWS, Google Cloud (GCP), and Microsoft Azure into a normalized currency and taxonomy ledger.',
    whyNeeded: 'Companies running workloads across multiple clouds usually have fragmented visibility. This hub unifies cross-cloud totals and parity benchmarks.',
    awsApis: ['AWS Cost Explorer', 'GCP Cloud Billing API', 'Azure Cost Management'],
    keyActions: ['Compare spend across AWS, GCP, Azure', 'Analyze cross-cloud instance parity', 'Simulate workload rebalancing between providers'],
    sourceFile: 'src/app/multicloud/page.tsx',
    apiEndpoints: ['/api/multicloud'],
  },
  {
    path: '/migration',
    name: 'Migration & TCO Parity Calculator',
    category: 'Core Platform',
    lenses: ['executive', 'devops'],
    icon: ArrowLeftRight,
    summary: 'Total Cost of Ownership (TCO) calculator simulating migrations from on-premise data centers or between clouds (AWS vs GCP vs Azure).',
    whyNeeded: 'Architects evaluating cloud migrations need realistic 3-year TCO models factoring in reserved compute, storage tiers, and egress charges.',
    awsApis: ['AWS Pricing API', 'Compute Optimizer benchmarks'],
    keyActions: ['Model server-to-instance migration', 'Simulate 1-yr & 3-yr TCO savings', 'Calculate break-even timeline for lift-and-shift'],
    sourceFile: 'src/app/migration/page.tsx',
    apiEndpoints: ['/api/migration'],
  },

  // ─── Cost Intelligence ───
  {
    path: '/cost-explorer',
    name: 'AWS Service Cost Explorer',
    category: 'Cost Intelligence',
    lenses: ['finops', 'executive', 'devops'],
    icon: LineChart,
    badge: 'Timeline',
    badgeColor: 'blue',
    summary: 'Interactive service-by-service cost timeline supporting 7D, 14D, 30D, 60D, 90D, MTD, and custom date ranges with daily, weekly, and monthly granularity.',
    whyNeeded: 'Gives teams fast, drill-down visibility into how each AWS service trends over time without waiting on slow AWS Cost Explorer UI queries.',
    awsApis: ['ce:GetCostAndUsage (Daily/Weekly/Monthly)'],
    keyActions: ['Switch between 7D–90D and custom date windows', 'Toggle daily, weekly, and monthly granularity', 'Compare service spend deltas over time'],
    sourceFile: 'src/app/cost-explorer/page.tsx',
    apiEndpoints: ['/api/accounts', '/api/sync'],
    previewImage: '/docs/cost-explorer.png',
  },
  {
    path: '/pricing-radar',
    name: 'AWS Pricing Radar & Doc Traps',
    category: 'Cost Intelligence',
    lenses: ['finops', 'devops'],
    icon: BookOpen,
    badge: 'Fine-Print',
    badgeColor: 'amber',
    summary: 'Scans your AWS footprint against hidden pricing fine-print traps (IPv4 public address fees, NAT Gateway processing, S3 transition fees, CloudWatch log ingestion) and includes an interactive cost simulator.',
    whyNeeded: 'AWS documentation hides costly per-GB, per-IP, and per-transition charges in fine print. Pricing Radar surfaces active exposure and lets you model pricing changes before they hit your bill.',
    awsApis: ['AWS Price List API', 'EC2/VPC/S3/CloudWatch usage telemetry'],
    keyActions: ['Audit active account pricing trap exposures', 'Browse AWS service pricing fine-print catalog', 'Extract traps from any AWS pricing doc URL', 'Simulate IPv4, NAT, S3, and CloudWatch cost impact'],
    sourceFile: 'src/app/pricing-radar/page.tsx',
    apiEndpoints: ['/api/pricing-radar'],
  },
  {
    path: '/elasticache-tuner',
    name: 'Amazon ElastiCache Performance & Cost Tuner',
    category: 'Cost Intelligence',
    lenses: ['devops', 'finops'],
    icon: HardDrive,
    badge: 'Redis',
    badgeColor: 'emerald',
    summary: 'Analyzes Redis and Memcached clusters for over-provisioned nodes, Graviton cache instance upgrades, idle clusters, and eviction/hit-rate efficiency.',
    whyNeeded: 'In-memory cache nodes run 24/7 and are frequently over-sized. Right-sizing and moving to Graviton nodes cuts ElastiCache spend without hurting latency.',
    awsApis: ['elasticache:DescribeCacheClusters', 'cloudwatch:GetMetricStatistics'],
    keyActions: ['Inspect Redis/Memcached cluster utilization', 'Identify Graviton node upgrade savings', 'Apply right-sizing and TTL/eviction recommendations'],
    sourceFile: 'src/app/elasticache-tuner/page.tsx',
    apiEndpoints: ['/api/elasticache-tuner'],
  },
  {
    path: '/opensearch-tuner',
    name: 'Amazon OpenSearch Performance & Cost Tuner',
    category: 'Cost Intelligence',
    lenses: ['devops', 'finops'],
    icon: Search,
    badge: 'Warm',
    badgeColor: 'amber',
    summary: 'Evaluates OpenSearch domains for UltraWarm/Cold storage tiering, over-provisioned data nodes, master node sizing, and shard/index lifecycle optimization.',
    whyNeeded: 'Hot EBS storage for aging logs in OpenSearch is expensive. Moving older indices to UltraWarm and tuning node types reduces domain spend dramatically.',
    awsApis: ['opensearch:DescribeDomains', 'cloudwatch:GetMetricStatistics'],
    keyActions: ['Audit OpenSearch domain node & storage costs', 'Simulate UltraWarm/Cold index tiering', 'Optimize shard allocation and Graviton instances'],
    sourceFile: 'src/app/opensearch-tuner/page.tsx',
    apiEndpoints: ['/api/opensearch-tuner'],
  },
  {
    path: '/serverless-tuner',
    name: 'AWS Lambda & Serverless Cost Tuner',
    category: 'Cost Intelligence',
    lenses: ['devops', 'finops'],
    icon: Zap,
    badge: 'Lambda',
    badgeColor: 'indigo',
    summary: 'Inspects AWS Lambda functions for memory over-allocation, ARM64 (Graviton2) migration readiness, cold-start duration, and provisioned concurrency waste.',
    whyNeeded: 'Lambda bills scale with GB-seconds. Tuning memory allocation and switching to ARM64 lowers per-invocation cost by up to 34% while often speeding up execution.',
    awsApis: ['lambda:ListFunctions', 'cloudwatch:GetMetricStatistics'],
    keyActions: ['Detect over-allocated Lambda memory', 'Identify ARM64 runtime upgrade candidates', 'Audit provisioned concurrency and invocation spikes'],
    sourceFile: 'src/app/serverless-tuner/page.tsx',
    apiEndpoints: ['/api/serverless-tuner'],
  },
  {
    path: '/services',
    name: 'Services Spend & Top Cost Drivers',
    category: 'Cost Intelligence',
    lenses: ['finops', 'devops', 'executive'],
    icon: Layers,
    summary: 'Detailed portfolio view of all active AWS services, ranked by monthly spend with percentage breakdowns and Month-over-Month growth deltas.',
    whyNeeded: 'Quickly shows where the top 80% of your cloud bill is originating and links directly into microscopic service deep-analyzers.',
    awsApis: ['ce:GetCostAndUsage (GroupBy: SERVICE)'],
    keyActions: ['Sort services by spend & growth velocity', 'Filter by 7, 30, or 90 day windows', 'Drill down into deep service analyzer pages'],
    sourceFile: 'src/app/services/page.tsx',
    apiEndpoints: ['/api/sync'],
  },
  {
    path: '/services/[serviceKey]',
    name: 'Deep Service Analyzer (10 Core Services)',
    category: 'Cost Intelligence',
    lenses: ['devops', 'finops'],
    icon: Server,
    badge: 'Deep Dive',
    badgeColor: 'emerald',
    summary: 'Microscopic inspection into sub-line-item usage ("tiny details") for core AWS services: CloudFront, Route 53, S3, EC2, RDS, VPC, Lambda, CloudWatch, DynamoDB, EBS.',
    whyNeeded: 'High-level service bills hide microscopic leaks (e.g. S3 versioning fees, DynamoDB unused GSIs, NAT Gateway cross-AZ data). This page uncovers them.',
    awsApis: ['ce:GetCostAndUsage (Dimension/UsageType)', 'cloudwatch:GetMetricData'],
    keyActions: ['Inspect microscopic usage types', 'Run service-specific optimization playbooks', 'Copy targeted Terraform patches'],
    sourceFile: 'src/app/services/[serviceKey]/page.tsx',
    apiEndpoints: ['/api/database-tuner', '/api/storage-lens', '/api/data-transfer'],
  },
  {
    path: '/tags',
    name: 'Tag Allocation & Spend Attribution',
    category: 'Cost Intelligence',
    lenses: ['finops', 'executive'],
    icon: Tag,
    summary: 'Attribution engine grouping cloud spend by business tags (Environment, Project, Team, Owner). Computes an overall Tagging Health Score (e.g. 71% Tagged).',
    whyNeeded: 'Finance cannot do chargeback without proper tagging. This page reveals untagged "ghost infrastructure" draining budgets.',
    awsApis: ['ce:GetCostAndUsage (GroupBy: TAG)', 'ce:GetDimensionValues'],
    keyActions: ['Audit tagged vs untagged dollar ratios', 'Review team-by-team cost allocation', 'Export untagged resource lists for cleanup'],
    sourceFile: 'src/app/tags/page.tsx',
    apiEndpoints: ['/api/tags'],
  },
  {
    path: '/tag-enforcer',
    name: 'Tag Enforcer & PR Bot',
    category: 'Cost Intelligence',
    lenses: ['devops', 'finops'],
    icon: Tag,
    badge: 'PR Bot',
    badgeColor: 'indigo',
    summary: 'Automated CI/CD bot and remediation tool that scans Terraform files for missing mandatory tags and generates GitHub pull request fixes.',
    whyNeeded: 'Tagging rules on wikis get ignored by busy developers. This bot enforces tags automatically right at pull request review time.',
    awsApis: ['Local AST Scanner', 'GitHub API / CI Bot Webhooks'],
    keyActions: ['Scan Terraform code for missing tags', '1-Click generate auto-tagging PR', 'Set mandatory tagging policies (Env, Owner, CostCenter)'],
    sourceFile: 'src/app/tag-enforcer/page.tsx',
    apiEndpoints: ['/api/tag-enforcer'],
  },
  {
    path: '/anomalies',
    name: 'Cost Anomaly Hunter (Z-Score)',
    category: 'Cost Intelligence',
    lenses: ['finops', 'devops', 'executive'],
    icon: AlertTriangle,
    badge: 'Z-Score',
    badgeColor: 'rose',
    summary: 'Statistical Z-score anomaly detector flagging spend deviations >2.0σ from the 30-day baseline. Shows root cause postmortems and projected financial impact.',
    whyNeeded: 'Runaway batch jobs, memory leaks, or DDoS traffic can quietly burn thousands in hours. Anomaly Hunter alerts before the monthly bill arrives.',
    awsApis: ['ce:GetAnomalies', 'ce:GetCostAndUsageWithResources'],
    keyActions: ['Inspect statistical confidence intervals', 'View incident root-cause explanations', 'Correlate spikes with deploy events or actors'],
    sourceFile: 'src/app/anomalies/page.tsx',
    apiEndpoints: ['/api/anomalies'],
    previewImage: '/docs/anomalies.png',
  },
  {
    path: '/savings-plans',
    name: 'Savings Plans & Reserved Instances Simulator',
    category: 'Cost Intelligence',
    lenses: ['finops', 'executive'],
    icon: Coins,
    summary: 'Analyzes 30-day compute baseline usage and simulates 1-year and 3-year Compute & EC2 Savings Plans / RDS RIs (28%-52% discount) with break-even timelines.',
    whyNeeded: 'Manual Savings Plan math in spreadsheets is intimidating and risky. This simulator calculates exact hourly commitments and projected net savings.',
    awsApis: ['ce:GetSavingsPlansPurchaseRecommendation', 'ce:GetReservationPurchaseRecommendation'],
    keyActions: ['Simulate No Upfront vs Partial Upfront commitments', 'View break-even payback month', 'Review under-commitment risk analysis'],
    sourceFile: 'src/app/savings-plans/page.tsx',
    apiEndpoints: ['/api/savings-plans'],
  },
  {
    path: '/sp-autopilot',
    name: 'Savings Plans Autopilot',
    category: 'Cost Intelligence',
    lenses: ['finops'],
    icon: Coins,
    badge: 'Autopilot',
    badgeColor: 'amber',
    summary: 'Autonomous commitment manager that monitors baseline compute curves, adjusts commitment boundaries, and recommends micro-purchases.',
    whyNeeded: 'Dynamic startup workloads make 3-year commitments risky. Autopilot uses conservative stepped micro-commitments to prevent lock-in waste.',
    awsApis: ['ce:GetSavingsPlansUtilization', 'ce:GetSavingsPlansCoverage'],
    keyActions: ['Review coverage health scores', 'Check recommended hourly micro-commitments', 'Simulate worst-case traffic drop scenarios'],
    sourceFile: 'src/app/sp-autopilot/page.tsx',
    apiEndpoints: ['/api/sp-autopilot'],
  },
  {
    path: '/unit-economics',
    name: 'Unit Economics & SaaS Gross Margins',
    category: 'Cost Intelligence',
    lenses: ['executive', 'finops'],
    icon: LineChart,
    badge: 'SaaS COGS',
    badgeColor: 'emerald',
    summary: 'Maps raw AWS infrastructure costs directly to business KPIs: Cost per Daily Active User (DAU), Cost per API Request, Cost per Tenant, and Gross Margin %.',
    whyNeeded: 'Raw AWS bills mean nothing to CFOs and investors without unit metrics. This proves whether engineering scale is becoming more or less profitable.',
    awsApis: ['Cost Explorer data merged with tenant metrics DB'],
    keyActions: ['Track Cost per Active User over time', 'Identify unprofitable enterprise tenants', 'Monitor cloud Gross Margin % targets'],
    sourceFile: 'src/app/unit-economics/page.tsx',
    apiEndpoints: ['/api/unit-economics'],
  },
  {
    path: '/data-transfer',
    name: 'Data Transfer Radar & Egress Optimizer',
    category: 'Cost Intelligence',
    lenses: ['devops', 'finops'],
    icon: ArrowLeftRight,
    badge: 'Egress',
    badgeColor: 'blue',
    summary: 'Visualizes and audits inter-region, cross-AZ, and internet egress charges. Pinpoints expensive NAT Gateways and un-cached outbound traffic.',
    whyNeeded: 'Data egress is one of AWS\'s highest margin traps. Developers frequently send traffic through public NAT Gateways instead of free VPC endpoints.',
    awsApis: ['ce:GetCostAndUsage (UsageType: DataTransfer)'],
    keyActions: ['Inspect cross-AZ traffic volume', 'Generate VPC Gateway Endpoint Terraform', 'Audit S3 to EC2 inter-region transfers'],
    sourceFile: 'src/app/data-transfer/page.tsx',
    apiEndpoints: ['/api/data-transfer'],
  },
  {
    path: '/forecast',
    name: 'Monte Carlo Budget Forecast',
    category: 'Cost Intelligence',
    lenses: ['executive', 'finops'],
    icon: TrendingUp,
    badge: 'Monte Carlo',
    badgeColor: 'blue',
    summary: 'Runs a 1,000-iteration Monte Carlo simulation predicting month-end spend distribution across P50, P80, and P95 confidence intervals.',
    whyNeeded: 'Simple linear projections fail when traffic fluctuates. Monte Carlo modeling incorporates historical variance to give realistic budget overrun odds.',
    awsApis: ['ce:GetCostAndUsage (Daily historical variance)'],
    keyActions: ['View P50, P80, and P95 month-end outcomes', 'Check probability of breaching budget limit', 'Adjust growth variance parameters'],
    sourceFile: 'src/app/forecast/page.tsx',
    apiEndpoints: ['/api/forecast'],
  },
  {
    path: '/edge-optimizer',
    name: 'Edge & Latency Optimizer (CloudFront/DNS)',
    category: 'Cost Intelligence',
    lenses: ['devops'],
    icon: Globe,
    badge: 'Anycast',
    badgeColor: 'blue',
    summary: 'Analyzes CloudFront CDN cache hit ratios, origin shield health, Route 53 DNS query costs, and global edge delivery spend to balance latency and costs.',
    whyNeeded: 'Poor CDN cache configuration forces requests back to expensive EC2/S3 origins, doubling both latency and AWS data transfer fees.',
    awsApis: ['cloudwatch:GetMetricData (CloudFront HitRate)'],
    keyActions: ['Inspect cache hit ratio vs origin fetches', 'Generate CloudFront Cache-Control policy', 'Tune Route 53 health-check query frequencies'],
    sourceFile: 'src/app/edge-optimizer/page.tsx',
    apiEndpoints: ['/api/edge-optimizer'],
  },
  {
    path: '/storage-lens',
    name: 'S3 Storage Lens & MPU Purger',
    category: 'Cost Intelligence',
    lenses: ['devops', 'finops'],
    icon: Database,
    badge: 'Lifecycle',
    badgeColor: 'amber',
    summary: 'Deep S3 bucket analyzer: flags non-current version bloat, missing lifecycle rules, and incomplete multipart uploads (MPUs) charging phantom fees.',
    whyNeeded: 'Failed S3 uploads leave hidden chunks (MPUs) that never expire and bill you silently forever. Storage Lens identifies and purges them safely.',
    awsApis: ['s3:ListBuckets', 's3:GetBucketLifecycleConfiguration'],
    keyActions: ['Detect incomplete multipart uploads (MPUs)', '1-Click generate S3 Lifecycle Rule (move to Glacier)', 'Audit uncompressed log storage'],
    sourceFile: 'src/app/storage-lens/page.tsx',
    apiEndpoints: ['/api/storage-lens'],
  },
  {
    path: '/database-tuner',
    name: 'RDS & DynamoDB Tuner',
    category: 'Cost Intelligence',
    lenses: ['devops'],
    icon: Server,
    badge: 'Tuner',
    badgeColor: 'emerald',
    summary: 'Audits database configurations: flags overprovisioned io1/io2 volumes (upgrades to gp3), idle staging Multi-AZ setups, and unused DynamoDB GSIs.',
    whyNeeded: 'Databases are often the single largest cloud cost. gp3 storage delivers higher baseline IOPS at 20% lower cost than legacy io1 without downtime.',
    awsApis: ['rds:DescribeDBInstances', 'dynamodb:DescribeTable'],
    keyActions: ['Modernize io1 storage to gp3 (1-click or Terraform)', 'Identify idle staging Multi-AZ databases', 'Audit unused DynamoDB GSIs'],
    sourceFile: 'src/app/database-tuner/page.tsx',
    apiEndpoints: ['/api/database-tuner'],
  },
  {
    path: '/rds-mysql',
    name: 'Aurora & RDS MySQL DBA Studio',
    category: 'Cost Intelligence',
    lenses: ['devops'],
    icon: Database,
    badge: 'DBA',
    badgeColor: 'indigo',
    summary: 'High-focus MySQL & Aurora DBA performance cockpit: real-time EXPLAIN plan analyzer with composite index generation, Aurora distributed 6-way storage quorum inspector, sub-10ms replica lag analysis, parameter group calculator, and zero-downtime DDL runbooks.',
    whyNeeded: 'Unindexed queries, improper parameter groups, and runaway Aurora I/O request fees trigger heavy database spend and performance degradation. This studio empowers teams to resolve issues without guess-work.',
    awsApis: ['rds:DescribeDBClusters', 'rds:DescribeDBInstances', 'rds:DescribeDBParameters', 'cloudwatch:GetMetricData'],
    keyActions: ['Run instant MySQL EXPLAIN queries with composite index DDL', 'Calculate optimal InnoDB Buffer Pool & Redo Log parameters', 'Compare Aurora Distributed Storage vs RDS EBS mechanics', 'Execute zero-downtime online schema change runbooks'],
    sourceFile: 'src/app/rds-mysql/page.tsx',
    apiEndpoints: ['/api/rds-mysql', '/api/rds-mysql/explain'],
  },

  // ─── Infrastructure & K8s ───
  {
    path: '/ec2-autopilot',
    name: 'EC2 Modernization & Graviton Autopilot',
    category: 'Infrastructure & K8s',
    lenses: ['devops', 'finops'],
    icon: Cpu,
    badge: 'Graviton',
    badgeColor: 'emerald',
    summary: 'Audits EC2 fleets for legacy x86 instance generations, idle compute, and Graviton (ARM64) modernization opportunities with ready-to-run CLI and Terraform commands.',
    whyNeeded: 'Teams often leave EC2 fleets on older m5/c5/r5 families for years. Upgrading to current-gen or Graviton instances improves price-performance by 20–40%.',
    awsApis: ['ec2:DescribeInstances', 'compute-optimizer:GetEC2InstanceRecommendations'],
    keyActions: ['View fleet architecture breakdown (x86 vs Graviton)', 'Inspect right-sizing and generation upgrade savings', 'Copy CLI or Terraform migration commands'],
    sourceFile: 'src/app/ec2-autopilot/page.tsx',
    apiEndpoints: ['/api/ec2-modernizer'],
  },
  {
    path: '/ecs-autopilot',
    name: 'Amazon ECS & AWS Fargate Autopilot',
    category: 'Infrastructure & K8s',
    lenses: ['devops', 'finops'],
    icon: Boxes,
    badge: 'Fargate',
    badgeColor: 'indigo',
    summary: 'Analyzes ECS clusters, task definitions, and Fargate services for CPU/memory over-provisioning, Fargate Spot adoption, and ARM64 container savings.',
    whyNeeded: 'Fargate tasks are billed on reserved vCPU and memory per second, so oversized task definitions silently burn budget 24/7.',
    awsApis: ['ecs:ListClusters', 'ecs:DescribeServices', 'ecs:DescribeTaskDefinition'],
    keyActions: ['Audit ECS & Fargate task CPU/memory slack', 'Identify Fargate Spot & ARM64 candidates', 'Apply recommended task definition sizing'],
    sourceFile: 'src/app/ecs-autopilot/page.tsx',
    apiEndpoints: ['/api/ecs-autopilot'],
  },
  {
    path: '/gitops',
    name: 'GitOps Pull Request Center',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: GitPullRequest,
    badge: 'PR Bot',
    badgeColor: 'emerald',
    summary: 'Converts verified FinPilot cloud optimizations into atomic, ready-to-merge GitHub Pull Requests against your Terraform/IaC repository with built-in rollback guarantees.',
    whyNeeded: 'Clicking fixes in the AWS console causes Terraform state drift. GitOps PRs keep your Infrastructure-as-Code as the single source of truth.',
    awsApis: ['GitHub Pull Request API', 'Terraform HCL generator'],
    keyActions: ['Review pending optimization PR candidates', 'Inspect Terraform diffs before opening PRs', 'Track merged and rolled-back GitOps changes'],
    sourceFile: 'src/app/gitops/page.tsx',
    apiEndpoints: ['/api/gitops'],
  },
  {
    path: '/compatibility',
    name: 'ARM64 & Graviton Runtime Compatibility',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: Cpu,
    badge: 'Graviton',
    badgeColor: 'emerald',
    summary: 'Scans workload runtime binaries, native C/C++ dependencies, and Docker OCI manifests before migrating workloads to AWS Graviton (ARM64).',
    whyNeeded: 'Blindly switching instances to ARM64 can crash containers with native x86-only binaries. This pre-flight scanner guarantees zero architecture crashes.',
    awsApis: ['ECR Image Manifests', 'Runtime dependency analyzer'],
    keyActions: ['Check multi-arch Docker OCI manifest support', 'Flag incompatible native C/C++ libraries', 'Hand off verified workloads to EC2 Modernizer or GitOps'],
    sourceFile: 'src/app/compatibility/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/architecture',
    name: 'Architecture Topology Cost Map',
    category: 'Infrastructure & K8s',
    lenses: ['devops', 'executive'],
    icon: Network,
    badge: '5-Tier Map',
    badgeColor: 'indigo',
    summary: 'Interactive 5-tier architecture graph (DNS -> CDN -> Ingress -> Compute -> Database -> Storage) with live monthly dollar costs overlaid directly on every node.',
    whyNeeded: 'Architecture diagrams in Confluence are static and disconnected from billing. This map gives an instant visual of which service in your stack is burning money.',
    awsApis: ['ce:GetCostAndUsage', 'Compute Optimizer telemetry'],
    keyActions: ['Navigate interactive node-link canvas', 'Inspect per-node monthly dollar spend', 'Export architecture diagram to Mermaid.js for RFCs', 'Toggle traffic & latency weights'],
    sourceFile: 'src/app/architecture/page.tsx',
    apiEndpoints: ['/api/topology'],
    previewImage: '/docs/architecture.png',
  },
  {
    path: '/kubernetes',
    name: 'Kubernetes (EKS) Pod Unit Economics',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: Boxes,
    badge: 'EKS',
    badgeColor: 'indigo',
    summary: 'Deconstructs monolithic EC2 worker node bills into per-namespace and per-pod dollar figures. Detects overprovisioned CPU/RAM limits with copyable YAML patches.',
    whyNeeded: 'AWS invoices only show EC2 instances, making it impossible to know which microservice or team is consuming cluster capacity. This breaks it down to the pod.',
    awsApis: ['EKS Node Telemetry', 'cAdvisor metrics / CloudWatch Container Insights'],
    keyActions: ['Inspect cost per namespace and pod', 'Detect overprovisioned CPU/RAM limits', 'Copy production-ready Kubernetes resource patch YAML'],
    sourceFile: 'src/app/kubernetes/page.tsx',
    apiEndpoints: ['/api/kubernetes'],
  },
  {
    path: '/k8s-autoscale',
    name: 'K8s Autoscale Tuner (HPA & VPA)',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: Sliders,
    summary: 'Inspects Horizontal Pod Autoscaler (HPA) and Vertical Pod Autoscaler (VPA) configs; prevents thrashing/over-scaling and tunes min/max replica boundaries.',
    whyNeeded: 'Improper HPA target thresholds cause clusters to scale up prematurely under brief traffic blips, wasting expensive compute capacity.',
    awsApis: ['Kubernetes Autoscaling API telemetry'],
    keyActions: ['Audit HPA CPU/Memory target utilization', 'Check scaling cooldown / stabilization windows', 'Review recommendations for min/max replica limits'],
    sourceFile: 'src/app/k8s-autoscale/page.tsx',
    apiEndpoints: ['/api/kubernetes/autoscale'],
  },
  {
    path: '/k8s-headroom',
    name: 'K8s Fleet Headroom & Karpenter',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: Boxes,
    badge: 'Karpenter',
    badgeColor: 'blue',
    summary: 'Quantifies unallocated "stranded" CPU cores and RAM across worker node pools; generates copyable Karpenter Spot NodePool manifests for up to 60% savings.',
    whyNeeded: 'Clusters often run with 30-40% stranded buffer due to rigid instance types. Karpenter consolidates pods dynamically onto right-sized spot instances.',
    awsApis: ['Kubernetes Cluster Telemetry', 'EC2 Spot Pricing API'],
    keyActions: ['Inspect worker pool P95 slack percentage', 'View count of stranded servers', 'Copy production Karpenter NodePool YAML manifests'],
    sourceFile: 'src/app/k8s-headroom/page.tsx',
    apiEndpoints: ['/api/k8s-headroom'],
  },
  {
    path: '/devops',
    name: 'DevOps Playbooks & 1-Click Autopilot',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: Zap,
    badge: 'Autopilot',
    badgeColor: 'emerald',
    summary: 'Action center for zero-downtime infrastructure modernizations: converts gp2 -> gp3 storage, releases idle Elastic IPs, cleans detached EBS volumes with 1-click execution.',
    whyNeeded: 'DevOps engineers lack time to manually run AWS CLI commands. This gives tested, zero-downtime execution buttons backed by safe AWS API calls.',
    awsApis: ['ec2:ModifyVolume', 'ec2:ReleaseAddress', 'ec2:DeleteVolume'],
    keyActions: ['1-Click modify gp2 volume to gp3 (zero downtime)', '1-Click release idle Elastic IPs', 'Copy verified Terraform HCL or AWS CLI commands'],
    sourceFile: 'src/app/devops/page.tsx',
    apiEndpoints: ['/api/remediate'],
  },
  {
    path: '/cicd',
    name: 'CI/CD Cost Guard & Troubleshooter',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: Cpu,
    badge: 'BuildKit',
    badgeColor: 'indigo',
    summary: 'Analyzes CI/CD pipeline build minutes and runner expenses; diagnoses failing Jenkins/GitHub/GitLab logs and generates optimized BuildKit cache configs.',
    whyNeeded: 'Slow, un-cached CI builds waste thousands in runner minutes and developer waiting time. This tool diagnoses build bottlenecks and adds cache layers.',
    awsApis: ['GitHub Actions API', 'GitLab CI / Jenkins webhook logs'],
    keyActions: ['Paste and diagnose failing CI/CD logs', 'Generate optimized multi-stage Dockerfiles with BuildKit cache', 'Calculate monthly CI runner cost savings'],
    sourceFile: 'src/app/cicd/page.tsx',
    apiEndpoints: ['/api/cicd'],
  },
  {
    path: '/iac',
    name: 'IaC Guard & Drift Radar',
    category: 'Infrastructure & K8s',
    lenses: ['devops'],
    icon: FileCode,
    badge: 'Drift',
    badgeColor: 'indigo',
    summary: 'Pre-deployment Terraform cost scanner that estimates PR spend impact in CI/CD and detects out-of-band cloud infrastructure drift created manually in the console.',
    whyNeeded: 'Engineers accidentally merge oversized instances into master, or someone manually edits security groups in the AWS console, causing state drift.',
    awsApis: ['Terraform plan parser', 'AWS Config / ResourceGroups API'],
    keyActions: ['Scan Terraform plan JSON for monthly cost delta', 'Audit out-of-band infrastructure drift', 'Enforce pre-merge budget thresholds'],
    sourceFile: 'src/app/iac/page.tsx',
    apiEndpoints: ['/api/iac/scan', '/api/iac/drift', '/api/iac/samples'],
  },

  // ─── Operations & Reliability ───
  {
    path: '/canary',
    name: '60-Minute Autonomous Canary Watcher',
    category: 'Operations & Reliability',
    lenses: ['devops'],
    icon: Radio,
    badge: 'Self-Healing',
    badgeColor: 'indigo',
    summary: 'Continuously monitors CloudWatch p99 latency, 5xx error rates, and target group health for 60 minutes after a deployment or optimization, automatically rolling back in under 45 seconds if thresholds breach.',
    whyNeeded: 'Removes the fear of automated cost optimizations breaking production by providing an autonomous post-change safety net.',
    awsApis: ['cloudwatch:GetMetricData', 'elbv2:DescribeTargetHealth'],
    keyActions: ['Monitor active 60-minute canary windows', 'Inspect p99 latency & 5xx error thresholds', 'Review autonomous self-healing rollback events'],
    sourceFile: 'src/app/canary/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/sleep-wake',
    name: 'Dev/Staging Off-Hours Sleep/Wake Scheduler',
    category: 'Operations & Reliability',
    lenses: ['devops', 'finops'],
    icon: Moon,
    badge: '64% Cut',
    badgeColor: 'emerald',
    summary: 'Automated AWS EventBridge schedule engine that halts non-production EC2, RDS, and ECS services during nights and weekends, recovering ~108 idle hours per week.',
    whyNeeded: 'Dev and staging environments sit idle ~64% of the week. Automating sleep/wake schedules slashes non-prod bills without affecting developer working hours.',
    awsApis: ['scheduler:CreateSchedule', 'ec2:StopInstances', 'rds:StopDBInstance'],
    keyActions: ['Configure off-hours sleep/wake windows', 'Select non-production EC2, RDS, and ECS targets', 'Export generated EventBridge Terraform configuration'],
    sourceFile: 'src/app/sleep-wake/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/circuit-breaker',
    name: 'Real-Time Runaway Spend Circuit Breaker',
    category: 'Operations & Reliability',
    lenses: ['devops', 'finops', 'executive'],
    icon: ShieldAlert,
    badge: 'Circuit Breaker',
    badgeColor: 'rose',
    summary: '5-minute CloudWatch metric watchdog that detects recursive Lambda loops, rogue GPU cryptominers, or compromised IAM tokens and triggers emergency quarantine in under 30 seconds.',
    whyNeeded: 'A single infinite loop or leaked key can burn tens of thousands of dollars overnight before daily billing alerts ever fire.',
    awsApis: ['cloudwatch:GetMetricData', 'lambda:PutFunctionConcurrency', 'iam:PutUserPolicy'],
    keyActions: ['Configure runaway spend tripwire thresholds', 'Inspect active circuit breaker guards', 'Review or reset quarantined workloads'],
    sourceFile: 'src/app/circuit-breaker/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/health-events',
    name: 'AWS Health & Deprecation Sentinel',
    category: 'Operations & Reliability',
    lenses: ['devops', 'finops'],
    icon: Activity,
    badge: 'Health',
    badgeColor: 'rose',
    summary: 'Monitors AWS Service Health events, scheduled hardware maintenance, RDS end-of-life engine deprecations, and upcoming breaking API changes.',
    whyNeeded: 'Surprise maintenance reboots or engine deprecations cause unplanned production downtime. This dashboard provides 30-90 day advance warnings.',
    awsApis: ['health:DescribeEvents', 'health:DescribeEventDetails'],
    keyActions: ['View active and upcoming AWS maintenance events', 'Track RDS engine deprecation deadlines', 'Check impacted resources across regions'],
    sourceFile: 'src/app/health-events/page.tsx',
    apiEndpoints: ['/api/health-events'],
  },
  {
    path: '/cloudwatch',
    name: 'CloudWatch Sentinel',
    category: 'Operations & Reliability',
    lenses: ['devops'],
    icon: LineChart,
    summary: 'Audits CloudWatch observability spend: ingested log volume, high-cardinality custom metrics, idle alarms, and missing retention policies.',
    whyNeeded: 'CloudWatch logs frequently scale unchecked, becoming 15-20% of an AWS bill because developers leave log retention set to "Never Expire".',
    awsApis: ['logs:DescribeLogGroups', 'cloudwatch:DescribeAlarms'],
    keyActions: ['Identify log groups with "Never Expire" retention', '1-Click set 30-day retention policies', 'Audit high-cardinality custom metric charges'],
    sourceFile: 'src/app/cloudwatch/page.tsx',
    apiEndpoints: ['/api/cloudwatch'],
  },
  {
    path: '/cleanup',
    name: 'Cloud Waste Cleaner (Zombie Nuker)',
    category: 'Operations & Reliability',
    lenses: ['devops', 'finops'],
    icon: Trash2,
    badge: 'Waste',
    badgeColor: 'amber',
    summary: 'Finds and purges zombie infrastructure: unattached EBS volumes, unassociated Elastic IPs, obsolete snapshots, and orphaned ALBs/NLBs.',
    whyNeeded: 'When EC2 instances are terminated, attached EBS disks and static IPs are frequently orphaned, silently charging monthly fees for months.',
    awsApis: ['ec2:DescribeVolumes', 'ec2:DescribeAddresses', 'ec2:DescribeSnapshots'],
    keyActions: ['Scan for unattached EBS disks and idle EIPs', '1-Click safe cleanup with dry-run verification', 'Export waste audit ledger'],
    sourceFile: 'src/app/cleanup/page.tsx',
    apiEndpoints: ['/api/cleanup', '/api/remediate'],
  },
  {
    path: '/cloudtrail',
    name: 'CloudTrail Audit & FinOps Ledger',
    category: 'Operations & Reliability',
    lenses: ['devops', 'finops'],
    icon: ShieldAlert,
    badge: 'Audit',
    badgeColor: 'rose',
    summary: 'Correlates cost anomalies with IAM CloudTrail events to answer: "Who provisioned this expensive instance, at what time, and through which pipeline?"',
    whyNeeded: 'When a $500/day spike occurs, teams waste hours asking who did it. CloudTrail Ledger directly links spend spikes to the responsible IAM actor or CI token.',
    awsApis: ['cloudtrail:LookupEvents'],
    keyActions: ['Search management events by resource ID or user', 'Correlate spike timestamps with API calls', 'Audit unauthorized infrastructure creations'],
    sourceFile: 'src/app/cloudtrail/page.tsx',
    apiEndpoints: ['/api/cloudtrail'],
  },
  {
    path: '/resilience',
    name: 'Resilience & Disaster Recovery Audit',
    category: 'Operations & Reliability',
    lenses: ['devops'],
    icon: Activity,
    summary: 'Disaster Recovery (DR) audit evaluating Multi-AZ redundancy, cross-region backups, single points of failure, and RTO/RPO cost trade-offs.',
    whyNeeded: 'Over-engineering DR wastes money, while under-engineering causes fatal outages. This balances recovery speed against cloud budget.',
    awsApis: ['ec2:DescribeInstances', 'rds:DescribeDBInstances', 's3:GetBucketReplication'],
    keyActions: ['Inspect single-AZ single points of failure', 'Simulate regional outage failover readiness', 'Calculate RTO/RPO cost efficiency trade-offs'],
    sourceFile: 'src/app/resilience/page.tsx',
    apiEndpoints: ['/api/resilience/audit', '/api/resilience/simulate'],
  },
  {
    path: '/alerts',
    name: 'Incident Alerts & Webhook Dispatcher',
    category: 'Operations & Reliability',
    lenses: ['devops', 'finops', 'executive'],
    icon: Bell,
    summary: 'Configures and tests incident alert channels (Slack Webhooks, Email, PagerDuty, MS Teams) for budget breaches, anomaly spikes, and quota exhaustion.',
    whyNeeded: 'Ensures the right engineers get pinged immediately on Slack when a spend surge occurs, rather than waiting for finance to notice at month end.',
    awsApis: ['Local notification dispatcher', 'Slack Block Kit API'],
    keyActions: ['Configure Slack webhook URL and channel', 'Send live test alert card to Slack', 'Define percentage spike alert thresholds'],
    sourceFile: 'src/app/alerts/page.tsx',
    apiEndpoints: ['/api/alerts/config', '/api/alerts/history', '/api/alerts/test'],
  },

  // ─── Governance & Billing ───
  {
    path: '/trusted-advisor',
    name: 'AWS Trusted Advisor Radar',
    category: 'Governance & Billing',
    lenses: ['finops', 'devops'],
    icon: Award,
    badge: '5-Pillars',
    badgeColor: 'emerald',
    summary: 'Aggregates AWS Trusted Advisor 5-pillar checks (Cost Optimization, Performance, Security, Fault Tolerance, Service Limits) with graceful tier fallback.',
    whyNeeded: 'Provides an executive health score. If the account lacks Business/Enterprise support, gracefully notifies the user and suggests key manual checks.',
    awsApis: ['trustedadvisor:DescribeTrustedAdvisorChecks', 'support:DescribeServices'],
    keyActions: ['Review 5-pillar check status (Green / Yellow / Red)', 'Detect Basic vs Enterprise AWS support tier', 'Export recommendation checklist'],
    sourceFile: 'src/app/trusted-advisor/page.tsx',
    apiEndpoints: ['/api/trusted-advisor'],
  },
  {
    path: '/organizations',
    name: 'AWS Organizations Multi-Account Tree',
    category: 'Governance & Billing',
    lenses: ['finops', 'executive'],
    icon: FolderTree,
    badge: 'Multi-Acc',
    badgeColor: 'indigo',
    summary: 'Visualizes parent-child Organizational Units (OUs), consolidated payer accounts, and linked member accounts with cross-account spend aggregation.',
    whyNeeded: 'Enterprise companies operate 10 to 100+ AWS accounts. This tree aggregates total spend and isolates high-burn linked accounts.',
    awsApis: ['organizations:ListAccounts', 'organizations:ListOrganizationalUnitsForParent'],
    keyActions: ['Inspect OU hierarchy tree', 'Compare linked account spend contributions', 'Audit Service Control Policies (SCPs)'],
    sourceFile: 'src/app/organizations/page.tsx',
    apiEndpoints: ['/api/organizations'],
  },
  {
    path: '/cost-categories',
    name: 'Cost Categories & Split Allocations',
    category: 'Governance & Billing',
    lenses: ['finops'],
    icon: Layers,
    badge: 'Chargeback',
    badgeColor: 'blue',
    summary: 'Splits shared infrastructure overhead (central transit gateways, shared EKS clusters, support plans) proportionally across product teams.',
    whyNeeded: 'Engineering teams often complain that shared platform costs are unfairly dumped on their specific budget. This calculates proportional fair-share splits.',
    awsApis: ['ce:GetCostCategories', 'Local split calculation engine'],
    keyActions: ['Define shared cost allocation rules', 'Split costs evenly or by consumption ratio', 'Generate department chargeback summaries'],
    sourceFile: 'src/app/cost-categories/page.tsx',
    apiEndpoints: ['/api/cost-categories'],
  },
  {
    path: '/quotas',
    name: 'Team Quotas & Showback',
    category: 'Governance & Billing',
    lenses: ['executive', 'finops'],
    icon: Sliders,
    badge: 'Showback',
    badgeColor: 'indigo',
    summary: 'Establishes soft budget caps per engineering squad or cost center, monitors monthly burn velocity, and sends showback warnings when quota exceeds 80%.',
    whyNeeded: 'Empowers product managers and engineering leads to own their cloud spend by giving them transparent squad-level budgets.',
    awsApis: ['budgets:DescribeBudgets', 'ce:GetCostAndUsage'],
    keyActions: ['Create team budget quotas', 'Monitor burn velocity against remaining days in month', 'Trigger simulated quota breach alerts'],
    sourceFile: 'src/app/quotas/page.tsx',
    apiEndpoints: ['/api/quotas', '/api/quotas/test-alert'],
  },
  {
    path: '/governance',
    name: 'Guardrails & OPA Rego Policies',
    category: 'Governance & Billing',
    lenses: ['finops', 'devops'],
    icon: ShieldCheck,
    summary: 'Policy-as-Code engine running Open Policy Agent (OPA) Rego rules against cloud resources (e.g. "Reject gp2", "Disallow unattached EIPs >24hrs").',
    whyNeeded: 'FinOps governance should be programmatic, not verbal. Guardrails automatically detect non-compliant infrastructure as soon as it is provisioned.',
    awsApis: ['Local OPA Rego Evaluator', 'AWS Resource Configuration Cache'],
    keyActions: ['Evaluate active cloud policies', 'Review pass/fail compliance grades', 'Test custom Rego rule definitions'],
    sourceFile: 'src/app/governance/page.tsx',
    apiEndpoints: ['/api/policies', '/api/policies/evaluate'],
  },
  {
    path: '/reports',
    name: 'Executive Reports & CSV Audit Generator',
    category: 'Governance & Billing',
    lenses: ['executive', 'finops'],
    icon: FileText,
    summary: 'Generates co-branded, print-to-PDF ready management briefs and 1-click CSV spreadsheet exports customized with your agency\'s logo and disclaimer.',
    whyNeeded: 'FinOps consultants and internal leads need polished, professional audit reports to present to CFOs, clients, and board members without manual formatting.',
    awsApis: ['Historical Cost Explorer aggregation', 'PDF Print Stylesheet'],
    keyActions: ['Download 1-Click Executive PDF brief', 'Export complete line-item CSV spreadsheet', 'Apply custom white-label client branding'],
    sourceFile: 'src/app/reports/page.tsx',
    apiEndpoints: ['/api/reports'],
  },
  {
    path: '/digest',
    name: 'Scheduled Email & Slack Digest',
    category: 'Governance & Billing',
    lenses: ['executive'],
    icon: Mail,
    summary: 'Schedules automated weekly or monthly financial briefings delivered straight to Slack channels or executive inboxes with spend summaries.',
    whyNeeded: 'Executives don\'t want to log into another dashboard. Scheduled digests bring the key numbers and anomalies directly to Slack or email every Monday morning.',
    awsApis: ['POST /api/cron/sync-and-alert', 'Email/Slack delivery queue'],
    keyActions: ['Set weekly briefing schedule and time', 'Manage email recipient lists', 'Send instant preview digest to test channel'],
    sourceFile: 'src/app/digest/page.tsx',
    apiEndpoints: ['/api/digest', '/api/digest/subscriptions'],
  },
  {
    path: '/billing',
    name: 'Customer Billing & Subscription Management',
    category: 'Governance & Billing',
    lenses: ['executive'],
    icon: CreditCard,
    summary: 'Manages commercial FinPilot subscriptions (Starter, Growth, Enterprise), Stripe billing portal, payment methods, and invoice receipts.',
    whyNeeded: 'Allows self-hosted or SaaS FinPilot customers to manage their software licenses and commercial module upgrades.',
    awsApis: ['Stripe Billing Portal API'],
    keyActions: ['View current subscription tier', 'Upgrade or downgrade feature packs', 'Access Stripe billing portal and PDF invoices'],
    sourceFile: 'src/app/billing/page.tsx',
    apiEndpoints: ['/api/billing', '/api/billing/webhook'],
  },
  {
    path: '/connect',
    name: 'Cloud Connections & Zero-Key Onboarding',
    category: 'Governance & Billing',
    lenses: ['devops', 'finops'],
    icon: KeyRound,
    badge: 'Security',
    badgeColor: 'emerald',
    summary: 'Zero-credential onboarding: generates unique External IDs and 1-click CloudFormation templates for STS AssumeRole read-only access (with direct IAM key fallback).',
    whyNeeded: 'Enterprise security strictly forbids handing over AWS secret keys. The CloudFormation AssumeRole flow guarantees 100% read-only, credential-less access.',
    awsApis: ['sts:AssumeRole', 'cloudformation:CreateStack', 'public CloudFormation template'],
    keyActions: ['Generate unique tenant External ID', '1-Click launch CloudFormation stack in AWS', 'Verify STS AssumeRole connection status', 'Disconnect and purge account data'],
    sourceFile: 'src/app/connect/page.tsx',
    apiEndpoints: ['/api/connect', '/api/connect-direct', '/api/cloudformation', '/api/verify', '/api/disconnect'],
    previewImage: '/docs/connect.png',
  },
  {
    path: '/settings',
    name: 'Platform Settings & Agency White-Labeling',
    category: 'Governance & Billing',
    lenses: ['executive', 'devops', 'finops'],
    icon: Settings,
    summary: 'Workspace configuration: Manage multi-user RBAC teams (Admin, FinOps Lead, Viewer), customize agency white-label branding (logo, colors, domain), and toggle active accounts.',
    whyNeeded: 'MSPs and enterprise platform teams need role-based access control and branded reports matching their corporate identity.',
    awsApis: ['Prisma Tenant & User Configuration'],
    keyActions: ['Invite team members with Admin / FinOps / Viewer roles', 'Upload custom agency logo & choose color theme', 'Configure custom PDF report disclaimers'],
    sourceFile: 'src/app/settings/page.tsx',
    apiEndpoints: ['/api/branding', '/api/users', '/api/accounts'],
  },
  {
    path: '/admin',
    name: 'Platform Operations & Super Admin',
    category: 'Governance & Billing',
    lenses: ['devops'],
    icon: ShieldAlert,
    badge: 'Admin Only',
    badgeColor: 'rose',
    summary: 'Super-admin control center: monitors multi-tenant sync worker health, triggers global re-syncs, inspects AWS API rate limits, and audits application error logs.',
    whyNeeded: 'Platform operators hosting FinPilot need health telemetry over background cron jobs and tenant sync status.',
    awsApis: ['Internal Prisma & Health Telemetry'],
    keyActions: ['Trigger global background sync job', 'Inspect tenant connection health matrix', 'Monitor AWS API throttling rates'],
    sourceFile: 'src/app/admin/page.tsx',
    apiEndpoints: ['/api/admin', '/api/admin/operations'],
  },

  // ─── Public & Auth ───
  {
    path: '/landing',
    name: 'Public Showcase & Marketing Landing',
    category: 'Public',
    lenses: ['executive'],
    icon: Globe,
    summary: 'The public-facing homepage showcasing FinPilot value propositions, live interactive demo links, feature breakdown, and pricing tiers.',
    whyNeeded: 'Educates prospective users and customers about the platform capabilities before logging in or connecting AWS.',
    awsApis: ['Static showcase data'],
    keyActions: ['Explore platform capabilities', 'Launch live interactive demo mode', 'View open-source GitHub repository'],
    sourceFile: 'src/app/landing/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/security',
    name: 'Zero-Trust Security Architecture',
    category: 'Public',
    lenses: ['executive', 'devops'],
    icon: Lock,
    summary: 'Explains FinPilot’s zero-credential AWS STS AssumeRole model, External ID isolation, read-only CloudFormation template, and tenant data boundaries.',
    whyNeeded: 'Security and InfoSec teams require clear architectural proof before approving third-party AWS IAM role connections.',
    awsApis: ['sts:AssumeRole (ExternalId)', 'CloudFormation IAM Policy'],
    keyActions: ['Review zero-trust IAM architecture', 'Inspect CloudFormation least-privilege template', 'Verify tenant encryption and isolation guarantees'],
    sourceFile: 'src/app/security/page.tsx',
    apiEndpoints: ['/api/cloudformation'],
  },
  {
    path: '/founding',
    name: 'Founding Member Early Access',
    category: 'Public',
    lenses: ['executive'],
    icon: Award,
    summary: 'Dedicated early-access and founding customer program page highlighting lifetime benefits, onboarding support, and ROI guarantees.',
    whyNeeded: 'Gives early adopters a clear path to join the founding cohort and lock in launch pricing.',
    awsApis: ['Static program details'],
    keyActions: ['Review founding member perks', 'Start onboarding or register workspace'],
    sourceFile: 'src/app/founding/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/login',
    name: 'Workspace Sign In',
    category: 'Public',
    lenses: ['executive', 'devops', 'finops'],
    icon: KeyRound,
    summary: 'Authentication screen for signing into your FinPilot workspace with email/password session cookies and tenant isolation.',
    whyNeeded: 'Protects multi-tenant AWS cost data, IAM role configurations, and remediation controls behind authenticated sessions.',
    awsApis: ['Session Auth'],
    keyActions: ['Sign in to workspace', 'Navigate to registration if new user'],
    sourceFile: 'src/app/login/page.tsx',
    apiEndpoints: ['/api/auth'],
  },
  {
    path: '/register',
    name: 'Create Workspace Account',
    category: 'Public',
    lenses: ['executive', 'devops', 'finops'],
    icon: KeyRound,
    summary: 'Self-serve account registration screen that provisions a new isolated FinPilot tenant workspace.',
    whyNeeded: 'Allows new teams to spin up their own FinPilot workspace and begin connecting AWS accounts immediately.',
    awsApis: ['Tenant Provisioning'],
    keyActions: ['Register new user & tenant workspace', 'Proceed to AWS connection onboarding'],
    sourceFile: 'src/app/register/page.tsx',
    apiEndpoints: ['/api/auth/register'],
  },
  {
    path: '/privacy',
    name: 'Privacy Policy',
    category: 'Public',
    lenses: ['executive'],
    icon: FileText,
    summary: 'Legal privacy policy detailing how FinPilot handles account metadata, telemetry, and zero-credential AWS access.',
    whyNeeded: 'Provides transparency and compliance documentation for enterprise procurement and GDPR/privacy reviews.',
    awsApis: [],
    keyActions: ['Review data collection and retention terms'],
    sourceFile: 'src/app/privacy/page.tsx',
    apiEndpoints: [],
  },
  {
    path: '/terms',
    name: 'Terms of Service',
    category: 'Public',
    lenses: ['executive'],
    icon: FileText,
    summary: 'Legal terms of service governing usage of the FinPilot platform, automated remediations, and subscription billing.',
    whyNeeded: 'Establishes clear terms of use for self-serve and enterprise customers.',
    awsApis: [],
    keyActions: ['Review platform terms of service'],
    sourceFile: 'src/app/terms/page.tsx',
    apiEndpoints: [],
  },
];

const CATEGORIES = [
  'All Categories',
  'Core Platform',
  'Cost Intelligence',
  'Infrastructure & K8s',
  'Operations & Reliability',
  'Governance & Billing',
  'Public',
] as const;

// ─── Component ────────────────────────────────────────────────────────────────

export default function DocsPage() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [selectedLens, setSelectedLens] = useState<'all' | 'executive' | 'devops' | 'finops'>('all');
  const [previewRoute, setPreviewRoute] = useState<RouteDoc | null>(null);

  const filteredRoutes = useMemo(() => {
    const q = search.trim().toLowerCase();

    return ALL_ROUTES.filter((r) => {
      // Category filter
      if (selectedCategory !== 'All Categories' && r.category !== selectedCategory) {
        return false;
      }
      // Lens filter
      if (selectedLens !== 'all' && !r.lenses.includes(selectedLens)) {
        return false;
      }
      // Search filter
      if (q) {
        const matchesPath = r.path.toLowerCase().includes(q);
        const matchesName = r.name.toLowerCase().includes(q);
        const matchesSummary = r.summary.toLowerCase().includes(q);
        const matchesWhy = r.whyNeeded.toLowerCase().includes(q);
        const matchesApis = r.awsApis.some((api) => api.toLowerCase().includes(q));
        return matchesPath || matchesName || matchesSummary || matchesWhy || matchesApis;
      }
      return true;
    });
  }, [search, selectedCategory, selectedLens]);

  return (
    <div className="min-h-screen bg-[#080d1a] text-slate-100 pb-20">
      {/* ── Top Hero Header ───────────────────────────────────────────────── */}
      <div className="border-b border-slate-800/80 bg-gradient-to-b from-slate-900/90 via-[#0c1322] to-[#080d1a] px-6 py-10 lg:px-12">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
              <BookOpen className="w-3.5 h-3.5" />
              Developer & Product Knowledge Base
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {ALL_ROUTES.length} Routes Documented
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono bg-purple-500/15 text-purple-400 border border-purple-500/30">
              60 API Endpoints
            </span>
          </div>

          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
            <span>FinPilot Product Architecture & Route Directory</span>
          </h1>

          <p className="text-base text-slate-300 max-w-3xl leading-relaxed">
            As developers building this product, it is easy to get overwhelmed by dozens of tabs and tools.
            FinPilot’s mission is simple: <strong className="text-white font-semibold">“Don’t just see cloud costs. Fix them.”</strong> This guide demystifies every route, explains who it is built for, and details how the platform makes complex AWS FinOps feel intuitive.
          </p>

          {/* Quick Philosophy Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 shadow-sm space-y-1.5">
              <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
                <Compass className="w-4 h-4" />
                <span>1. Progressive Disclosure</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                We never dump 42 pages on one user. The 3 Persona Lenses (Executive, DevOps, FinOps) filter out irrelevant noise so users only see what matters to their role.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 shadow-sm space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <HelpCircle className="w-4 h-4" />
                <span>2. ELI5 Translation Badges</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every cryptic metric (e.g. &ldquo;P95 slack allocation: 38%&rdquo;) includes a plain-English translation: &ldquo;You are paying for 7 servers that are completely empty.&rdquo;
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 shadow-sm space-y-1.5">
              <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm">
                <Zap className="w-4 h-4" />
                <span>3. Action-Oriented Autopilot</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Rather than merely complaining about high bills, FinPilot provides 1-click zero-downtime execution buttons and ready-to-merge Terraform pull requests.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Mental Model & Ingestion Architecture ─────────────────────────── */}
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-8 space-y-6">
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-[#0e1628] to-slate-900 border border-slate-800 shadow-lg space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Code className="w-5 h-5 text-blue-400" />
              <span>How FinPilot Works Under the Hood (Developer Mental Model)</span>
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20 font-mono">
              Zero-Credential AWS STS Architecture
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
              <div className="font-semibold text-amber-400 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Step 1: Secure Ingestion</span>
              </div>
              <p className="text-slate-400">
                Customer deploys a read-only IAM Role via CloudFormation with a unique External ID. FinPilot assumes the role via AWS STS to fetch temporary 1-hour credentials. <strong>Never accepts secret keys.</strong>
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
              <div className="font-semibold text-cyan-400 flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Step 2: Sync & Persistence</span>
              </div>
              <p className="text-slate-400">
                A background sync worker (<code>/api/cron/sync-and-alert</code>) queries AWS Cost Explorer, Compute Optimizer, and Budgets, caching aggregates into the local Prisma database.
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
              <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>Step 3: Analytical Engines</span>
              </div>
              <p className="text-slate-400">
                Specialized calculation engines compute Z-score anomaly spikes, 5-tier topology dollar overlays, Karpenter fleet headroom, and Savings Plans commitment models.
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
              <div className="font-semibold text-indigo-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>Step 4: 1-Click Autopilot</span>
              </div>
              <p className="text-slate-400">
                Safe remediation endpoints (<code>/api/remediate</code>) allow users to execute non-disruptive fixes (e.g. <code>gp2 &rarr; gp3</code> volume upgrades or releasing unattached EIPs) with 1 click.
              </p>
            </div>
          </div>

          {/* Why FinPilot vs AWS Inbuilt Tools Callout */}
          <div className="mt-4 pt-4 border-t border-slate-800/80 p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Why FinPilot vs. Inbuilt AWS Tools (Cost Explorer, Compute Optimizer)?
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
                Active Prevention vs Retrospective Bills
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              AWS Cost Explorer is a retrospective reporting dashboard with a 24-to-48 hour delay. It cannot stop costly code from merging, cannot automate zero-downtime fixes, does not scan 17+ regions simultaneously, does not attribute Kubernetes per-pod economics, and provides zero pre-flight blast-radius protection when deleting resources. FinPilot adds the missing <strong>action and governance layer</strong>: 1-click SDK remediations, shift-left Terraform pull request cost blocking, automated pre-deletion snapshots, and conversational live agent intelligence.
            </p>
          </div>
        </div>

        {/* ── Start-to-End Platform Walkthrough & Menus ────────────────────── */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-lg space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <PlaneTakeoff className="w-5 h-5 text-emerald-400" />
              <span>Start-to-End Walkthrough: How Every Screen Fits Together</span>
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-mono">
              6-Stage FinOps &amp; DevOps Lifecycle
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <div className="font-bold text-blue-400">1. Onboard &amp; Connect AWS</div>
              <p className="text-slate-400 leading-relaxed">
                Start at <code>/register</code> or <code>/login</code>, review zero-trust security at <code>/security</code>, and connect your AWS account at <code>/connect</code> using a read-only STS IAM Role (or toggle <strong>Demo Mode</strong>). Map multi-account OUs in <code>/organizations</code>.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <div className="font-bold text-cyan-400">2. Daily Spend &amp; Forecast Check-In</div>
              <p className="text-slate-400 leading-relaxed">
                Check <code>/</code> (Overview) for burn rate and top actions, drill into timelines in <code>/cost-explorer</code> and <code>/services</code>, track SaaS margins in <code>/unit-economics</code>, and model month-end spend in <code>/forecast</code>.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <div className="font-bold text-emerald-400">3. Deep Service &amp; Commitment Tuning</div>
              <p className="text-slate-400 leading-relaxed">
                Optimize compute (<code>/ec2-autopilot</code>, <code>/ecs-autopilot</code>, <code>/kubernetes</code>, <code>/k8s-headroom</code>, <code>/k8s-autoscale</code>), databases &amp; caches (<code>/database-tuner</code>, <code>/rds-mysql</code>, <code>/elasticache-tuner</code>, <code>/opensearch-tuner</code>, <code>/serverless-tuner</code>), storage/network (<code>/storage-lens</code>, <code>/data-transfer</code>, <code>/edge-optimizer</code>), pricing traps (<code>/pricing-radar</code>), and commitments (<code>/savings-plans</code>, <code>/sp-autopilot</code>).
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <div className="font-bold text-indigo-400">4. Execute Fixes &amp; Shift-Left IaC</div>
              <p className="text-slate-400 leading-relaxed">
                Run 1-click fixes in <code>/autopilot</code>, ask <code>/copilot</code> for Terraform/CLI, open automated PRs via <code>/gitops</code>, check ARM64 readiness in <code>/compatibility</code>, block costly PRs in <code>/iac</code> and <code>/cicd</code>, and schedule off-hours shutdowns in <code>/sleep-wake</code> or orphan cleanup in <code>/cleanup</code>.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <div className="font-bold text-rose-400">5. Guard Production &amp; Detect Spikes</div>
              <p className="text-slate-400 leading-relaxed">
                Catch Z-score spikes in <code>/anomalies</code>, auto-quarantine runaway loops in <code>/circuit-breaker</code>, watch deployments in <code>/canary</code>, audit logs/events in <code>/cloudwatch</code>, <code>/cloudtrail</code>, <code>/health-events</code>, test DR in <code>/resilience</code>, and route notifications in <code>/alerts</code>.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
              <div className="font-bold text-amber-400">6. Govern, Allocate &amp; Report</div>
              <p className="text-slate-400 leading-relaxed">
                Enforce tagging in <code>/tags</code> and <code>/tag-enforcer</code>, split shared costs in <code>/cost-categories</code> and <code>/quotas</code>, enforce OPA policies in <code>/governance</code> and <code>/trusted-advisor</code>, export <code>/reports</code> or <code>/digest</code>, and manage <code>/billing</code>, <code>/settings</code>, and <code>/admin</code>.
              </p>
            </div>
          </div>

          {/* Navigation, Menus & Global Controls */}
          <div className="pt-4 border-t border-slate-800/80 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
              <span>Menus, Sidebar &amp; Global Controls Explained</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800/80 space-y-1">
                <div className="font-semibold text-white">Primary Sidebar</div>
                <p className="text-slate-400">
                  Always-visible 6 core workflows: <strong>Overview</strong> (<code>/</code>), <strong>Cost Explorer</strong> (<code>/cost-explorer</code>), <strong>Action Center</strong> (<code>/autopilot</code>), <strong>Spend &amp; Services</strong> (<code>/services</code>), <strong>AI Copilot</strong> (<code>/copilot</code>), and <strong>Cloud Connections</strong> (<code>/connect</code>).
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800/80 space-y-1">
                <div className="font-semibold text-white">Advanced Cloud Modules</div>
                <p className="text-slate-400">
                  Collapsible sidebar groups (<em>Core &amp; Migration</em>, <em>Cost Intelligence</em>, <em>Infrastructure &amp; K8s</em>, <em>Operations &amp; Reliability</em>, <em>Governance &amp; Billing</em>) containing all specialist tuners and auditors.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800/80 space-y-1">
                <div className="font-semibold text-white">Persona &amp; Provenance Bar</div>
                <p className="text-slate-400">
                  Top header switcher filters menus by role (<strong>My Footprint</strong>, <strong>FinOps</strong>, <strong>DevOps</strong>, <strong>Executive</strong>, <strong>All</strong>), while <strong>Data Origins</strong> toggles badges showing Live AWS vs Calculated vs Demo data.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800/80 space-y-1">
                <div className="font-semibold text-white">Quick Jump &amp; Copilot Drawer</div>
                <p className="text-slate-400">
                  Press <code>⌘K</code> / <code>Ctrl+K</code> anywhere to open the <strong>Command Palette</strong> and jump to any screen. Use the <strong>Account Switcher</strong>, <strong>Sync Now</strong>, <strong>Demo Mode</strong> toggle, and the floating <strong>AI Copilot</strong> drawer from any page.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Search and Filter Controls ─────────────────────────────────────── */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-lg">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search route (e.g. /kubernetes, Z-score, storage, gp3, Karpenter)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors shadow-inner"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Persona Lens Filter Pills */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto text-xs">
              <span className="text-slate-500 px-2 font-medium">Persona:</span>
              {(['all', 'executive', 'devops', 'finops'] as const).map((lens) => (
                <button
                  key={lens}
                  onClick={() => setSelectedLens(lens)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    selectedLens === lens
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {lens === 'all' && '🌐 All Personas'}
                  {lens === 'executive' && '👔 Executive'}
                  {lens === 'devops' && '🛠️ DevOps'}
                  {lens === 'finops' && '💰 FinOps'}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap border transition-all ${
                  selectedCategory === cat
                    ? 'bg-slate-800 text-white border-slate-600 font-semibold shadow-sm'
                    : 'bg-slate-900/50 text-slate-400 border-slate-800/80 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {cat}
              </button>
            ))}
            <span className="ml-auto text-xs text-slate-500 font-mono">
              Showing {filteredRoutes.length} of {ALL_ROUTES.length} routes
            </span>
          </div>
        </div>

        {/* ── Route Cards Grid ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRoutes.map((route) => {
            const IconComponent = route.icon;
            return (
              <div
                key={route.path}
                className="group relative rounded-xl bg-slate-900/60 border border-slate-800/90 hover:border-slate-700 p-5 transition-all hover:shadow-xl hover:shadow-blue-500/5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top Bar: Icon, Name, Path & Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0 group-hover:scale-105 transition-transform">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-base group-hover:text-blue-300 transition-colors">
                          {route.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <code className="text-xs font-mono text-cyan-400 bg-cyan-950/40 px-1.5 py-0.5 rounded border border-cyan-800/40">
                            {route.path}
                          </code>
                          <span className="text-[11px] text-slate-400">
                            {route.category}
                          </span>
                        </div>
                      </div>
                    </div>

                    {route.badge && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                        {route.badge}
                      </span>
                    )}
                  </div>

                  {/* Summary / Plain-English Explanation */}
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {route.summary}
                  </p>

                  {/* Why Needed / Developer Pain Point */}
                  <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800/80 text-xs space-y-1">
                    <span className="text-slate-400 font-semibold flex items-center gap-1.5 text-[11px]">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                      Why it exists & what problem it solves:
                    </span>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {route.whyNeeded}
                    </p>
                  </div>

                  {/* Key Actions */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Key Capabilities:
                    </span>
                    <ul className="space-y-0.5 text-xs text-slate-300">
                      {route.keyActions.map((action, idx) => (
                        <li key={idx} className="flex items-center gap-1.5 text-[11px]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Metadata: APIs & Code Location */}
                  <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 gap-1 text-[11px] font-mono text-slate-400">
                    <div className="flex items-center gap-1 truncate">
                      <span className="text-slate-500">Source:</span>
                      <span className="text-slate-300 truncate">{route.sourceFile}</span>
                    </div>
                    {route.apiEndpoints.length > 0 && (
                      <div className="flex items-center gap-1 truncate">
                        <span className="text-slate-500">APIs:</span>
                        <span className="text-blue-400 truncate">{route.apiEndpoints.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[10px]">
                    <span className="text-slate-500">Personas:</span>
                    {route.lenses.map((lens) => (
                      <span
                        key={lens}
                        className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-medium"
                      >
                        {lens}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    {route.previewImage && (
                      <button
                        type="button"
                        onClick={() => setPreviewRoute(route)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                    )}

                    <Link
                      href={route.path.replace(/\[.*\]/, 'ec2')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 group/btn"
                    >
                      <span>Open Route</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── API Endpoints Directory Reference ─────────────────────────────── */}
        <div className="mt-12 p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            <span>Backend API Directory Reference (Grouped by Engine)</span>
          </h2>
          <p className="text-xs text-slate-400">
            FinPilot routes all frontend requests through Next.js route handlers (`src/app/api/...`), ensuring that AWS IAM credentials and tenant databases remain securely on the server side.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
              <span className="font-bold text-blue-400 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                Connection & Ingestion
              </span>
              <ul className="space-y-1 font-mono text-[11px] text-slate-300">
                <li><code>POST /api/connect</code> (STS Role)</li>
                <li><code>POST /api/connect-direct</code> (IAM keys)</li>
                <li><code>GET /api/cloudformation</code> (CF template)</li>
                <li><code>POST /api/verify</code> (STS handshake)</li>
                <li><code>POST /api/disconnect</code> (purge)</li>
                <li><code>POST /api/sync</code> (trigger sync)</li>
                <li><code>POST /api/cron/sync-and-alert</code></li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
              <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                Autopilot & Remediation
              </span>
              <ul className="space-y-1 font-mono text-[11px] text-slate-300">
                <li><code>POST /api/remediate</code> (1-click fixes)</li>
                <li><code>GET/POST /api/cleanup</code> (zombie nuker)</li>
                <li><code>GET/POST /api/sp-autopilot</code> (SP buy)</li>
                <li><code>POST /api/tag-enforcer</code> (PR bot)</li>
                <li><code>POST /api/alerts/test</code> (Slack dispatch)</li>
                <li><code>POST /api/quotas/test-alert</code></li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
              <span className="font-bold text-purple-400 flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5" />
                AI Copilot & Diagnostics
              </span>
              <ul className="space-y-1 font-mono text-[11px] text-slate-300">
                <li><code>POST /api/copilot</code> (NL chat & query)</li>
                <li><code>POST /api/cicd</code> (log diagnostics)</li>
                <li><code>POST /api/iac/scan</code> (Terraform cost)</li>
                <li><code>GET /api/iac/drift</code> (state drift)</li>
                <li><code>POST /api/resilience/simulate</code></li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
              <span className="font-bold text-amber-400 flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5" />
                Infrastructure & Topology
              </span>
              <ul className="space-y-1 font-mono text-[11px] text-slate-300">
                <li><code>GET /api/topology</code> (5-tier graph)</li>
                <li><code>GET /api/kubernetes</code> (pod economics)</li>
                <li><code>GET /api/k8s-headroom</code> (Karpenter)</li>
                <li><code>GET /api/kubernetes/autoscale</code></li>
                <li><code>GET /api/database-tuner</code> (RDS)</li>
                <li><code>GET /api/rds-mysql</code> (Aurora/MySQL)</li>
                <li><code>GET /api/storage-lens</code> (S3 & MPU)</li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
              <span className="font-bold text-cyan-400 flex items-center gap-1.5">
                <LineChart className="w-3.5 h-3.5" />
                Cost Engines & Anomaly
              </span>
              <ul className="space-y-1 font-mono text-[11px] text-slate-300">
                <li><code>GET /api/anomalies</code> (Z-score 2.0σ)</li>
                <li><code>GET /api/savings-plans</code> (simulators)</li>
                <li><code>GET /api/forecast</code> (Monte Carlo)</li>
                <li><code>GET /api/data-transfer</code> (egress)</li>
                <li><code>GET /api/unit-economics</code> (COGS)</li>
                <li><code>GET /api/multicloud</code> (GCP/Azure)</li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
              <span className="font-bold text-rose-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Governance, RBAC & Billing
              </span>
              <ul className="space-y-1 font-mono text-[11px] text-slate-300">
                <li><code>GET/POST /api/policies</code> (OPA Rego)</li>
                <li><code>GET /api/organizations</code> (AWS OUs)</li>
                <li><code>GET/POST /api/cost-categories</code></li>
                <li><code>GET/POST /api/reports</code> (PDF/CSV)</li>
                <li><code>GET/POST /api/branding</code> (white-label)</li>
                <li><code>GET/POST /api/users</code> (RBAC teams)</li>
                <li><code>POST /api/billing/webhook</code> (Stripe)</li>
              </ul>
            </div>
          </div>
        </div>

        {/* ── Developer Cheatsheet & How to Add a Route ────────────────────── */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/30 to-slate-900 border border-slate-800 shadow-lg space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Code className="w-5 h-5 text-indigo-400" />
            <span>Developer Guide: How to Add or Modify Routes Without Confusion</span>
          </h2>
          <div className="text-xs text-slate-300 space-y-3 leading-relaxed">
            <p>
              When extending FinPilot, always follow this 4-step checklist to maintain simplicity and prevent developer confusion:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-slate-300 pl-1">
              <li>
                <strong className="text-white">Create the UI Page:</strong> Create <code>src/app/[your-feature]/page.tsx</code>. Follow the dark-mode aesthetic with standard components (<code>PageHeader</code>, <code>MetricCard</code>, <code>CodeBlock</code>).
              </li>
              <li>
                <strong className="text-white">Register in Packaging System:</strong> Add your route to <code>src/lib/packaging/types.ts</code> under the appropriate <code>FeaturePackId</code> (e.g. <code>core</code>, <code>devops_k8s</code>, <code>database_storage</code>) and assign it to relevant <code>LENS_ROUTES</code>.
              </li>
              <li>
                <strong className="text-white">Add to Sidebar Navigation:</strong> Add the item to <code>NAV_SECTIONS</code> in <code>src/components/Sidebar.tsx</code> and to <code>src/components/CommandPalette.tsx</code> so users can find it via <code>⌘K</code>.
              </li>
              <li>
                <strong className="text-white">Include Plain-English (ELI5) Badges:</strong> If the page displays complex cloud metrics, always include human-readable summary badges explaining the dollar savings and zero-downtime impact.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* ── Screenshot Preview Modal ──────────────────────────────────────── */}
      {previewRoute && previewRoute.previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewRoute(null)}
        >
          <div
            className="max-w-5xl w-full rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <Eye className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-white text-sm">{previewRoute.name}</span>
                <code className="text-xs font-mono text-cyan-400 bg-cyan-950/40 px-1.5 py-0.5 rounded border border-cyan-800/40">
                  {previewRoute.path}
                </code>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={previewRoute.path}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
                >
                  <span>Open Live Screen</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setPreviewRoute(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-[#080d1a]">
              <img
                src={previewRoute.previewImage}
                alt={`${previewRoute.name} screenshot`}
                className="w-full h-auto rounded-lg border border-slate-800 shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
