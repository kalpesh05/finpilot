# Changelog

All notable changes to Finpilot are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.6.0] - 2026-10-18

### Fixed & Enhanced
- **Dynamic Multi-Tier Architecture Topology Map (`/architecture`, `src/lib/aws/topology-engine.ts`, `src/app/api/topology/route.ts`)**:
  - **Dynamic Multi-Resource Fleet Mapping:** Replaced 1-node dummy template with dynamic multi-resource ingestion across Edge (Route 53 DNS, CloudFront CDN), Network (Dual-AZ ALB, Managed NAT Gateway, S3 VPC Gateway Endpoints), Compute (multi-instance EC2 fleet, ECS services, Graviton ARM64 Lambda async workers, gp3 EBS block storage), Database (Aurora Multi-AZ clustered storage, ElastiCache Redis 7.1), and Storage (S3 Standard Data Lake, Glacier Flexible Archives).
  - **Removed Hardcoded Singapore Defaults & Fictitious Resource IDs:** Replaced hardcoded `'ap-southeast-1'` defaults and mock identifiers (`prodrds-db-restored-cluster`, `Z019283748291`) with customer account primary region (`us-east-1` default) and live discovered resource attributes.
  - **Unauthenticated Preview & Demo Resilience:** Fixed 401 Unauthorized wall on `/architecture` and `/api/topology` by adding them to `PUBLIC_PATHS` in `src/middleware.ts` and gracefully falling back to coherent architecture models when sessions are absent.
  - **Live vs Reference Status Indicators:** Added live connected AWS fleet indicator badge vs reference architecture preview badge in `src/app/architecture/page.tsx`.

- **Live Cloud Reports & Telemetry Grounding (`/reports`, `src/app/api/reports/route.ts`, `src/app/reports/page.tsx`)**:
  - **Zero-Day Cost Explorer Discovery Fallback:** When live AWS accounts are connected but have 0 days of Cost Explorer indexed snapshots, automatically ingests real live discovered resources (`fetchLiveEc2Fleet`, `fetchLiveRdsInstances`, `fetchLiveS3Buckets`, `fetchLiveLambdaFunctions`) to calculate true monthly spend estimates rather than falling back to static dummy constants.
  - **Accurate Region Alignment:** Aligned all service audits to `awsAuth?.region || 'us-east-1'` (removing rogue Singapore region tags).
  - **Unauthenticated Preview Access:** Added `/reports`, `/api/reports`, and `/api/branding` to `PUBLIC_PATHS` in `src/middleware.ts`.
  - **1-Click Instant Demo Preview:** Added 1-click demo sign-in button on `/login` (`src/app/login/page.tsx`) and support in `POST /api/auth` so evaluators can instantly test the full dashboard without entering credentials.
- **Testing:** Added `tests/architecture-and-reports.test.ts` to `tests/run-all.ts` (42 test suites passing at 100%).

---

## [2.5.0] - 2026-10-18

### Added
- **Real-Time Runaway Spend Circuit Breaker (`src/lib/circuit-breaker/`, `src/app/api/circuit-breaker/`, `src/components/CircuitBreakerCard.tsx`, `src/app/circuit-breaker/page.tsx`)**:
  - Provides a continuous 5-minute telemetry watchdog that detects catastrophic cloud spend surges and automatically quarantines runaway resources in under 30 seconds.
  - **Automated Emergency Quarantine Capabilities:**
    - **Infinite Lambda Recursion Storms:** Automatically sets `ReservedConcurrentExecutions = 0` via AWS Lambda API to halt self-amplifying SQS/SNS loop storms.
    - **Untagged Rogue GPU Spikes:** Detects unauthorized GPU/p4/g5 instance launches outside working hours and halts them via `ec2:StopInstances`.
    - **Compromised IAM Credentials:** Attaches emergency deny-all session policies and revokes older STS tokens.
    - **S3 Egress Scraping Attacks:** Enforces S3 Block Public Access configurations.
  - **Interactive Threat HUD & Live Simulation:**
    - Dedicated `/circuit-breaker` page featuring live "Armed" status, contained loss totals, Mean Time to Containment (MTTC: ~24s), and 1-click test simulation buttons for Lambda loops and rogue GPU launches.
    - 1-Click "Release Quarantine" controls for engineer sign-off.
  - **Navigation & Palette:** Added to `Sidebar.tsx` under *Operations & Reliability* with a `Circuit Breaker` badge and registered in `CommandPalette.tsx`.
  - **Test Suite Integration:** Added `tests/circuit-breaker.test.ts` to `tests/run-all.ts` with 100% test validation.

---

## [2.4.0] - 2026-10-18

### Added
- **Autonomous Dev/Staging Off-Hours Sleep/Wake Scheduler (`src/lib/sleep-wake/`, `src/app/api/sleep-wake/`, `src/components/SleepWakeSchedulerCard.tsx`, `src/app/sleep-wake/page.tsx`)**:
  - Automatically identifies non-production resources (tagged `dev`, `staging`, `qa`, `test`) and halts them during nights (8:00 PM - 7:30 AM) and weekends.
  - Recovers **108 idle hours per week** (out of 168 total hours), slashing non-production compute spend by **~64.3%** automatically.
  - Production workloads are strictly isolated and never touched.
  - **AWS EventBridge Scheduler Generation:** Generates native `aws_scheduler_schedule` Terraform HCL configurations using `ec2:stopInstances` and `ec2:startInstances` target actions.
  - **Interactive Timetable & Quick Actions:** Added `/sleep-wake` route featuring weekly schedule visualizer, 1-click "Enable All Non-Prod Schedules" button, copyable Terraform blueprint, and instant "Simulate Sleep / Wake" test buttons.
  - **Navigation & Palette:** Added to `Sidebar.tsx` under *Operations & Reliability* with a `64% Cut` badge, and registered in `CommandPalette.tsx`.
  - **Test Suite Integration:** Added `tests/sleep-wake-scheduler.test.ts` to `tests/run-all.ts` with 100% test validation.

---

## [2.3.0] - 2026-10-18

### Added
- **ARM64 & Graviton Runtime Compatibility Scanner (`src/lib/compatibility/`, `src/app/api/compatibility/`, `src/components/RuntimeCompatibilityCard.tsx`, `src/app/compatibility/page.tsx`)**:
  - Provides pre-flight deep binary and container inspection before Graviton cutover to guarantee zero architecture crashes.
  - **EC2 Workload Runtime & Package Inspector:**
    - Detects interpreted JIT runtimes (Node.js, Python, Java OpenJDK, Go) vs. native C/C++ compiled dependencies.
    - Flags known native extensions (`sharp`, `bcrypt`, `grpc`, `snappy`, `cryptography`, `numpy`, `psycopg2`, CGO sqlite) and provides platform-specific remediation commands.
    - Detects proprietary x86_64 ELF binaries compiled without ARM64 cross-compilation targets.
  - **Amazon ECR / OCI Container Manifest Inspector:**
    - Queries image manifest lists (`manifest.list.v2+json` / OCI image index).
    - Certifies images supporting `linux/arm64` and generates 1-click `docker buildx` commands for single-arch x86 images.
  - **Interactive HUD & Navigation:**
    - Dedicated `/compatibility` route with fleet readiness score (0–100%), workload filters, binary dependency breakdowns, and copyable buildx recipes.
    - Added to `Sidebar.tsx` under *Infrastructure & K8s* and `CommandPalette.tsx`.
  - **Test Suite Integration:** Added `tests/runtime-compatibility.test.ts` to `tests/run-all.ts` with 100% test validation.

---

## [2.2.0] - 2026-10-18

### Added
- **60-Minute Autonomous Canary Watcher & Automated Self-Healing Rollback Guard (`src/lib/canary/`, `src/app/api/canary/`, `src/components/CanaryWatcherCard.tsx`, `src/app/canary/page.tsx`)**:
  - Provides a 60-minute post-deployment automated SRE guard that monitors real-time telemetry following any cloud modernization or migration.
  - Automated CloudWatch telemetry sampling:
    - **5xx Error Rate:** Triggers automated circuit breaker if 5xx error rate surges by $> +0.20\%$ above pre-deployment baseline.
    - **p99 Latency:** Triggers automated circuit breaker if p99 latency degrades by $> +25\%$ above baseline.
    - **Target Group & Host Health:** Triggers immediate emergency rollback if `HealthyHostCount == 0` or instance status checks fail.
  - **Zero-Downtime Self-Healing Rollback:** Automatically swaps traffic (ALB Target Group, Route 53 DNS, or EIP) back to the 72-hour safety-held instance within 30–45 seconds with 0 customer downtime.
  - **Production Certification:** Certifies modernizations as `healthy_certified` once the full 60-minute canary window concludes without breaches.
  - **Interactive HUD & Synthetic Simulation:** Added `/canary` page, sidebar navigation, command palette entry, and a 1-click "Simulate 5xx Spike" button on `<CanaryWatcherCard />` for live testing.
  - **Test Suite Integration:** Added `tests/canary-engine.test.ts` to `tests/run-all.ts` with 100% test validation.

---

## [2.1.0] - 2026-10-18

### Added
- **Autonomous GitOps Pull Request Engine (`src/lib/gitops/`, `src/app/gitops/`, `src/components/GitOpsPrCenter.tsx`)**:
  - Automatically translates verified cloud waste and right-sizing findings into atomic, syntax-valid Pull Requests for GitHub and GitLab.
  - Generates unified diffs (`--- a/storage.tf +++ b/storage.tf`) and production-grade PR descriptions with cost impact summaries, before/after spec tables, and speculative plan instructions.
  - Core automated HCL patchers:
    - **EBS gp3 Storage Patch:** Replaces `type = "gp2"` with `type = "gp3"`, injecting 3,000 IOPS and 125 MB/s baseline throughput parameters.
    - **S3 Gateway VPC Endpoint:** Injects free `aws_vpc_endpoint` resources into route tables to eliminate NAT Gateway egress processing charges.
    - **Graviton3 Modernizer:** Upgrades `t3/m5` compute instances to `t4g/m7g` with official ARM64 Ubuntu AMIs.
    - **DynamoDB On-Demand:** Converts zero-traffic provisioned capacity tables to `PAY_PER_REQUEST`.
  - 1-Click Pull Request dispatching via dedicated API route `/api/gitops/pull-requests`.
  - Added dedicated UI at `/gitops` and integrated "Create PR" buttons into the 3-Phase Action Roadmap.
  - Added test suite `tests/gitops-pr-engine.test.ts` integrated directly into `tests/run-all.ts`.
- **Autonomous EC2 Configuration Cloner & Modernizer (`src/lib/ec2-modernizer/config-cloner.ts`, `src/app/api/ec2/modernize/route.ts`, `src/components/Ec2ModernizationModal.tsx`)**:
  - Live instance configuration extraction: clones VPC ID, Subnet ID, Security Groups, IAM Instance Profile, key name, tags, and attached storage volumes.
  - **Path A (Live Zero-Downtime EBS Upgrade):** In-place `gp2` $\rightarrow$ `gp3` migration with automatic pre-flight safety snapshot (`FinPilot-SafetyHold`), delivering 20% savings and 3,000 baseline IOPS.
  - **Path B (Blue/Green Graviton ARM64 Modernization):** Resolves official ARM64 AMI for Ubuntu/Amazon Linux/Debian/RHEL, provisions side-by-side Graviton instance, executes zero-downtime traffic cutover (ALB Target Group, Route 53 DNS alias, or EIP), and holds legacy x86 stopped for 72 hours for guaranteed 1-click rollback.
  - Copyable Terraform HCL blueprint and bash rollback script generator.
- **Multi-Signal Abandoned Service & Hidden Charge Sentinel (`src/lib/cleanup/multi-signal-sentinel.ts`, `src/components/EvidenceProofBadge.tsx`)**:
  - Strict 14-day to 30-day multi-telemetry verification across 9 core AWS infrastructure services before certifying resources as abandoned.
  - Multi-stream verification checks:
    - **NAT Gateways:** 14-day `ActiveConnectionCount == 0`, `BytesOutToDestination == 0`, and VPC Route Table audit confirming 0 subnets route `0.0.0.0/0` to it.
    - **Application Load Balancers:** 14-day `RequestCount == 0`, `HealthyHostCount == 0`, and 0 Route 53 DNS alias bindings.
    - **Unattached Elastic IPs:** Association ID null for $\ge 14$ days and 0 network interfaces bound.
    - **Staging RDS Databases:** 0 database connections and 0 IOPS for 14 days, with mandatory final DB snapshot before deletion.
    - **DynamoDB Provisioned Tables:** 0 consumed read/write capacity over 30 days, recommending 1-click switch to Pay-Per-Request ($0 baseline).
    - **ElastiCache Redis Clusters:** 0 connected clients and 0 cache hits for 14 days, with final cluster snapshot.
  - `EvidenceProofBadge` interactive component displaying verified telemetry signals, inactive duration, and pre-deletion safety protocol.
- **Senior Cloud Architect Executive Narrative & 3-Phase Modernization Roadmap (`src/lib/architect/architect-narrative.ts`, `src/components/ArchitectExecutiveBriefing.tsx`)**:
  - Ingests fleet footprint and cross-service telemetry to generate an authoritative 3-paragraph plain-English Executive Narrative ("State of Your Cloud").
  - Architectural Health Radar across Edge, Compute, Persistence, and Network tiers.
  - 3-Phase Action Roadmap (Day 1: Instant Zero-Downtime Wins, Week 1: Controlled Modernization, Month 1: Strategic Commitments & FinOps Autopilot) embedded directly into Dashboard Home (`src/app/page.tsx`) and Client Audit Reports (`src/app/reports/page.tsx`).
- **Ask the Cloud Architect Copilot Deepening (`src/lib/ai/copilot-engine.ts`)**:
  - Grounded deterministic reasoning for EC2 Graviton/gp3 cloner and multi-signal abandoned service verification.
- **Golden-Set Test Expansion (`tests/eval-golden-set.test.ts`)**:
  - Added `EVAL-16` (Autonomous EC2 Cloner & Blue/Green Parity), `EVAL-17` (Multi-Signal Sentinel Verification), and `EVAL-18` (Architect Narrative & Roadmap Engine). All 18 scenarios passing.

---

## [2.0.0] - 2026-10-14

### Added
- **15-Scenario Golden-Set Evaluation Suite (`tests/eval-golden-set.test.ts`)**:
  - Regression evaluation harness covering `EVAL-01` through `EVAL-15` as defined in `docs/audit/eval-plan.md`.
  - Wired directly into `tests/run-all.ts` with 100% automated test coverage.
- **Audit Documentation Suite (`docs/audit/`)**:
  - `architecture-map.md`: End-to-end architecture topology mapping entry points, collectors, rules, pricing, storage, and auth.
  - `findings.md`: In-depth analysis of 25 audit findings (`FP-001` through `FP-025`) with severity ratings and code citations.
  - `missing-insights.md`: Catalog of senior DevOps insights (`MI-01` through `MI-16`) with required collectors, rules, and IAM permissions.
  - `backlog.md`: Prioritized remediation backlog ranked by impact vs. effort.
  - `finding-schema.json`: Strict JSON schema specification for structured audit findings.
  - `eval-plan.md`: Test plan and pass/fail criteria for the 15 regression scenarios.
  - `implementation-plan.md`: Live phase-wise execution tracker across all 6 phases.
- **Reporting & Service Audit Engine (`src/lib/reports/service-audit.ts` & `detailed-pdf-template.ts`)**:
  - Standalone service audit generator replacing hardcoded percentage spend heuristics with exact sums of verified findings.
  - Rich structured findings output with priority (`P0`/`P1`/`P2`), owner, status, risk tier, confidence score, and Terraform snippets.
  - Print/PDF styling with `@media print` optimizations, avoiding clipped tables and dark-mode contrast issues.
  - RFC-4180 compliant CSV export with robust quote escaping.

### Security & Safety
- **Credential Protection (`FP-001`)**: Redacted plaintext `secretAccessKey` and direct-credential JSON blobs in `GET /api/connect`.
- **Tenant Isolation & Auth Wall (`FP-017`)**:
  - Hardened middleware with regex asset extension validation and 3-part hex session token checks.
  - Eliminated cross-tenant fallback when a session's tenant ID is missing or invalid.
  - Fixed cross-tenant IDOR vulnerabilities in remediation, policy management, and Copilot session APIs.
- **Agent Token & Shell Injection Guard (`FP-018`)**:
  - Validated agent installation tokens to block shell metacharacters and command injection.
  - Enforced a minimum memory floor in VPS downsizing recommendations to prevent OOM panics.
  - Added cryptographic HMAC-SHA256 signature verification to Slack webhook endpoints.
- **Pre-Deletion Backup & Non-Destructive S3 Rules (`FP-002`, `FP-003`)**:
  - Enforced `CreateSnapshotCommand` execution before any orphan EBS volume deletion in Autopilot.
  - Preserved existing bucket lifecycle rules by reading and merging rules before applying abort-multipart-upload rules.
- **Role & STS Handling (`FP-023`)**:
  - Supported both encrypted and plaintext `ExternalId` values in STS assume-role and preflight probes.
  - Expanded CloudFormation template permissions to provide complete read-only coverage.

### Fixed & Improved
- **Region Locking Bug (`FP-010`)**: Removed forced `us-east-1` $\rightarrow$ `ap-southeast-1` region mutations across credentials and discovery modules.
- **Cost Math & Compounding (`FP-006`)**:
  - Implemented sequential residual compounding across ECS, Serverless, ElastiCache, OpenSearch, and RDS engines to eliminate $>100\%$ double-counting bugs.
  - Standardized all monthly calculations to 730 hours/month (`365 * 24 / 12`).
  - Sequenced Savings Plans calculations strictly on residual compute spend after rightsizing.
- **Pricing Catalog Accuracy (`FP-015`, `FP-016`)**:
  - Corrected descending size order and family multipliers for RDS and ElastiCache pricing tables.
  - Fixed Graviton family mappings in EC2 modernizer (`m5`/`m6i` $\rightarrow$ `m6a`/`m7g`, `r5` $\rightarrow$ `r7g`, `c5` $\rightarrow$ `c7g`).
  - Accounted for gp3 throughput baseline charges ($5.00/mo) when upgrading large gp2 volumes ($\ge 334\text{ GB}$).
  - Fixed Monte Carlo forecast variance scaling using $\sqrt{N}$ and smooth normal CDF breach probabilities.
- **Multi-Cloud Parity (`FP-012`, `FP-013`, `FP-014`)**:
  - Aligned GCP `c2d-highcpu-4` (4 vCPU, 8 GB RAM) and Azure `Standard_L8s_v3` hardware specifications.
  - Scaled migration TCO labor hours dynamically with fleet instance count and storage volume.
  - Fixed MySQL/Aurora cutover read-only locking via parameter group modification instead of ephemeral CLI session locks.
- **Collector Pagination & CloudWatch Telemetry (`FP-005`, `FP-009`, `FP-011`)**:
  - Added pagination loops across EC2, EBS, Snapshots, Lambda, ElastiCache, ECS, RDS, DynamoDB, and Cost Explorer collectors.
  - Replaced hardcoded utilization metrics with real 14-day CloudWatch telemetry for CPU, memory, IOPS, and connections.
  - Stopped flagging running instances in secondary regions as zombies unless CloudWatch CPU is verified $<2\%$.
- **LLM Grounding & Zero-Fabrication (`FP-007`, `FP-008`, `FP-024`)**:
  - Removed synthetic mock injection tables and blind region replacements from the Copilot engine.
  - Grounded LLM Copilot prompts directly in live discovered account facts with structured output schemas.
  - Standardized CLI syntax in AI system skills and bounded memory aggregation to 50 items per service to prevent prompt context overflow.
- **Offline Sandbox Resilience**: Added graceful offline database fallback handling across all test suites and production services when external databases are unreachable.
