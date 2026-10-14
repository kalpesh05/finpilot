# Finpilot Master Implementation Plan & Phase-Wise Tracker

> **Status:** ✅ 100% Complete & Verified
> **Coverage:** All 25 Audit Findings (`FP-001` – `FP-025`), Top 20 Backlog Items, Structured Finding Schema, and 15 Golden-Set Evaluation Scenarios (`EVAL-01` – `EVAL-15`).

---

## Live Phase-Wise Progress Tracker

| Phase | Scope | Findings Covered | Status | Verification Gate |
| :--- | :--- | :--- | :---: | :--- |
| **Phase 1** | **P0 Security, Auth, Tenant Isolation & Credential Safety** | `FP-001`, `FP-010`, `FP-017`, `FP-018`, `FP-023` | ✅ Complete | `EVAL-04`, `EVAL-15` + `auth-wall-tenant-isolation.test.ts` |
| **Phase 2** | **P0 Infrastructure Safety, Live Executor & Background Sync** | `FP-002`, `FP-003`, `FP-019`, `FP-022` | ✅ Complete | `EVAL-08` + `autopilot-center.test.ts` |
| **Phase 3** | **Cost Math, Compounding, Pricing Catalogs & Multi-Cloud Parity** | `FP-004`, `FP-006`, `FP-012`, `FP-013`, `FP-014`, `FP-015`, `FP-016` | ✅ Complete | `EVAL-01`, `EVAL-02`, `EVAL-03`, `EVAL-05`, `EVAL-07`, `EVAL-11`, `EVAL-12`, `EVAL-14` |
| **Phase 4** | **AWS Collector Pagination, Real CloudWatch Telemetry & Missing DevOps Rules** | `FP-005`, `FP-009`, `FP-011`, `FP-021`, `MI-01`..`MI-08` | ✅ Complete | `EVAL-04`, `EVAL-06`, `EVAL-09`, `EVAL-10` |
| **Phase 5** | **LLM Copilot Grounding, Prompt De-Confliction & Context Budgeting** | `FP-007`, `FP-008`, `FP-024` | ✅ Complete | `EVAL-13` + `modular-ai-system.test.ts` |
| **Phase 6** | **Report/PDF Overhaul, Structured Findings & 15-Scenario Golden-Set Evals** | `FP-020`, `FP-025` | ✅ Complete | Full `tests/run-all.ts` + `tests/eval-golden-set.test.ts` (`EVAL-01`–`EVAL-15`) |

---

## Detailed Task Breakdown by Phase

### Phase 1: P0 Security, Auth, Tenant Isolation & Credential Safety
- [x] **Task 1.1 (`FP-001`)**: Redact plaintext AWS `secretAccessKey` and direct-credential JSON blobs in `GET /api/connect` (`src/app/api/connect/route.ts:L37-L54`). Return a clean `externalId` (or `direct-connected` token) and `hasDirectCredentials: true` without exposing secret keys.
- [x] **Task 1.2 (`FP-010`)**: Remove forced `us-east-1` $\rightarrow$ `ap-southeast-1` region mutation in `src/lib/aws/tenant-credentials.ts:L53-L65` and `src/lib/aws/live-discovery.ts:L59`.
- [x] **Task 1.3 (`FP-017`)**:
  - Harden `src/middleware.ts:L31, L45-L46` to restrict static file bypasses to known asset extensions (`.svg`, `.png`, `.jpg`, `.ico`, `.css`, `.js`, `.woff2`, `.yaml`) and validate `aws_manager_session` format (`iv:tag:cipher` 3-part hex structure).
  - Fix `src/lib/tenant.ts:L13-L51` so an authenticated session with an invalid/deleted `tenantId` never falls through to another customer's tenant via `db.tenant.findFirst()`.
  - Fix cross-tenant IDOR in `src/lib/aws/remediator.ts:L51, L120`, `src/app/api/policies/route.ts:L57`, `src/app/api/copilot/sessions/route.ts:L77`, and `src/app/api/copilot/route.ts:L30` by enforcing `tenantId` ownership.
- [x] **Task 1.4 (`FP-018`)**:
  - Sanitize `token` query parameter in `src/app/api/agent/install/route.ts:L7, L18` (`^[a-zA-Z0-9_-]{8,128}$`) to prevent bash command injection.
  - Fix `analyzeServerWaste` in `src/lib/agent/analyzer.ts:L113-L159` so a server is never recommended to downsize to a 4 GB RAM VPS if its `memory.usedMb > 2800` (preventing OOM crashes).
  - Verify `X-Slack-Signature` / timestamp in `src/app/api/webhooks/slack-action/route.ts`.
- [x] **Task 1.5 (`FP-023`)**:
  - Fix `src/lib/aws/sts-client.ts:L39-L45` and `src/lib/aws/preflight-probe.ts:L77-L81` so `assumeCustomerRole` handles both encrypted (`iv:tag:cipher`) and plaintext `ExternalId` values without corrupting plaintext into `'ext-default-fallback'`.
  - Update `src/lib/aws/iam-wizard.ts:L37` to read `process.env.PLATFORM_AWS_ACCOUNT_ID || process.env.FINPILOT_AWS_ACCOUNT_ID || '123456789012'` and align `public/cloudformation/aws-cost-analyzer-role.template.yaml` with the required read-only discovery permissions.

---

### Phase 2: P0 Infrastructure Safety, Live Executor & Background Sync
- [x] **Task 2.1 (`FP-002`)**: Update `delete_orphan_ebs` in `src/lib/autopilot/live-executor.ts:L56-L66` to call `CreateSnapshotCommand` on each volume before `DeleteVolumeCommand`.
- [x] **Task 2.2 (`FP-003`)**: Update `abort_multipart_upload` (and S3 lifecycle actions) in `src/lib/autopilot/live-executor.ts:L92-L120` to fetch existing rules via `GetBucketLifecycleConfigurationCommand` and merge/append the `FinPilot-AbortIncompleteMPU-7Days` rule instead of overwriting existing bucket lifecycle rules.
- [x] **Task 2.3 (`FP-022`)**:
  - Update `src/app/api/autopilot-center/route.ts:L111-L176` to inspect `liveOutcome.error` and `liveOutcome.executedLive`; record `status: 'failed'` when an AWS SDK error occurs.
  - Update `src/lib/aws/remediator.ts:L226-L238` to use decrypted tenant direct credentials rather than host `process.env.AWS_ACCESS_KEY_ID`.
  - Deduplicate realized savings by `resourceId` and exclude `rolled_back`/`undone`/`failed` actions in `src/app/page.tsx:L107`.
- [x] **Task 2.4 (`FP-019`)**:
  - Update `src/lib/aws/compute-optimizer.ts:L10-L23, L44` to accept the tenant's target `region` instead of hardcoding `us-east-1`.
  - Update `src/app/api/sync/route.ts:L68-L95` and `src/lib/cron-scheduler.ts:L55-L105` to filter trailing 30-day spend by date (`usageDate >= thirtyDaysAgoStr`) and sync Forecast, Compute Optimizer (in tenant region), and Budgets.

---

### Phase 3: Cost Math, Compounding, Pricing Catalogs & Multi-Cloud Parity
- [x] **Task 3.1 (`FP-004`, `FP-012`)**:
  - Remove hardcoded spend multipliers (`0.28`, `0.25`, `0.35`, `0.32`, `0.45`, `0.18`) from `buildPlainEnglishServiceAudit` and `estimatedRecoverableMonthly` in `src/app/api/reports/route.ts:L492-L505, L741-L850` so savings reflect strictly verified findings.
  - Group MoM spend in `src/app/api/reports/route.ts:L114-L162` by calendar month (`YYYY-MM`) rather than array midpoint when multi-month snapshots exist.
- [x] **Task 3.2 (`FP-006`)**:
  - Implement sequential compounding (`remainingCost = cost - stepSavings`) per resource in:
    - `src/lib/ecs/ecs-engine.ts:L46-L141`
    - `src/lib/serverless/serverless-engine.ts:L28-L116`
    - `src/lib/elasticache/elasticache-engine.ts:L57-L141`
    - `src/lib/opensearch/opensearch-engine.ts:L69-L151`
    - `src/lib/aws/rds-client.ts:L165-L200`
  - Deduplicate candidates by `resourceId` in `src/lib/recommendations/action-ranker.ts`.
  - Deduct right-sizing/waste reductions in `src/lib/aws/savings-plans.ts` and `src/lib/sp-autopilot/commitment-engine.ts` before sizing Savings Plan commitments, and standardize `730` hours/month in `commitment-engine.ts:L226`.
- [x] **Task 3.3 (`FP-015`, `FP-016`)**:
  - Fix RDS (`src/lib/aws/rds-client.ts:L100-L114`) and ElastiCache (`src/lib/aws/live-discovery.ts:L923-L928`) pricing tables so `2xlarge`, `4xlarge`, `8xlarge`, `12xlarge`, `16xlarge` and `r6g`/`m6g`/`r6i` families are accurately priced.
  - Fix `getEquivalentTypes` in `src/lib/ec2-modernizer/modernizer-engine.ts:L66-L88` to map `m5`/`m6i` $\rightarrow$ `m6a`/`m7g`, `r5`/`r6i` $\rightarrow$ `r6a`/`r7g`, `c5`/`c6i` $\rightarrow$ `c6a`/`c7g`.
  - Account for `gp3` extra throughput cost (`+125 MB/s = $5.00/mo`) when migrating large `gp2` volumes ($\ge 334\text{ GB}$) in `src/lib/aws/live-discovery.ts` and fix `0.08` $\rightarrow$ `0.20` savings multiplier in `src/lib/devops/iac-analyzer.ts:L294`.
  - Fix $\sqrt{N}$ multi-day confidence interval scaling and normal CDF breach probability calculation in `src/lib/forecast/forecast-engine.ts:L90-L148`.
- [x] **Task 3.4 (`FP-012`, `FP-013`, `FP-014`)**:
  - Fix GCP `c2d-highcpu-4` (4 vCPU, 8 GB RAM) parity and valid Azure `Standard_L8s_v3` SKU in `src/lib/migration/instance-catalog.ts:L57-L81, L135-L159`.
  - Update `src/lib/migration/tco-calculator.ts:L55, L138, L186-L246` to prevent `size = 0` boot disks in Terraform, scale migration engineering hours with instance/storage scale, and respect high-IOPS/archive storage tiers.
  - Filter AWS trailing 30-day snapshots and fix `categorizeService` in `src/lib/providers/multicloud-manager.ts:L11-L24, L95-L102`.
  - Fix `src/lib/migration/mysql-migration-engine.ts:L36-L65, L97, L309` (Aurora `modify-db-cluster-parameter-group`, RDS parameter group read-only lock, secret env vars, and `averageWriteRateMbPerSec` lag calculation).

---

### Phase 4: AWS Collector Pagination, Real CloudWatch Telemetry & Missing DevOps Rules
- [x] **Task 4.1 (`FP-011`)**: Add `NextToken` / `NextMarker` / `LastEvaluatedTableName` / `NextPageToken` pagination loops in `src/lib/aws/live-discovery.ts`, `src/lib/aws/rds-client.ts`, `src/lib/aws/cost-explorer.ts`, `src/lib/aws/compute-optimizer.ts`, and `src/lib/aws/multi-region-scanner.ts`.
- [x] **Task 4.2 (`FP-005`)**:
  - Enrich `fetchLiveEc2Fleet`, `fetchLiveLambdaFunctions`, `fetchLiveElastiCacheClusters`, and `fetchLiveEcsServices` in `src/lib/aws/live-discovery.ts` with real CloudWatch metric queries and `DescribeTaskDefinitionCommand` (with safe fallback only when CloudWatch returns no datapoints).
  - Enrich `fetchLiveRdsInstances`, `fetchLiveDynamoTables`, and `ingestRdsInstanceDetails` in `src/lib/aws/rds-client.ts` with real CloudWatch `CPUUtilization`, `FreeableMemory`, `DatabaseConnections`, `ReadIOPS`/`WriteIOPS`, and DynamoDB GSI / consumed capacity metrics.
- [x] **Task 4.3 (`FP-009`)**: Fix `scanRegionWaste` in `src/lib/aws/multi-region-scanner.ts:L247-L282` so running instances in secondary regions are only flagged as zombies if CloudWatch 14-day CPU is $< 2\%$, priced using `EC2_HOURLY_PRICING_MAP`, and typed as `'ec2_instance'`.
- [x] **Task 4.4 (`FP-021`, `MI-01`..`MI-08`)**:
  - Stop fabricating hardware retirement alerts on `liveFleet[0]` in `src/lib/health-events/health-engine.ts:L451-L467`.
  - Fix `src/lib/trusted-advisor/advisor-engine.ts:L435-L509` to filter EC2 by low CPU (`< 10%`), sum actual EBS/EIP waste, and check S3 public access safely.
  - Fix tenant-scoped IDs in `src/lib/devops/drift-detector.ts:L68-L135` and pass live waste items to `src/lib/cleanup/executor.ts:L57-L102`.
  - Add deterministic detection in `live-discovery.ts` / `rds-client.ts` for idle NAT Gateways, over-provisioned `gp3` IOPS/throughput, unused DynamoDB GSIs, and non-prod off-hours scheduling.

---

### Phase 5: LLM Copilot Grounding, Prompt De-Confliction & Context Budgeting
- [x] **Task 5.1 (`FP-008`)**: Remove the fake EBS/EIP/EC2 table injection regexes (`L137-L195`) and blind `us-east-1` replacement (`L95`) in `sanitizeAndElevateAssistantReply` (`src/lib/ai/copilot-engine.ts:L76-L202`), and replace hardcoded metrics in `src/lib/ai/deterministic-data-layer.ts:L114-L150` with live RDS telemetry.
- [x] **Task 5.2 (`FP-007`)**: Update `processCopilotQuery` in `src/lib/ai/copilot-engine.ts` so that when `GEMINI_API_KEY` or `OPENAI_API_KEY` is present, queries invoke `tryExternalLLM` with `composeModularAgentContext` + deterministic account facts, while retaining the deterministic template engine when no external LLM key is configured.
- [x] **Task 5.3 (`FP-024`)**:
  - Remove generic `<PLACEHOLDER>` tokens and `describe-*` read CLI commands from `src/ai-system/skills/**/*.md` and `src/ai-system/skill-synthesizer.ts`.
  - Remove hardcoded `'683398733618'` and `'stage9stackby-provisioned-cluster'` defaults from `copilot-engine.ts`, `memory-aggregator.ts`, `preflight-probe.ts`, and `terraform-exporter.ts`.
  - Filter `memory-aggregator.ts:L62` to 30 days and cap per-service resource lists to top-50 by spend/waste to prevent prompt context overflow.

---

### Phase 6: Report/PDF Overhaul, Structured Findings & 15-Scenario Golden-Set Evals
- [x] **Task 6.1 (`FP-020`)**:
  - Render full structured finding fields (`utilizationEvidence`, `annualSavings`, `riskTier`, `confidencePercent`, `dryRunCommand`, `rollbackCommand`, `priority`, `owner`, `status`) and audit-over-audit delta summary in `src/app/api/reports/route.ts` and `src/app/reports/page.tsx`.
  - Fix print/PDF CSS in `src/app/reports/page.tsx` and `src/app/globals.css` (`no-print` on `L1220`, `.print-avoid-break` on sections/tables, `print:overflow-visible` on table wrappers, high-contrast `print:` badge overrides).
  - Add RFC-4180 CSV quote escaping in `src/app/reports/page.tsx:L453-L488`.
  - Fix `document.createElement('link')` $\rightarrow$ `document.createElement('a')` in `src/app/architecture/page.tsx:L88`.
  - Wire `src/lib/reports/digest-generator.ts:L91-L132` to dynamic tenant recommendations and drift counts.
- [x] **Task 6.2 (`FP-025`)**:
  - Implement `tests/eval-golden-set.test.ts` covering all 15 scenarios (`EVAL-01` through `EVAL-15` from `docs/audit/eval-plan.md`).
  - Register `tests/eval-golden-set.test.ts` in `tests/run-all.ts` and verify that all existing + new test suites pass with 0 errors.
