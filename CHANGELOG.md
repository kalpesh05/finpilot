# Changelog

All notable changes to Finpilot are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
