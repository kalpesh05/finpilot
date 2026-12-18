# FinPilot ✈️ — Autonomous FinOps, Cloud Architecture & DevOps Autopilot for AWS

<div align="center">

> **"Don't just see your cloud costs. Fix them."**

![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)
![Docker Ready](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker)
![Tests: 55 Suites Passing](https://img.shields.io/badge/Tests-55_Suites_Passing-success?style=for-the-badge&logo=github-actions)
[![npm version](https://img.shields.io/npm/v/finpilot-aws-cli?style=for-the-badge&logo=npm)](https://www.npmjs.com/package/finpilot-aws-cli)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

**The Enterprise-Ready Cloud Cost Optimization, Multi-Cloud TCO, Architecture Topology & Autonomous DevOps Suite.**

[Quickstart](#-60-second-quickstart) • [Architecture](#-system-architecture) • [AI Copilot System](#-modular-ai-copilot--self-extending-skills) • [All Features](#-complete-platform-capabilities) • [API Reference](#-api-reference) • [Deployment](DEPLOYMENT.md)

</div>

---

## 💡 Overview

**FinPilot** is a full-stack, open-source FinOps and DevOps intelligence platform engineered to eliminate the AWS billing black box. Rather than acting as a passive reporting dashboard, FinPilot operates as an **autonomous Principal Cloud Architect & FinOps Partner**:

- **Live Telemetry & Resource Origin Inventory:** Ingests real-time AWS Cost Explorer, Compute Optimizer, CloudWatch, CloudTrail, and resource inventory across your AWS Organizations tree.
- **5-Persona Adaptive UX & Progressive Disclosure:** Dynamically tailors navigation and metrics across **My Footprint**, **FinOps**, **DevOps**, **Executive**, and **All Tools** lenses, paired with a **Simple vs. Expert Mode** toggle and `⌘K` Command Palette.
- **Zero-Hallucination Modular AI Copilot:** Grounded strictly in live connected account memory—never outputs generic `<PLACEHOLDER>` tags or tells you to run read-only CLI commands in your terminal. Automatically synthesizes new domain skill modules when it encounters unindexed AWS services.
- **Tri-Tier Safe Automation (`TIER_0` / `TIER_1` / `TIER_2`):** Executes 1-click zero-downtime modernizations (EBS `gp2` ➔ `gp3`, Graviton3 upgrades, S3 Intelligent-Tiering, orphaned resource cleanup, EventBridge stop/start schedules) with blast-radius pre-flight checks, production tag locks, daily spend caps, and 30-day 1-click rollback guarantees.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Clients["Users, Personas & External Triggers"]
        Browser["Next.js 14 Web App<br/>(5 Persona Lenses + Simple/Expert UI)"]
        CopilotUI["Ambient AI Copilot Drawer & /copilot<br/>(Persistent Multi-Session Chat)"]
        AlertChannels["Slack / PagerDuty / MS Teams / Discord<br/>(Multi-Channel Alert Gateway)"]
        CronTrigger["AWS EventBridge / Cron Worker<br/>(POST /api/cron/sync-and-alert)"]
        CICD["GitHub Actions / GitLab / Jenkins<br/>(IaC Drift, Tag Enforcer & Log Guard)"]
        K8sAgent["Optional K8s / Host DaemonSet<br/>(POST /api/agent/telemetry)"]
    end

    subgraph AppServer["FinPilot Platform Engine (Docker / Next.js Standalone)"]
        AuthWall["Multi-Tenant Auth Wall & RBAC<br/>(Admin / FinOps Lead / Viewer)"]

        subgraph AISystem["Hierarchical Modular AI System (src/ai-system)"]
            GlobalLaws["AGENTS.md Operational Laws<br/>(Zero-Placeholder + Blast-Radius Gate)"]
            SubAgents["Sub-Agent Personas<br/>(FinOps Auditor & DevOps Architect)"]
            SkillLoader["Composable Skill Loader & Dynamic Synthesizer<br/>(Services, Actions & Auto-Generated Skills)"]
            AccountMem["Connected Account Memory Aggregator<br/>(Live Resource IDs, Costs & Support Tier)"]
        end

        subgraph Engines["40+ Analytical, FinOps & DevOps Engines"]
            CoreFinOps["Cost Explorer, Anomalies (Z-Score), Forecast (Monte Carlo)"]
            ComputeTuners["EC2 Graviton, ECS Fargate, EKS Headroom & Autoscale, Serverless"]
            DataTuners["RDS/Aurora + Safety Pre-Flight, DynamoDB, ElastiCache, OpenSearch, S3 Lens"]
            NetworkEdge["Architecture Topology Map, Data Transfer Radar, Edge/Origin Shield"]
            OpsSecurity["CloudWaste Cleaner, CloudWatch, CloudTrail Audit, Health Events, Resilience DR"]
            Governance["AWS Orgs Tree, Trusted Advisor, Cost Categories, Team Quotas, OPA Rego Policies"]
            MultiCloud["AWS / GCP / Azure Hub, Migration TCO, MySQL TCO & Provider Arbitrage"]
            Remediator["Tri-Tier Autopilot Remediator + 30-Day Rollback Engine"]
        end

        DB[(SQLite / PostgreSQL<br/>via Prisma ORM)]
    end

    subgraph TargetClouds["Connected Cloud Environments"]
        STS["AWS STS AssumeRole / IAM Wizard"]
        AWS_APIs["AWS Cost Explorer, Compute Optimizer,<br/>EC2, RDS, S3, EKS, CloudWatch, Orgs"]
        GCP_Azure["GCP Billing & Azure Cost Management"]
    end

    Browser --> AuthWall
    CopilotUI --> AuthWall
    AuthWall --> AISystem
    AuthWall --> Engines
    AISystem --> AccountMem --> DB
    CronTrigger --> Engines
    CICD --> Engines
    K8sAgent --> Engines
    Engines --> DB
    Engines --> AlertChannels
    Engines --> STS --> AWS_APIs
    Engines --> GCP_Azure
```

---

## 🧠 Modular AI Copilot & Self-Extending Skills

FinPilot includes a custom **Hierarchical Modular AI Architecture** (`src/ai-system/`) designed for high-trust cloud engineering:

1. **Global Operational Laws (`src/ai-system/AGENTS.md`):**
   - **Human Senior Peer Persona:** Speaks naturally and concisely like a Principal Cloud Architect pair-programming beside you.
   - **Zero-Placeholder Rule:** Never outputs `<YOUR_DB_IDENTIFIER>`, `<ACCOUNT_ID>`, or `<REGION>`. Every script, Terraform block, and recommendation is pre-filled with your real resource IDs, IPs, and ARNs from live account telemetry.
   - **Autonomous Read-Only Execution:** Strictly forbids dumping read-only AWS CLI commands (`aws ec2 describe-*`, `aws rds describe-*`). FinPilot queries your connected account telemetry directly and renders clean Markdown tables with exact findings and monthly dollar impact.
   - **Blast-Radius & Safety Gate:** Every mutative or destructive action requires (1) current-state verification, (2) blast-radius assessment (attachments, mount points, I/O, DNS), (3) pre-deletion snapshot guarantees, (4) exact rollback commands, and (5) human-in-the-loop confirmation.
   - **Support-Tier Awareness:** Automatically adapts guidance for AWS Basic/Developer support accounts without gating insights behind Enterprise-only APIs.

2. **Specialized Sub-Agent Personas (`src/ai-system/agents/`):**
   - **FinOps Auditor (`finops-auditor.md`):** Unit economics, RI/Savings Plans coverage, anomaly forensics, and multi-account showback.
   - **DevOps Architect (`devops-architect.md`):** Zero-downtime migrations, Graviton3/4, Karpenter consolidation, Terraform scaffolding, and blast-radius verification.

3. **Composable Domain Skills & Dynamic Skill Synthesizer (`src/ai-system/skills/`):**
   - **Built-in Service Skills (`skills/services/`):** Deep playbooks for `ec2`, `ebs`, `rds-aurora`, `s3`, `dynamodb`, `lambda`, `ecs`, `eks-karpenter`, `elasticache`, `cloudfront`, `networking-nat`, `route53`, `cloudwatch`, `eventbridge`, and `ecr`.
   - **Built-in Action Protocols (`skills/actions/`):** `blast-radius-protocol`, `rollback-guarantee`, `schedule-automation`, and `terraform-scaffolding`.
   - **Self-Extending Dynamic Skills (`skill-synthesizer.ts`):** When an account uses or queries an unindexed AWS service (e.g., `kinesis`, `msk`, `redshift`, `glue`), FinPilot automatically synthesizes and persists a new domain skill in `skills/dynamic/` for future sessions.

---

## ⚡ Complete Platform Capabilities

### 1. Core Platform & Adaptive UX

| Feature / Module | Route | Capabilities |
|---|---|---|
| **Action-Ranked Home Deck** | `/` | **"What should I do today?"** — Ranks cross-module optimizations by monthly dollar impact, confidence %, and safety tier with 1-click **"Why"** drawers, data provenance badges, and dry-run previews. |
| **Cost Explorer Timeline** | `/cost-explorer` | Interactive 7D, 30D, and 90D spend timeline with daily/monthly granularity, service-level stack breakdowns, and statistical spike markers. |
| **Unified Autopilot Action Center** | `/autopilot` | Central 1-click execution hub across Compute, Storage, Database, Network, and Waste playbooks with blast-radius checks, dry-run diffs, and 30-day rollback history. |
| **Spend, Services & Origin Inventory** | `/services` | Deep service breakdown paired with a live **Resource Origin Inventory** (exact resource IDs, regions, tags, utilization, and cost attribution). |
| **AI FinOps & DevOps Copilot** | `/copilot` & Global Drawer | Persistent multi-session AI assistant with live account memory hydration, deterministic pricing math, and 1-click prompt starters across every page. |
| **Cloud Connections & IAM Wizard** | `/connect` | Guided AWS onboarding via 1-Click CloudFormation stack launch, interactive Least-Privilege IAM Policy Wizard (`/api/iam-wizard`), preflight permission verifier, or direct STS credentials. |
| **5-Persona Lenses & Command Palette** | Sidebar & `⌘K` | Switch instantly between **My Footprint** (hides unused AWS services), **FinOps**, **DevOps**, **Executive**, and **All Tools** lenses, plus Simple vs. Expert disclosure toggle. |
| **Multi-Tenant Auth Wall & RBAC** | `/login`, `/register` | Cryptographic session cookies, strict tenant data isolation across AWS accounts and chat sessions, and role-based access control (`Admin`, `FinOps Lead`, `Viewer`). |

---

### 2. Cost Intelligence & Specialized Service Tuners

| Feature / Module | Route | Capabilities |
|---|---|---|
| **Tags & Cost Allocation** | `/tags` | Spend attribution by `Environment`, `Owner`, and `CostCenter`; tag governance health score; untagged ghost infrastructure detection. |
| **Tag Enforcer & PR Bot** | `/tag-enforcer` | Automated tag hygiene enforcement, auto-remediation tagger rules, and CI/CD pull request compliance checks blocking untagged resources. |
| **Statistical Cost Anomaly Hunter** | `/anomalies` | Z-score statistical anomaly detection ($>2.0\sigma$) with automated root-cause incident postmortems, daily financial exposure, and resolution workflows. |
| **Savings Plans & RI Simulator** | `/savings-plans` | Steady-state compute baseline modeling, 1-yr vs. 3-yr All/Partial/No-Upfront Compute, EC2, and RDS commitment simulations (28%–52% discount), and break-even timelines. |
| **Savings Plans Autopilot** | `/sp-autopilot` | Automated commitment laddering strategy, coverage target guardrails, and incremental micro-commitment purchase simulations to eliminate over-commitment risk. |
| **Unit Economics & SaaS COGS** | `/unit-economics` | Connects cloud spend to business telemetry—tracking cost per tenant, cost per 1k API requests, cost per active user, and SaaS gross margin %. |
| **Data Transfer & Egress Radar** | `/data-transfer` | Pinpoints NAT Gateway processing fees ($0.045/GB), Inter-AZ cross-talk, and Cross-Region replication, generating 1-click free S3/DynamoDB VPC Gateway Endpoints. |
| **Budget Forecast & Monte Carlo** | `/forecast` | 90-day stochastic Monte Carlo spend simulations (`P10`, `P50`, `P90`, `P95` confidence corridors), overrun warning sirens, and interactive What-If mitigation modeling. |
| **Edge & Latency Optimizer** | `/edge-optimizer` | Multi-Region latency benchmarks, CloudFront Origin Shield economics (up to 65% egress reduction), and Route 53 Anycast / latency-based routing optimization. |
| **S3 Storage Lens & Lifecycle** | `/storage-lens` | Bucket-level storage class analytics, Intelligent-Tiering migration modeling, incomplete multipart upload purging (7-day abort rules), and noncurrent version expiration. |
| **RDS & DynamoDB Tuner + Safety Gate** | `/database-tuner` | Over-provisioned IOPS migration (`io1` ➔ `gp3`), Graviton3 (`db.r7g`) upgrades, non-prod Multi-AZ standby removal, EventBridge stop/start schedules, **RDS Safety Pre-Flight checks**, and DynamoDB On-Demand vs. Provisioned auto-tuning. |
| **ElastiCache Redis / Valkey Tuner** | `/elasticache-tuner` | In-place migration from Redis to **Valkey 7.2+** (20%–30% instant savings), Graviton3 (`cache.r7g`) rightsizing, and r6gd Data Tiering analysis. |
| **OpenSearch Warm / Cold Tuner** | `/opensearch-tuner` | Index age profiling, automated migration of aging hot indices to **UltraWarm** and **Cold** storage tiers (up to 90% storage savings), and Graviton3 search node upgrades. |
| **Serverless & Lambda Tuner** | `/serverless-tuner` | AWS Lambda memory/CPU power-tuning sweet spots, ARM64 Graviton2 runtime migration, idle Provisioned Concurrency elimination, and Step Functions Standard ➔ Express conversion. |

---

### 3. Infrastructure, Containers, Kubernetes & IaC

| Feature / Module | Route | Capabilities |
|---|---|---|
| **Cloud Architecture Topology Map** | `/architecture` | Interactive multi-tier architecture graph (`Edge` ➔ `Network` ➔ `Compute` ➔ `Database` ➔ `Storage`) with real-time monthly dollar costs overlaid on every node and link. |
| **EC2 Modernizer & Graviton Autopilot** | `/ec2-autopilot` | Automated x86 (`m5`/`c5`/`r5`) to Graviton3/4 (`m7g`/`c7g`/`r7g`) and AMD (`m7a`) modernization plans, burstable CPU credit analysis, and non-prod off-hours scheduling. |
| **ECS & Fargate Autopilot** | `/ecs-autopilot` | Right-sizes over-provisioned Fargate task vCPU/Memory definitions, models Fargate Spot capacity provider mixes (up to 70% savings), and ARM64 container builds. |
| **Kubernetes (EKS) Pod Economics** | `/kubernetes` | Splits monolithic EC2 worker node bills into granular per-namespace and per-pod unit economics (CPU/Memory request vs. actual utilization waste). |
| **K8s Autoscale Simulator** | `/k8s-autoscale` | Simulates Horizontal Pod Autoscaler (HPA), Vertical Pod Autoscaler (VPA), and cluster node group right-sizing impacts before deployment. |
| **K8s Fleet Headroom & Karpenter** | `/k8s-headroom` | Analyzes cluster bin-packing efficiency and slack headroom, generating production-ready **Karpenter `NodePool` and `EC2NodeClass` YAML manifests** with Spot consolidation. |
| **DevOps Playbooks & Remediator** | `/devops` | Risk-tiered (`TIER_0`, `TIER_1`, `TIER_2`) infrastructure remediation playbooks with production tag locks, daily spend/execution caps, and 1-click undo. |
| **CI/CD Cost Guard & Troubleshooter** | `/cicd` | Diagnoses failing Jenkins, GitHub Actions, and GitLab CI build logs + generates optimized pipeline configs with Docker BuildKit layer caching and Spot runners. |
| **IaC Cost Guard & Drift Radar** | `/iac` | Scans Terraform plans for pre-deployment cost impact, detects live AWS configuration drift against IaC state (`/api/iac/drift`), exports Terraform (`main.tf`), and evaluates OPA policies. |
| **Host & K8s Telemetry Agent** | `/api/agent/install` | Optional lightweight daemonset/agent installer and telemetry ingestion endpoint (`/api/agent/telemetry`) for deep container and kernel utilization metrics. |

---

### 4. Multi-Cloud, Migration TCO & Arbitrage

| Feature / Module | Route | Capabilities |
|---|---|---|
| **Multi-Cloud FinOps Hub** | `/multicloud` | Unified cost visibility, normalized billing taxonomy, and efficiency scoring across **AWS**, **Google Cloud (GCP)**, and **Microsoft Azure**. |
| **Cross-Cloud Migration & TCO Parity** | `/migration` | Side-by-side workload TCO comparison across AWS, GCP, and Azure, including **MySQL / RDS / Aurora Graviton Migration TCO** (`/api/migration/mysql`) and **Cross-Cloud GPU/Spot Arbitrage** (`/api/arbitrage`). |

---

### 5. Operations, Security & Reliability

| Feature / Module | Route | Capabilities |
|---|---|---|
| **AWS Health & Deprecation Sentinel** | `/health-events` | Tracks upcoming AWS runtime EOLs (Lambda Node.js/Python, EKS versions, RDS engines, ElastiCache), scheduled hardware maintenance, and account health notices. |
| **CloudWatch Telemetry & Log Sentinel** | `/cloudwatch` | Identifies expensive custom metrics, high-ingestion Vended Logs, never-expiring Log Groups, and redundant alarms with 1-click retention policy remediation (e.g., 30-day retention). |
| **Cloud Waste Garbage Collector** | `/cleanup` | Detects and safely cleans up unattached EBS volumes, aged snapshots, idle Elastic IPs ($3.65/mo each), zombie Load Balancers, and untagged ECR images with pre-delete snapshot safety. |
| **CloudTrail FinOps & Security Audit** | `/cloudtrail` | Forensics into high-cost mutative API calls (`RunInstances`, `CreateDBInstance`, `PurchaseReservedInstancesOffering`), IAM anomalies, and shadow IT provisioning. |
| **Resilience & DR Auditor** | `/resilience` | Audits RTO/RPO targets, Multi-AZ failover readiness, backup immutability, and runs interactive regional outage chaos simulations (`/api/resilience/simulate`). |
| **Multi-Channel Incident Alerts** | `/alerts` | Configurable alert routing across **Slack Block Kit**, **PagerDuty**, **Microsoft Teams**, **Discord**, and **Email** with live test-webhook verification and incident history. |

---

### 6. Governance, Organizations & Commercial SaaS Suite

| Feature / Module | Route | Capabilities |
|---|---|---|
| **AWS Trusted Advisor & Quota Sentinel** | `/trusted-advisor` | 5-Pillar audit (Cost Optimization, Performance, Security, Fault Tolerance, Service Quotas) with deterministic fallback checks for AWS Basic/Developer support tiers. |
| **AWS Organizations & OU Tree** | `/organizations` | Interactive hierarchical AWS Organizations tree (Root ➔ OUs ➔ Member Accounts) with consolidated billing rollup and 1-click active account switching. |
| **Cost Categories & Shared Splits** | `/cost-categories` | Custom cost categorization rules and proportional, fixed, or even chargeback splitting for shared platform infrastructure (shared EKS, NAT Gateways, Enterprise Support). |
| **Team Quotas & Showback** | `/quotas` | Engineering team budget allocation, linear burn-down projections, automated Slack/Teams threshold alerts, and ERP General Ledger CSV exports. |
| **Guardrails & Policy-as-Code** | `/governance` | Custom **OPA Rego** policy engine evaluating infrastructure compliance, budget guardrails, instance family restrictions, and mandatory tag rules. |
| **Executive Reports** | `/reports` | Dual-audience report generator (Page 1: Plain-English Executive/Founder Summary; Page 2+: Engineering Deep-Dive & Remediation Plan) with email dispatch. |
| **Scheduled Executive Digest** | `/digest` | Automated weekly/monthly FinOps digest subscriptions delivered via Slack Block Kit and HTML Email. |
| **Customer Billing & Stripe Metering** | `/billing` | Multi-tenant SaaS subscription management, Stripe webhook integration, tiered commercial plans, and metered percentage-of-spend billing. |
| **Platform Settings & White-Labeling** | `/settings` | Workspace module packaging, agency white-label branding (`/api/branding`), Slack webhook setup, and connection management. |
| **Internal Platform & Users Admin** | `/admin` | Platform-wide tenant administration, user RBAC management, operational telemetry, and security audit logs. |
| **Interactive Documentation Hub** | `/docs` | Built-in platform documentation, architecture guides, IAM onboarding instructions, and FinOps glossary. |

---

## ⏱️ 60-Second Quickstart

### Option 0: Zero-Install CLI (`npx finpilot-aws-cli`)

Try it offline in 1 second with **zero AWS credentials** (`--demo`), or scan your live AWS account:

```bash
npx finpilot-aws-cli scan --demo
```

See [packages/cli/README.md](packages/cli/README.md) or [finpilot-aws-cli on npm](https://www.npmjs.com/package/finpilot-aws-cli) for `--region`, `--profile`, `--json`, and Terraform `evaluate` CI/CD cost-guard options.

### Option 1: Docker Compose (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/your-org/finpilot.git
cd finpilot

# 2. Configure environment
cp .env.production.example .env

# 3. Launch with Docker Compose
docker compose up -d --build

# 4. Open in browser
open http://localhost:3000
```

### Option 2: Local Development

```bash
# 1. Install dependencies
npm install

# 2. Sync database schema
npx prisma generate
npx prisma db push

# 3. (Optional) Seed rich enterprise demo data
npm run seed:demo

# 4. Start local development server
npm run dev
# App is running on http://localhost:3000
```

---

## 🧪 Automated Testing & Quality Gates (55 Test Suites)

FinPilot ships with a comprehensive, zero-dependency automated test runner (`tests/run-all.ts`) validating all **55 analytical, cryptographic, safety-tier, multi-tenant, and AI copilot test suites**:

```bash
npm test
```

<details>
<summary><b>View All 55 Validated Test Suites</b></summary>

1. `anomaly-hunter.test.ts` — Statistical Z-Score Cost Anomaly Mathematics
2. `auth-crypto.test.ts` — Cryptographic Auth, AES-256-GCM & RBAC Matrices
3. `savings-plans.test.ts` — Savings Plans & RI Commitment Engine
4. `ci-troubleshooter.test.ts` — CI/CD DevOps Troubleshooter & Pipeline Generator
5. `kubernetes-engine.test.ts` — Kubernetes EKS Pod Unit Economics Engine
6. `copilot-engine.test.ts` — AI FinOps Copilot Engine & Deterministic Intents
7. `chat-persistence.test.ts` — Multi-Session Copilot Chat Persistence & Tenant Isolation
8. `multicloud-providers.test.ts` — Multi-Cloud Framework (AWS, GCP & Azure)
9. `agent-telemetry.test.ts` — Host & K8s Telemetry Agent Ingestion
10. `iac-guard.test.ts` — IaC Cost Guard, Terraform Scanner & Drift Radar
11. `landing-matrix.test.ts` — Commercial SaaS ROI & Pricing Matrix
12. `resilience-auditor.test.ts` — Multi-Region Resilience & Disaster Recovery Simulator
13. `alert-gateway.test.ts` — Multi-Channel Alert Gateway (Slack, PagerDuty, Discord, Teams)
14. `k8s-autoscale.test.ts` — Kubernetes HPA/VPA & Node Right-Sizing Simulator
15. `executive-digest.test.ts` — Executive FinOps Scheduled Digest & Slack/Email Reporter
16. `policy-as-code.test.ts` — Custom FinOps Policy-as-Code Engine (OPA Rego)
17. `billing-stripe.test.ts` — Multi-Tenant Customer Billing & Stripe Metering Gateway
18. `cloudwatch.test.ts` — AWS CloudWatch Telemetry, Log Retention & Alarm Sentinel
19. `cloud-waste-cleaner.test.ts` — Cloud Waste Garbage Collector & Safe-Cleaner
20. `migration-tco.test.ts` — Multi-Cloud Migration & TCO Parity Calculator
21. `mysql-migration.test.ts` — MySQL / RDS / Aurora Graviton Migration TCO Engine
22. `cloudtrail-audit.test.ts` — AWS CloudTrail FinOps & Security Audit Sentinel
23. `tag-enforcer.test.ts` — Cost Allocation Tags Hygiene & PR Enforcement Bot
24. `sp-autopilot.test.ts` — Savings Plans & RI Auto-Purchaser Laddering Simulator
25. `unit-economics.test.ts` — FinOps Unit Economics & SaaS COGS Margin Analyzer
26. `k8s-headroom.test.ts` — Container Fleet Rightsizing & Karpenter Headroom Optimizer
27. `health-events.test.ts` — AWS Health, EOL & Deprecation Sentinel
28. `organizations.test.ts` — AWS Organizations & Hierarchical OU Tree
29. `trusted-advisor.test.ts` — AWS Trusted Advisor 5-Pillar & Service Quota Sentinel
30. `data-transfer.test.ts` — AWS Data Transfer Cost Radar & Egress Topology
31. `cost-categories.test.ts` — AWS Cost Categories & Proportional Chargeback Splits
32. `admin-console.test.ts` — FinPilot Internal Admin & Platform Operations
33. `forecast-engine.test.ts` — FinOps Budget Forecasting & Monte Carlo Simulation
34. `quotas-engine.test.ts` — FinOps Team Budget & Showback Quotas
35. `edge-optimizer.test.ts` — Multi-Region Latency & CloudFront Origin Shield Optimizer
36. `storage-lens.test.ts` — S3 Storage Class Analysis & Lifecycle Autopilot
37. `database-tuner.test.ts` — Amazon RDS & DynamoDB Performance/Cost Tuner
38. `rds-safety.test.ts` — RDS Pre-Flight Safety Gate & Snapshot Verification
39. `workspace-packaging.test.ts` — Workspace Packaging & 5-Persona Role Lenses
40. `data-source-registry.test.ts` — Live vs. Demo Data Source Registry & Provenance
41. `phase1-ease-of-use.test.ts` — Action-Ranked Home Deck & Progressive Disclosure
42. `phase2-safety-tier.test.ts` — Tri-Tier Safe Automation (`TIER_0` / `TIER_1` / `TIER_2`) & Rollback
43. `phase3-deterministic-copilot.test.ts` — Deterministic LLM Copilot & Zero-Hallucination Guardrails
44. `ec2-modernizer.test.ts` — EC2 Graviton3/4 Modernizer & Instance Rightsizing
45. `elasticache-tuner.test.ts` — ElastiCache Valkey 7.2 & Graviton3 Tuner
46. `ecs-autopilot.test.ts` — ECS & Fargate Spot / Task Rightsizing Autopilot
47. `opensearch-tuner.test.ts` — OpenSearch UltraWarm / Cold Tier & ISM Tuner
48. `iam-wizard.test.ts` — Least-Privilege IAM Policy Generator & Preflight Verifier
49. `autopilot-center.test.ts` — Unified 1-Click Autopilot Action Center
50. `serverless-tuner.test.ts` — AWS Lambda Power Tuning & ARM64 Serverless Optimizer
51. `auth-wall-tenant-isolation.test.ts` — Strict Multi-Tenant Auth Wall & Cross-Tenant Isolation
52. `provider-arbitrage.test.ts` — Cross-Cloud Compute, Spot & GPU Arbitrage Engine
53. `devops-engine-inventory.test.ts` — Live Resource Origin Inventory & DevOps Playbooks
54. `autonomous-agent-intelligence.test.ts` — Zero-Placeholder, Blast-Radius & No-CLI-Dump Agent Laws
55. `modular-ai-system.test.ts` — Modular AI Skill Loader, Memory Aggregator & Dynamic Skill Synthesizer

</details>

---

## 🔐 AWS Least-Privilege IAM Policy

Connect your AWS account using the built-in **1-Click CloudFormation Stack** (`/connect`) or provision an IAM Role with the following read-only baseline policy (plus optional `TIER_1` remediation permissions):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "FinPilotCostAndUsageTelemetry",
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetDimensionValues",
        "ce:GetCostForecast",
        "ce:GetSavingsPlansUtilization",
        "ce:GetReservationUtilization",
        "budgets:ViewBudget",
        "compute-optimizer:GetEC2InstanceRecommendations",
        "compute-optimizer:GetAutoScalingGroupRecommendations",
        "compute-optimizer:GetEBSVolumeRecommendations",
        "compute-optimizer:GetLambdaFunctionRecommendations",
        "compute-optimizer:GetECSServiceRecommendations",
        "organizations:DescribeOrganization",
        "organizations:ListAccounts",
        "organizations:ListOrganizationalUnitsForParent",
        "organizations:ListParents",
        "organizations:ListRoots"
      ],
      "Resource": "*"
    },
    {
      "Sid": "FinPilotInfrastructureInspection",
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeVolumes",
        "ec2:DescribeSnapshots",
        "ec2:DescribeInstances",
        "ec2:DescribeAddresses",
        "ec2:DescribeNatGateways",
        "ec2:DescribeVpcEndpoints",
        "rds:DescribeDBInstances",
        "rds:DescribeDBClusters",
        "s3:ListAllMyBuckets",
        "s3:GetBucketLocation",
        "s3:GetLifecycleConfiguration",
        "dynamodb:ListTables",
        "dynamodb:DescribeTable",
        "lambda:ListFunctions",
        "ecs:ListClusters",
        "ecs:ListServices",
        "eks:ListClusters",
        "elasticache:DescribeCacheClusters",
        "es:ListDomainNames",
        "logs:DescribeLogGroups",
        "cloudwatch:DescribeAlarms",
        "cloudtrail:LookupEvents",
        "scheduler:ListSchedules",
        "sts:GetCallerIdentity"
      ],
      "Resource": "*"
    },
    {
      "Sid": "OptionalTier1SafeRemediation",
      "Effect": "Allow",
      "Action": [
        "ec2:ModifyVolume",
        "ec2:CreateSnapshot",
        "ec2:ReleaseAddress",
        "s3:PutLifecycleConfiguration",
        "logs:PutRetentionPolicy"
      ],
      "Resource": "*"
    }
  ]
}
```

---

## 📡 API Reference

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | `GET` | Health check probe for ALBs, ECS, App Runner, and Kubernetes. |
| `/api/auth` & `/api/auth/register` | `GET`, `POST`, `DELETE` | Multi-tenant authentication, session validation, registration, and logout. |
| `/api/connect` & `/api/connect/preflight` | `POST` | STS AssumeRole / IAM credential connection and preflight permission verification. |
| `/api/iam-wizard` | `GET`, `POST` | Generates customized least-privilege IAM policies and CloudFormation templates. |
| `/api/sync` | `POST` | Ingests live AWS Cost Explorer, Compute Optimizer, and inventory data. |
| `/api/cron/sync-and-alert` | `POST` | Automated background audit worker with multi-channel alert dispatch. |
| `/api/copilot` & `/api/copilot/sessions` | `GET`, `POST`, `DELETE` | Modular AI Copilot chat engine, live account memory hydration, and session persistence. |
| `/api/autopilot-center` & `/api/remediate` | `GET`, `POST` | Tri-tier safe automation execution, dry-run diffs, blast-radius checks, and 1-click rollback. |
| `/api/cost-explorer` | `GET` | Granular 7D–90D Cost Explorer timeline and service breakdowns. |
| `/api/services/footprint` & `/api/services/inventory` | `GET` | Active service footprint detection and resource-level origin inventory. |
| `/api/anomalies` | `GET`, `POST` | Statistical Z-score cost anomaly detection and incident status updates. |
| `/api/forecast` | `GET`, `POST` | 90-day stochastic Monte Carlo spend forecasting and What-If scenarios. |
| `/api/savings-plans` & `/api/sp-autopilot` | `GET`, `POST` | Savings Plans & RI simulations and automated commitment laddering. |
| `/api/unit-economics` | `GET`, `POST` | SaaS COGS, per-tenant/per-request unit cost, and gross margin analytics. |
| `/api/data-transfer` | `GET`, `POST` | NAT Gateway, Inter-AZ, and Cross-Region egress radar + VPC Endpoint generator. |
| `/api/edge-optimizer` | `GET`, `POST` | Multi-Region latency benchmarks and CloudFront Origin Shield economics. |
| `/api/storage-lens` | `GET`, `POST` | S3 Storage Lens analytics and 1-click lifecycle policy generation. |
| `/api/database-tuner` & `/api/database-tuner/rds-safety` | `GET`, `POST` | RDS, Aurora, and DynamoDB cost/performance tuner with RDS pre-flight safety verification. |
| `/api/elasticache-tuner` | `GET`, `POST` | ElastiCache Valkey 7.2 migration, Graviton3 rightsizing, and Data Tiering. |
| `/api/opensearch-tuner` | `GET`, `POST` | OpenSearch UltraWarm/Cold tiering and Index State Management (ISM) optimization. |
| `/api/serverless-tuner` | `GET`, `POST` | AWS Lambda Power Tuning, ARM64 migration, and Provisioned Concurrency optimizer. |
| `/api/ec2-modernizer` | `GET`, `POST` | EC2 Graviton3/4 modernization, right-sizing, and off-hours scheduler. |
| `/api/ecs-autopilot` | `GET`, `POST` | ECS & Fargate task right-sizing and Fargate Spot capacity mix simulator. |
| `/api/kubernetes` & `/api/kubernetes/autoscale` | `GET`, `POST` | EKS namespace/pod unit economics and HPA/VPA autoscale simulator. |
| `/api/k8s-headroom` | `GET`, `POST` | K8s cluster headroom analysis and Karpenter `NodePool` YAML generator. |
| `/api/topology` | `GET` | Interactive cloud architecture network graph with live monthly cost overlays. |
| `/api/iac/scan`, `/api/iac/drift` & `/api/iac/export` | `GET`, `POST` | Terraform plan cost scanning, live drift detection, and `.tf` blueprint export. |
| `/api/cicd` | `POST` | CI/CD failure log diagnostics and optimized pipeline config generation. |
| `/api/multicloud`, `/api/migration` & `/api/arbitrage` | `GET`, `POST` | AWS/GCP/Azure spend consolidation, TCO parity, MySQL migration, and Spot/GPU arbitrage. |
| `/api/health-events` | `GET`, `POST` | AWS Health events, runtime EOL deprecations, and scheduled maintenance tracker. |
| `/api/cloudwatch` | `GET`, `POST` | CloudWatch log retention optimizer, custom metric audit, and alarm cleanup. |
| `/api/cleanup` | `GET`, `POST` | Cloud Waste Garbage Collector (unattached EBS, EIPs, snapshots, zombie ALBs). |
| `/api/cloudtrail` | `GET` | CloudTrail FinOps & security audit for high-cost mutative API calls. |
| `/api/resilience/audit` & `/api/resilience/simulate` | `GET`, `POST` | Multi-Region DR readiness audit and regional failover simulation. |
| `/api/alerts/config`, `/api/alerts/test` & `/api/alerts/history` | `GET`, `POST` | Multi-channel alert configuration (Slack, PagerDuty, Teams, Discord, Email). |
| `/api/trusted-advisor` | `GET`, `POST` | 5-Pillar AWS Trusted Advisor checks and Service Quota utilization sentinel. |
| `/api/organizations` & `/api/organizations/active-account` | `GET`, `POST` | Hierarchical AWS Organizations tree and active member account switching. |
| `/api/cost-categories` | `GET`, `POST` | Cost Categories rule engine and proportional shared-cost chargeback splits. |
| `/api/quotas` & `/api/quotas/test-alert` | `GET`, `POST` | Departmental budget quotas, burn-down tracking, and ERP GL exports. |
| `/api/tags` & `/api/tag-enforcer` | `GET`, `POST` | Tag allocation matrix, compliance scoring, and PR tag enforcement bot. |
| `/api/policies` & `/api/policies/evaluate` | `GET`, `POST` | Custom OPA Rego policy-as-code management and live evaluation. |
| `/api/reports` & `/api/digest` | `GET`, `POST` | Dual-audience Executive Report generator and scheduled Slack/Email digests. |
| `/api/billing` & `/api/billing/webhook` | `GET`, `POST` | Multi-tenant Stripe billing, plan upgrades, and metered usage webhooks. |
| `/api/admin`, `/api/admin/users` & `/api/admin/operations` | `GET`, `POST` | Internal platform administration, user RBAC, and operational health. |
| `/api/agent/install` & `/api/agent/telemetry` | `GET`, `POST` | Optional K8s/host telemetry agent installation script and metric ingestion. |

---

## 📄 License

Distributed under the **MIT License**. See [LICENSE](LICENSE) for more information.
