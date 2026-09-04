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
| **Executive Overview** | `/` | 30-day spend trends, top 15 service distribution, ML month-end forecast, and budget thresholds. |
| **Multi-Cloud FinOps** | `/multicloud` | Consolidated multi-cloud spend across AWS, Google Cloud (GCP), and Microsoft Azure with cross-cloud optimization playbooks. |
| **AI FinOps Copilot** | `/copilot` | Natural language AI assistant querying live AWS databases, explaining billing anomalies, and generating copyable Terraform & CLI scripts. |
| **Services Deep Analyzer** | `/services` & `/services/[serviceKey]` | Microscopic usage line items ("tiny details") and 3-tier actionable playbooks for 10 core services (CloudFront, Route 53, S3, EC2, RDS, VPC, Lambda, CloudWatch, DynamoDB, EBS). |
| **Cloud Topology Cost Map** | `/architecture` | Visual interactive architecture graph (Edge -> Network -> Compute -> Database -> Storage) with live monthly dollar costs overlaid directly on every node. |
| **Cost Anomaly Hunter** | `/anomalies` | Statistical Z-score anomaly detector (>2.0σ) with root-cause incident postmortems, daily financial exposure, and resolution workflows. |
| **Kubernetes / EKS FinOps** | `/kubernetes` | Breaks down monolithic EC2 node bills into granular per-namespace and per-pod unit economics. Analyzes overprovisioned CPU/RAM with copyable YAML resource patches and Karpenter Spot NodePools. |
| **Tag Allocation & Audit** | `/tags` | Spend attribution by Environment, Project, and Team; Governance score (e.g. 71% Tagged); Untagged ghost infrastructure alerts. |
| **Savings Plans Simulator** | `/savings-plans` | Steady-state compute baseline modeling, 1-yr vs 3-yr Compute/EC2/RDS discount simulations (28%–52%), and break-even timelines. |
| **1-Click DevOps Autopilot** | `/devops` | Detected legacy `gp2` volumes, zombie EBS disks, idle EIPs, and 1-click zero-downtime execution directly via AWS API. |
| **CI/CD Hub & Troubleshooter** | `/cicd` | Diagnostic engine for failing Jenkins/GitHub/GitLab logs + 1-click generator for production `Jenkinsfile`, GitHub Actions, and GitLab CI with BuildKit caching and FinOps PR bots. |
| **Executive Report Generator** | `/reports` | Co-branded, print-to-PDF ready management brief and 1-click CSV spreadsheet export customized with your agency's logo, colors, and disclaimer. |
| **Multi-Account Manager** | `/connect` & `/settings` | Dual-mode setup: Instant Direct IAM User Keys (10-second sync) or Cross-Account CloudFormation IAM Role for enterprise clients. |
| **24/7 Background Sentinel** | `/api/cron/sync-and-alert` | Automated background audit worker: checks spend anomalies (>20% spike), verifies budget limits, and dispatches rich Slack Daily Briefing cards. |
| **Team & RBAC Security** | `/settings` > Team | Multi-user team management with roles: **Admin** (full access & fixes), **FinOps Lead** (audits & reports), and **Viewer** (read-only dashboards). |
| **Agency White-Labeling** | `/settings` > Branding | Custom company/agency name, logo image URL, primary accent color palette (Blue, Emerald, Purple, Amber, Cyan, Rose), support email, and custom report disclaimers. |

---

## ⏱️ 60-Second Quickstart

### Option 1: Docker Compose (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/your-org/aws-manager.git
cd aws-manager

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

Run the automated integration and unit test suite verifying mathematical models, crypto security, and diagnostics:

```bash
npm test
```

```
=============================================================
🚀 FinPilot - Automated Integration & Unit Test Suite
=============================================================

  🧪 Running Cost Anomaly Hunter Tests...
  ✅ Anomaly Hunter Tests Passed!
  🧪 Running Auth & Cryptography Tests...
  ✅ Auth & Cryptography Tests Passed!
  🧪 Running Savings Plans Simulator Tests...
  ✅ Savings Plans Simulator Tests Passed!
  🧪 Running CI/CD Troubleshooter & Diagnostics Tests...
  ✅ CI/CD Troubleshooter & Diagnostics Tests Passed!
  🧪 Running AI FinOps Copilot Engine Tests...
  ✅ AI FinOps Copilot Engine Tests Passed!
  🧪 Running Multi-Cloud Framework (GCP & Azure) Tests...
  ✅ Multi-Cloud Framework (GCP & Azure) Tests Passed!

=============================================================
🎉 ALL TEST SUITES PASSED! (83ms)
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
