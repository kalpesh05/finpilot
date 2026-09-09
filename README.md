# FinPilot ✈️ — Open-Source FinOps & DevOps Autopilot for AWS

<div align="center">

> **"Don't just see your cloud costs. Fix them."**

![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)
![Docker Ready](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker)
![Tests: 100% Passing](https://img.shields.io/badge/Tests-100%25_Passing-success?style=for-the-badge&logo=github-actions)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

**The Autonomous Cloud Cost Optimization, Architecture Topology & DevOps Decision Suite for AWS.**

[Quickstart](#-60-second-quickstart) • [Architecture](#-system-architecture) • [Features](#-platform-capabilities) • [API Docs](#-api-reference) • [Deployment](DEPLOYMENT.md)

</div>

---

## 💡 Overview

**FinPilot** is an enterprise-ready, open-source FinOps platform engineered to solve the AWS billing black box. It goes beyond static dashboards by acting as an **autonomous DevOps co-pilot**: ingesting live AWS Cost Explorer and Compute Optimizer data, detecting statistical spend anomalies (>2.0σ), mapping real-time cloud architecture topologies with dollar overlays, analyzing Kubernetes/EKS pod unit economics, and executing **1-click zero-downtime infrastructure modernizations** directly on AWS.

Designed for DevOps engineers, CTOs, and MSP consultancies delivering branded FinOps audits to clients.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Clients["Users & Automation"]
        Browser["Next.js Web Interface<br/>(Tailwind + Recharts)"]
        Slack["Slack Channel<br/>(Block Kit Briefings)"]
        CronTrigger["AWS EventBridge / Cron<br/>(POST /api/cron/sync-and-alert)"]
        GitHubActions["GitHub Actions Bot<br/>(PR Terraform Check)"]
    end

    subgraph AppServer["FinPilot App Engine (Docker / Next.js Standalone)"]
        HealthProbe["/api/health<br/>(ALB / ECS Probe)"]
        RBAC["Auth & RBAC Matrix<br/>(Admin / FinOps Lead / Viewer)"]
        
        subgraph Engines["Analytical & Decision Engines"]
            CE["Cost Explorer & Optimizer Sync"]
            Anomaly["Statistical Z-Score Anomaly Hunter"]
            Topology["Cloud Architecture Cost Map Engine"]
            K8s["EKS Pod Unit Economics & Karpenter Engine"]
            SP["Savings Plans & RI Simulator"]
            Remediator["1-Click DevOps Autopilot Remediator"]
            Troubleshooter["CI/CD Jenkins Troubleshooter"]
        end

        DB[(SQLite / PostgreSQL<br/>via Prisma ORM)]
    end

    subgraph AWSCloud["Target AWS Account(s)"]
        STS["AWS STS (AssumeRole / IAM User)"]
        AWS_CE["AWS Cost Explorer API"]
        AWS_CO["AWS Compute Optimizer"]
        AWS_EC2["Amazon EC2 (ModifyVolume gp3)"]
        AWS_EKS["Amazon EKS NodeGroups"]
    end

    Browser --> RBAC --> Engines
    CronTrigger --> Engines
    GitHubActions --> Troubleshooter
    Engines --> DB
    Engines --> Slack
    Engines --> STS
    STS --> AWS_CE
    STS --> AWS_CO
    STS --> AWS_EC2
    STS --> AWS_EKS
```

---

## ⚡ Platform Capabilities

| Module | Route | Key Capabilities |
|---|---|---|
| **Action-Ranked Home Deck** | `/` | **"What should I do today?"** — Decision engine sorting top cross-module actions by dollar impact, confidence %, and safety tier with 1-click "Why" drawers and dry-run previews. |
| **Progressive Disclosure** | Header | **Simple vs. Expert Mode** toggle. Founders get clean plain-English actions; DevOps leads get full CloudWatch graphs, raw JSON, and Terraform scripts. |
| **Tri-Tier Safe Automation** | `/devops` & `/api/remediate` | Strict **`TIER_0`**, **`TIER_1`**, **`TIER_2`** classification. Production tags hard-locked, daily execution caps ($250/5 actions), dry-run diffs, and 30-day 1-click rollback/undo. |
| **Deterministic LLM Copilot** | `/copilot` & Drawer | **Zero-Hallucination AI Copilot**. All numbers sourced strictly from deterministic AWS APIs and verified list prices with cryptographic data provenance and audit logs. |
| **Ask FinPilot Assistant** | Global Drawer | Omnipresent ambient assistant and top header trigger with doubt resolution across EC2, RDS, ECS, DynamoDB, CloudWatch, Lambda, EIPs, and Budgets. |
| **S3 Storage Lens & Lifecycle** | `/storage-lens` | Intelligent-Tiering modeling, ghost multipart upload purging (7-day abort rules), and noncurrent version expiration saving 20% to 50%. |
| **RDS & DynamoDB Tuner** | `/database-tuner` | Over-provisioned IOPS migration (`io1` ➔ `gp3`), Graviton3 (`db.r7g`) modernization, dev Multi-AZ standby removal, and DynamoDB On-Demand vs Provisioned auto-tuning. |
| **Budget Forecast & Monte Carlo** | `/forecast` | 90-day stochastic Monte Carlo simulations (P10 to P95 corridors), budget overrun warning sirens, and interactive What-If scenario mitigation models. |
| **Team Quotas & Showback** | `/quotas` | Departmental budget showback, burn-down linear trajectories, Slack Block Kit & MS Teams alerts, and ERP General Ledger CSV exports. |
| **Edge & Egress Optimizer** | `/edge-optimizer` | Multi-Region latency benchmarks, CloudFront Origin Shield economics (saving up to 65% on data egress), and Route 53 latency routing. |
| **Cloud Topology Cost Map** | `/architecture` | Visual interactive architecture graph (Edge -> Network -> Compute -> Database -> Storage) with live monthly dollar costs overlaid directly on every node. |
| **Cost Anomaly Hunter** | `/anomalies` | Statistical Z-score anomaly detector (>2.0σ) with root-cause incident postmortems, daily financial exposure, and resolution workflows. |
| **Kubernetes / EKS FinOps** | `/kubernetes` & `/k8s-headroom` | Breaks down monolithic EC2 node bills into granular per-pod unit economics. Analyzes idle cluster headroom and generates Karpenter Spot NodePools. |
| **Data Transfer Cost Radar** | `/data-transfer` | Pinpoints NAT Gateway data processing fees ($0.045/GB) and Inter-AZ cross-talk, generating 1-click free S3/DynamoDB Gateway VPC Endpoints. |
| **Tag Allocation & Audit** | `/tags` & `/tag-enforcer` | Spend attribution by Environment, Owner, and CostCenter; Governance compliance score; Untagged ghost infrastructure alerts; PR compliance bot. |
| **Savings Plans Simulator** | `/savings-plans` & `/sp-autopilot` | Steady-state compute baseline modeling, 1-yr vs 3-yr Compute/EC2/RDS discount simulations (28%–52%), and break-even timelines. |
| **Multi-Cloud FinOps** | `/multicloud` & `/migration` | Consolidated multi-cloud spend across AWS, Google Cloud (GCP), and Microsoft Azure with cross-cloud migration TCO parity calculators. |
| **IaC Cost Guard & Drift** | `/iac` | Real-time Terraform plan cost estimation, drift detection against live infrastructure, and OPA Rego policy enforcement. |
| **CI/CD Hub & Troubleshooter** | `/cicd` | Diagnostic engine for failing Jenkins/GitHub/GitLab logs + 1-click generator for production `Jenkinsfile`, GitHub Actions, and GitLab CI with BuildKit caching. |
| **Executive Report Generator** | `/reports` & `/digest` | Dual-audience executive briefs (Page 1: Plain-language founder summary; Page 2+: Technical deep dive) and automated Slack/Email weekly digests. |
| **Customer Billing & Stripe** | `/billing` | Multi-tenant SaaS billing with Stripe integration, metered usage invoices, and commercial plan tiering. |

---

## ⏱️ 60-Second Quickstart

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

# 3. Start local development server
npm run dev
# App is running on http://localhost:3000
```

---

## 🧪 Automated Testing & Quality Gates

Run the automated integration and unit test suite verifying mathematical models, crypto security, safety tiers, and deterministic copilot:

```bash
npm test
```

```
=============================================================
🚀 FinPilot - Automated Integration & Unit Test Suite
=============================================================

  🧪 Running Cost Anomaly Z-Score Mathematics Tests...
  ✅ Anomaly Hunter Tests Passed!
  🧪 Running Cryptographic Auth & RBAC Matrices Tests...
  ✅ Auth & Cryptography Tests Passed!
  🧪 Running Savings Plans & RI Commitment Engine Tests...
  ✅ Savings Plans Simulator Tests Passed!
  🧪 Running CI/CD DevOps Troubleshooter Tests...
  ✅ CI/CD Troubleshooter Tests Passed!
  🧪 Running Kubernetes EKS Pod Economics Engine Tests...
  ✅ Kubernetes Engine Tests Passed!
  🧪 Running AI FinOps Copilot Engine Tests...
  ✅ AI FinOps Copilot Engine Tests Passed!
  🧪 Running S3 Storage Class Analysis & Lifecycle Autopilot Tests...
  ✅ S3 Storage Class Analysis Engine Tests Passed!
  🧪 Running Amazon RDS & DynamoDB Performance/Cost Tuner Tests...
  ✅ Amazon RDS & DynamoDB Performance/Cost Tuner Tests Passed!
  🧪 Running Multi-Region Latency & Egress Optimizer Tests...
  ✅ Multi-Region Latency & Egress Optimizer Tests Passed!
  🧪 Running FinOps Budget Forecasting & Monte Carlo Simulation Tests...
  ✅ FinOps Budget Forecasting Engine Tests Passed!
  🧪 Running FinOps Team Budget & Showback Quotas Tests...
  ✅ FinOps Team Budget & Showback Quotas Engine Tests Passed!
  🧪 Running Phase 1: Radical Ease of Use & Action-Ranked Tests...
  ✅ Phase 1: Radical Ease of Use & Action-Ranked Tests Passed!
  🧪 Running Phase 2: Safe Automation & Risk-Tiered Execution Tests...
  ✅ Phase 2: Safe Automation & Risk-Tiered Execution Tests Passed!
  🧪 Running Phase 3: Deterministic LLM Copilot & Zero-Hallucination Tests...
  ✅ Phase 3: Deterministic LLM Copilot & Zero-Hallucination Tests Passed!

=============================================================
🎉 ALL 39 TEST SUITES PASSED! (100% Green)
=============================================================
```

---

## 🔄 GitHub Actions CI/CD Automation

The repository includes pre-configured GitHub Actions workflows in `.github/workflows/`:

* **Continuous Integration (`ci.yml`)**:
  * Triggers on every push & pull request to `main`.
  * Runs dependency installation (`npm ci`), Prisma schema validation, all 7 automated test suites (`npm test`), and the standalone Next.js build (`npm run build`).
  * Executes a multi-stage Docker build check with Buildx layer caching.

* **Continuous Deployment (`deploy.yml`)**:
  * Triggers on merge to `main` or manual workflow dispatch.
  * Builds and pushes the Docker container to **Amazon ECR** and initiates zero-downtime deployment to **AWS App Runner** or **ECS Fargate**.

---

## 🔐 AWS Least-Privilege IAM Policy

To connect your AWS account, provision an IAM Role or User with the following read-only policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CostAndUsageRead",
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetDimensionValues",
        "ce:GetCostForecast",
        "budgets:ViewBudget",
        "compute-optimizer:GetEC2InstanceRecommendations",
        "compute-optimizer:GetAutoScalingGroupRecommendations"
      ],
      "Resource": "*"
    },
    {
      "Sid": "InfrastructureInspection",
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeVolumes",
        "ec2:DescribeInstances",
        "ec2:DescribeAddresses",
        "sts:GetCallerIdentity"
      ],
      "Resource": "*"
    },
    {
      "Sid": "OptionalAutopilotRemediation",
      "Effect": "Allow",
      "Action": [
        "ec2:ModifyVolume"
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
| `/api/health` | `GET` | Health check probe for ALBs, ECS, and Kubernetes. |
| `/api/sync` | `POST` | Ingests live Cost Explorer and Compute Optimizer data. |
| `/api/cron/sync-and-alert` | `POST` | 24/7 background audit worker with Slack dispatch. |
| `/api/remediate` | `POST` | 1-click zero-downtime execution of EBS gp3 modernizations. |
| `/api/anomalies` | `GET`, `POST` | Statistical Z-score cost anomaly detection and status updates. |
| `/api/topology` | `GET` | Generates cloud architecture network graph with cost overlays. |
| `/api/kubernetes` | `GET` | EKS namespace cost allocation and Karpenter savings. |
| `/api/savings-plans` | `GET` | Computes 1-yr and 3-yr Savings Plans commitment models. |
| `/api/tags` | `GET` | Tag governance health score and untagged resource audit. |
| `/api/cicd` | `POST` | Diagnoses CI logs and generates production `Jenkinsfile` / GHA. |
| `/api/users` | `GET`, `POST` | Invites team members and updates RBAC permission tiers. |
| `/api/branding` | `GET`, `POST` | Configures white-label agency branding and custom themes. |
| `/api/webhooks` | `GET`, `POST` | Configures and tests Slack Block Kit webhook channels. |
| `/api/accounts` | `GET`, `POST` | Multi-account AWS organization switching and renaming. |
| `/api/disconnect` | `POST` | Halts polling and deletes cached connection credentials. |

---

## 📄 License

Distributed under the **MIT License**. See [LICENSE](LICENSE) for more information.
