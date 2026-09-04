# FinPilot — Tri-Persona UX & Product Architecture Blueprint

> **Product Vision**: *"Every user should feel FinPilot was built specifically for them — non-technical founders feel it is intuitive and solves their cloud anxiety, general software developers feel it saves hours by acting as their automated Senior DevOps engineer, and seasoned SREs feel it is a lightning-fast, all-in-one command center."*

---

## 1. Executive Summary & Core Philosophy

Enterprise cloud tools historically fail because they make one of two critical mistakes:
1. **The Overly Complex Tool (e.g., AWS Native Console)**: Highly capable, but unusable for anyone without 5+ years of certified cloud architecture experience.
2. **The "Dumbed-Down" Toy**: Simple for finance teams, but ignored by engineers because it lacks actionable code, telemetry, and root-cause depth.

FinPilot bridges this gap through **Progressive Disclosure & Dynamic Persona Lensing**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  LAYER 1: Business Clarity & Safety (Non-Tech Founders / CFOs)                        │
│  "You are spending $14,350/mo. You can safely save $2,840/mo with 0 downtime."         │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  LAYER 2: "DevOps in a Box" & Time Recovery (General Software Developers)              │
│  "Saves 3.5 hrs of DevOps research. 1-click upgrade or copy-paste Terraform PR."       │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  LAYER 3: Full Observability & IaC Power (Senior DevOps / Platform SREs)              │
│  "P95 CPU/RAM telemetry, OPA Rego policies, drift radar, CloudTrail audit ledger, ⌘K." │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. The 3 User Archetypes (Who We Are Designing For)

| Dimension | 👔 Archetype 1: Non-Tech Founder / CFO | 💻 Archetype 2: General Software Developer | ⚡ Archetype 3: Senior DevOps / SRE |
|---|---|---|---|
| **Role & Persona** | CEO, Non-technical Founder, CFO, VP Finance | Fullstack, Frontend, Backend Developer | DevOps Engineer, SRE, Cloud Architect |
| **Their Core Fear / Pain** | *"AWS billing is a black hole. What if our bill unexpectedly spikes? Am I breaking production if I click this?"* | *"I want to ship product features. I don't want to spend 3 days researching EBS IOPS formulas or VPC peering routes."* | *"I spend my entire day in 10 different AWS console tabs answering basic developer and finance questions."* |
| **What Makes Them Love FinPilot** | **Clarity, Safety & Peace of Mind**: Plain-English explanations, Zero-Downtime badges, 1-click executive PDF exports. | **DevOps-in-a-Box**: Acts as an automated Senior DevOps hire. Provides ready-to-merge Terraform code and 1-click fixes. | **Speed & Centralization**: Everything under one roof. Instant keyboard navigation (⌘K), raw terminal commands, deep observability. |
| **Key Metric They Value** | Net \$ Saved, Monthly Burn Rate, ROI | Hours of manual DevOps research eliminated | Mean-Time-to-Resolve (MTTR), Infrastructure Drift count |

---

## 3. The 4 Architecture Pillars

### 3.1. Persona Lens Switcher (`finpilot_active_lens`)
A persistent 3-way toggle accessible in the top header and dashboard:
- 👔 **Executive Lens**: Emphasizes dollar run-rates, Month-over-Month burn trends, budget health, and plain-language summaries. Hides command lines by default.
- 💻 **Developer Lens**: Emphasizes **"Time Saved"**, 1-click autopilot actions, and pre-formatted Terraform pull requests.
- ⚡ **DevOps & SRE Lens**: Maximizes technical density, exposing raw CloudWatch metric curves, cluster headroom percentages, CLI scripts, and OPA Rego policies.

---

### 3.2. Universal Daily Action Center
Instead of forcing users to sift through 25 sub-pages, the primary Dashboard features a **"Top 3 Actions Today"** card:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│ 🎯 Priority Actions Required Today (3 Recommended)                                          │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. [QUICK WIN] Modernize 4 legacy storage volumes to gp3                                     │
│    • In Plain English: Newer AWS storage drives give better performance for 20% less cost.  │
│    • ROI: +$140/mo recurring savings · ⏱️ Saves ~2.5 hrs of DevOps research                 │
│    • Safe Execution: Zero Downtime Guaranteed · 1-Click Autopilot / Copy Terraform          │
│    [ ⚡ Apply Fix Now (1-Click) ]   [ 📄 View Terraform IaC ]                                │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ 2. [ANOMALY DETECTED] RDS PostgreSQL un-indexed query memory spike                           │
│    • In Plain English: Database spend surged 28% yesterday due to weekend batch jobs.       │
│    • Root Cause: High read-IOPS in us-east-1 · Impact: +$340 projected waste                 │
│    [ 🔍 Inspect Anomaly (1-Click) ] [ 🤖 Ask AI Copilot for Query Fix ]                      │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ 3. [GOVERNANCE] Setup Executive Weekly Spend Digest                                          │
│    • In Plain English: Keep stakeholders informed automatically via Slack or Email.         │
│    [ 🔔 Connect Slack Channel ]     [ 📊 Download Monthly PDF Briefing ]                     │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 3.3. Plain-English ("ELI5") Translation Badges
On deeply technical pages (`/kubernetes`, `/anomalies`, `/devops`, `/cleanup`), every complex metric includes a human-readable translation pill:

- **On Kubernetes Headroom (`/k8s-headroom`)**:
  - *Technical*: `Worker Pool P95 Slack Allocation: 38.4% stranded CPU cores across 18 nodes.`
  - *Plain English*: `💬 What this means: You are paying for 7 full servers that are sitting completely empty. Consolidating them will save $420/month with zero disruption.`
- **On Cost Anomalies (`/anomalies`)**:
  - *Technical*: `Statistical Spike: +2.8σ deviation from 30-day baseline.`
  - *Plain English*: `💬 What this means: Spend on NAT Gateways surged 3× higher than normal yesterday, likely caused by un-cached container downloads.`
- **On Cloud Waste Cleaner (`/cleanup`)**:
  - *Technical*: `Unattached EBS gp2 volumes in available state.`
  - *Plain English*: `💬 What this means: When old servers were deleted, their hard drives were left behind. AWS is still charging you $85/month to store them.`

---

### 3.4. "Time-Saved" ROI Metric
Every recommendation card shows both **Financial ROI** and **Engineering Time Saved**:
- `+$380/mo recurring savings` + `⏱️ Saves ~4.0 hrs of DevOps research`
- General developers can justify using FinPilot to their CTO by showing: *"FinPilot resolved 6 infrastructure tickets this month, saving 18 engineering hours."*

---

## 4. Screen-by-Screen Experience Matrix

| Page / Feature | 👔 Non-Tech Founder Experience | 💻 Software Developer Experience | ⚡ Senior DevOps / SRE Experience |
|---|---|---|---|
| **Dashboard (`/`)** | Large monthly burn number, budget gauge, 1-click executive PDF download, plain-language action items. | Highlights quick wins, time-saved counters, and direct links to code playbooks. | High-density metric cards, recent CloudWatch alarms, Kubernetes node health beacon. |
| **DevOps Playbooks (`/devops`)** | Shows total recoverable dollars (\$2,840/yr) and zero-downtime safety badges. | 1-Click "Apply Fix Now" button, ready-made Terraform HCL snippet ready to copy into Git. | Full AWS CLI command inspection, dry-run simulation mode, and implementation status ledger. |
| **Cost Anomalies (`/anomalies`)** | Clear alert summary: *"Cloud spend is normal today"* or *"Spike detected in us-east-1"*. | Root cause diagnosis and instant AI Copilot explanation for what caused the code spike. | Z-score statistical confidence interval, CloudTrail actor correlation, and historical hourly variance charts. |
| **Architecture Topology (`/architecture`)** | High-level interactive diagram showing how web traffic flows from Route 53 to the database. | Identifies which microservices are overspending and provides direct remediation guidance. | Full 5-tier node-link SVG canvas, latency/traffic edge weights, and exportable Mermaid diagram for team RFCs. |
| **Executive Reports (`/reports`)** | White-labeled, audit-ready client PDF with company logo, disclaimer, and 30-day trailing breakdown. | CSV export for team sprint planning and backlog prioritization. | Detailed service-by-service cost allocation ledger and tag compliance audit. |

---

## 5. Technical Implementation Roadmap

1. **Step 1: Persona Lens State (`src/lib/persona-context.tsx`)**:
   - Create lightweight React Context providing `activeLens: 'executive' | 'developer' | 'devops'`.
   - Store selection in `localStorage('finpilot_user_lens')`.
   - Mount switch pill in `src/components/Header.tsx`.

2. **Step 2: Universal Action Center (`src/components/ActionCenter.tsx`)**:
   - Synthesize top 3 actionable items across recommendations and anomalies.
   - Render prominently on `src/app/page.tsx`.

3. **Step 3: Plain-English Translation Component (`src/components/PlainEnglishBadge.tsx`)**:
   - Reusable disclosure widget providing human-language summaries alongside technical specifications.

---

## 6. Success Metrics for This UX Evolution

- **Time-to-First-Value (TTFV)**: A brand-new non-technical user can understand their monthly cloud spend and safe savings within **60 seconds**.
- **Developer Autonomy**: A junior/mid-level developer can safely resolve an infrastructure waste ticket without scheduling a meeting with senior DevOps.
- **SRE Velocity**: A platform engineer can investigate an anomaly and copy production-ready remediation code in **under 30 seconds**.
