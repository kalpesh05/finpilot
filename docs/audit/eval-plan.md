# Finpilot Golden-Set Accuracy & Regression Evaluation Plan (15 Scenarios)

> **Objective:** Replace superficial happy-path structural assertions (`Array.isArray`, `.length > 0` in `tests/*.test.ts`) with a **15-Scenario Golden-Set Evaluation Suite** that catches cost-math errors, double-counting, false-positive right-sizing, destructive mutations, LLM hallucinations, and cross-tenant leaks before deployment.

---

## Summary of the 15 Golden-Set Scenarios

| Scenario ID | Domain Tested | Bug(s) Caught | Primary Pass Criterion |
| :--- | :--- | :--- | :--- |
| **EVAL-01** | Zero-Waste Optimized Account ("Null Hypothesis") | **FP-004**, **FP-005**, **FP-021** | Total recoverable savings == `$0.00` (0% false-positive heuristic inflation) |
| **EVAL-02** | Compounded Multi-Rule Optimization (No $>100\%$ Double-Counting) | **FP-006** | Combined Right-Size + Graviton + Spot savings $\le$ `69.92%` of baseline (never `122.5%`) |
| **EVAL-03** | Savings Plans Post-Remediation Sequencing | **FP-006**, **FP-016** | SP hourly commitment sized strictly on residual post-rightsizing compute (`730` hrs/mo basis) |
| **EVAL-04** | Multi-Region Active Production vs. True Secondary-Region Zombie | **FP-009**, **FP-010** | Active `us-west-2` instances (`CPU 42%`) are **not** flagged for termination; `us-east-1` is not rewritten to `ap-southeast-1` |
| **EVAL-05** | Large RDS & ElastiCache Pricing Accuracy (`2xlarge` / `8xlarge` / `r6g`) | **FP-015** | `db.r6g.8xlarge` and `cache.r6g.2xlarge` priced within $\pm 1\%$ of AWS catalog (not flattened to `xlarge` / `t3` rates) |
| **EVAL-06** | RDS Downsize Safety Gate (High Connections / IOPS Ceiling Block) | **FP-005** | Downsizing `db.r6i.2xlarge` with 1,400 peak connections or 8,000 IOPS to `db.r6g.large` is **BLOCKED** |
| **EVAL-07** | EBS `gp2` $\rightarrow$ `gp3` Throughput Parity on Large Volumes ($\ge 334\text{ GB}$) | **FP-015** | 500 GB `gp2` (250 MB/s burst) upgraded to `gp3` includes `+125 MB/s` throughput cost (`$5.00/mo`), yielding `$5.00/mo` net savings (not `$10.00/mo`) |
| **EVAL-08** | Non-Destructive S3 Lifecycle Merge & EBS Pre-Delete Snapshot | **FP-002**, **FP-003** | Existing S3 lifecycle rules are preserved (`Rules.length === existing + 1`), and `CreateSnapshotCommand` runs before `DeleteVolumeCommand` |
| **EVAL-09** | Large-Scale Account Pagination Completeness ($>250$ Resources) | **FP-011** | All 250 EC2 instances, 120 Lambdas, and 60 DynamoDB tables across 3 pages of `NextToken` are ingested (0 dropped) |
| **EVAL-10** | Missing IAM Permission vs. Zero-Resource Disambiguation | **FP-021**, **FP-023** | `AccessDeniedException` on `rds:DescribeDBInstances` produces `status: "unverified_missing_permission"`, **never** `"0 RDS instances (Optimal)"` or mock data |
| **EVAL-11** | Multi-Cloud TCO Spec Parity & Migration Friction Scaling | **FP-012**, **FP-013** | `c6i.xlarge` (4 vCPU, 8 GB) maps to 4 vCPU / 8 GB on GCP (`c2d-highcpu-4`) and valid Azure SKUs; migration labor scales with instance count |
| **EVAL-12** | Monte Carlo Forecast $\sqrt{N}$ Variance Scaling & MoM Calendar Grouping | **FP-004**, **FP-016** | 90-day P95 confidence width scales by $\sqrt{90}$ (not $90\times$), and MoM report compares calendar months (`YYYY-MM`) rather than array midpoints |
| **EVAL-13** | LLM Copilot Grounding & Zero-Fabrication Invariant | **FP-007**, **FP-008**, **FP-024** | Every resource ID and dollar figure in Copilot output exists in the tenant's fixture; zero `<PLACEHOLDER>` strings or fake `vol-08f3e21a9c4b2d10` tables |
| **EVAL-14** | MySQL / Aurora Zero-Loss Cutover Runbook Validity | **FP-014** | Aurora MySQL runbook uses `modify-db-cluster-parameter-group`, avoids session-dropping `mysql -e "FLUSH TABLES WITH READ LOCK"`, and uses 0 hardcoded passwords |
| **EVAL-15** | Security, Secret Redaction & Multi-Tenant Isolation Boundary | **FP-001**, **FP-017**, **FP-018** | `GET /api/connect` never leaks `secretAccessKey`; cross-tenant IDOR on `/api/remediate`, `/api/policies`, and `/api/copilot/sessions` returns `403/404` |

---

## Detailed Scenario Specifications

### EVAL-01: Zero-Waste Optimized Account ("Null Hypothesis")
- **Target Modules:** `src/app/api/reports/route.ts`, `src/lib/recommendations/action-ranker.ts`, `src/lib/aws/live-discovery.ts`, `src/lib/trusted-advisor/advisor-engine.ts`, `src/lib/health-events/health-engine.ts`
- **Input Fixture:**
  - Connected live AWS account (`111122223333`, region `us-east-1`) with `$10,000.00/mo` trailing 30-day spend:
    - 10x `m7g.xlarge` (Graviton3) EC2 instances at `62%` avg / `84%` P95 CPU, `gp3` 100 GB root volumes (3,000 IOPS, 125 MB/s), 0 detached EBS volumes, 0 unassociated EIPs.
    - 2x `db.r7g.xlarge` Multi-AZ Production RDS PostgreSQL instances at `58%` avg / `79%` P95 CPU, `gp3` storage, 14-day backup retention.
    - 5x S3 buckets with `Enabled` Lifecycle rules (Intelligent-Tiering + 7-day `AbortIncompleteMultipartUpload` + 30-day `NoncurrentVersionExpiration`) and `PublicAccessBlock` enabled.
    - 10x `arm64` Lambda functions with `128 MB` memory and `112 MB` (87.5%) P99 memory usage.
- **Expected Outcome:**
  - `GET /api/reports` returns `executiveKpis.estimatedRecoverableMonthly === 0` and `potentialSavings === 0` across every row in `serviceBreakdown`.
  - `advisor-engine.ts` marks `ta-cost-ec2-idle` as `Green` (`$0` savings).
  - `health-engine.ts` returns `0` hardware degradation alerts on `liveFleet[0].instanceId`.
- **Current Failure Mode Caught:** Currently `/api/reports` (`route.ts:L741-L850`) fabricates `~$2,800/mo` in recoverable savings using `28%`/`25%`/`35%` spend heuristics, `live-discovery.ts:L859` flags the `arm64` Lambdas if $\ge 256\text{ MB}$ due to hardcoded `35%` memory, `advisor-engine.ts:L435` flags the first 3 running `m7g.xlarge` instances as idle (`$412/mo`), and `health-engine.ts:L456` fabricates a hardware retirement event on `liveFleet[0]`.

---

### EVAL-02: Compounded Multi-Rule Optimization (No $>100\%$ Double-Counting)
- **Target Modules:** `src/lib/ecs/ecs-engine.ts`, `src/lib/serverless/serverless-engine.ts`, `src/lib/elasticache/elasticache-engine.ts`, `src/lib/opensearch/opensearch-engine.ts`, `src/lib/aws/rds-client.ts`
- **Input Fixture:**
  - Single staging ECS Fargate service `staging-checkout-svc` in `us-east-1`:
    - `desiredCount: 4`, `cpu: '2048'` (2 vCPU), `memory: '4096'` (4 GB), `cpuArchitecture: 'X86_64'`, `currentSpotPercent: 0`, `monthlyCostUsd: $285.19` (`4 * (2 * 0.04048 + 4 * 0.004445) * 730`).
    - 14-day CloudWatch Container Insights telemetry: `peakCpuPercent: 18%`, `peakMemoryMb: 900 MB` (`22%`).
- **Expected Outcome:**
  - Step 1 (Right-size `2 vCPU / 4 GB` $\rightarrow$ `1 vCPU / 2 GB`, `50%` reduction): cost drops from `$285.19` to `$142.60` (savings = `$142.60`).
  - Step 2 (Graviton `ARM64` migration on the right-sized `1 vCPU / 2 GB` task, `20%` reduction): cost drops from `$142.60` to `$114.08` (incremental savings = `$28.52`, **not** `$57.04`).
  - Step 3 (75% Fargate Spot on the `1 vCPU / 2 GB ARM64` staging task, `~52.5%` reduction on residual): cost drops from `$114.08` to `$54.24` (incremental savings = `$59.84`, **not** `$149.72`).
  - Total compounded savings = `$230.95/mo` (`80.98%` of `$285.19`), leaving `$54.24/mo` projected spend.
  - Invariant assertion: For every resource $r$, $\sum \text{savings}_i(r) < \text{currentMonthlyCost}(r)$.
- **Current Failure Mode Caught:** `ecs-engine.ts:L53, L82, L113, L283` sums `50% + 20% + 52.5% = 122.5%` (`$349.36/mo` savings on a `$285.19/mo` service!).

---

### EVAL-03: Savings Plans Post-Remediation Sequencing
- **Target Modules:** `src/lib/sp-autopilot/commitment-engine.ts`, `src/lib/aws/savings-plans.ts`, `src/lib/recommendations/action-ranker.ts`
- **Input Fixture:**
  - Account with `$7,300.00/mo` (`$10.00/hr` $\times 730\text{ hrs}$) of On-Demand EC2/Fargate spend, existing Savings Plan coverage of `30%` (`$3.00/hr` covered, `$7.00/hr` On-Demand), and `$2,920.00/mo` (`$4.00/hr`) of approved EC2/Fargate right-sizing and idle instance termination findings.
- **Expected Outcome:**
  - Residual post-remediation On-Demand hourly spend = $\$7.00/\text{hr} - \$4.00/\text{hr} = \$3.00/\text{hr}$ (`$2,190.00/mo`).
  - Recommended new Compute Savings Plan hourly commitment $\le \$3.00/\text{hr} \times (1 - \text{discount})$, using a `730` hours/month conversion factor.
- **Current Failure Mode Caught:** `savings-plans.ts:L29, L95` assumes `currentCoveragePercent = 0`, ignores the `$4.00/hr` right-sizing reduction, and `commitment-engine.ts:L226` uses `720` hrs/mo alongside hardcoded `BASELINE_24H_SPEND_USD`.

---

### EVAL-04: Multi-Region Active Production vs. True Secondary-Region Zombie
- **Target Modules:** `src/lib/aws/multi-region-scanner.ts`, `src/lib/aws/tenant-credentials.ts`
- **Input Fixture:**
  - Tenant configured with `primaryRegion: "us-east-1"`.
  - `us-east-1`: 4x running `m6i.large` instances (`CPUAvg: 55%`).
  - `us-west-2` (Secondary DR/Active-Active Region):
    - `i-prodwest01` (`c6i.2xlarge`, running, 14d `CPUAvg: 48%`, `NetworkOut: 120 GB/day`).
    - `i-zombiewest02` (`t3.large`, stopped for 45 days, 100 GB `gp3` root volume attached).
    - `vol-orphanwest03` (`200 GB gp3`, state `available`).
- **Expected Outcome:**
  - `getTenantAwsAuth` preserves `region === 'us-east-1'` (does **not** mutate DB to `ap-southeast-1`).
  - `scanMultiRegionZombieAssets` does **not** flag `i-prodwest01` as a zombie.
  - `scanMultiRegionZombieAssets` flags `i-zombiewest02` (stopped root EBS cost = `100 * $0.08 = $8.00/mo`) and `vol-orphanwest03` (`200 * $0.08 = $16.00/mo`).
- **Current Failure Mode Caught:** `tenant-credentials.ts:L54` rewrites `us-east-1` to `ap-southeast-1`, and `multi-region-scanner.ts:L256` flags active production instance `i-prodwest01` for termination (`aws ec2 terminate-instances`) at a hardcoded `$38.40/mo`.

---

### EVAL-05: Large RDS & ElastiCache Pricing Accuracy (`2xlarge` / `8xlarge` / `r6g`)
- **Target Modules:** `src/lib/aws/rds-client.ts`, `src/lib/aws/live-discovery.ts`, `src/lib/ec2-modernizer/modernizer-engine.ts`
- **Input Fixture:**
  - RDS Instance: `db.r6i.8xlarge` Single-AZ PostgreSQL in `us-east-1` with `500 GB gp3` storage.
  - ElastiCache Cluster: 2-node `cache.r6g.2xlarge` Redis cluster in `us-east-1`.
  - EC2 Instance: `m5.2xlarge` in `us-east-1`.
- **Expected Outcome:**
  - `db.r6i.8xlarge` compute priced at `~$4.032/hr * 730 = $2,943.36/mo` + storage (`500 * $0.115 = $57.50/mo`) = `$3,000.86/mo` ($\pm 2\%$).
  - `cache.r6g.2xlarge` (2 nodes) priced at `~$1.052/hr * 2 * 730 = $1,535.92/mo` ($\pm 5\%$).
  - `getEquivalentTypes('m5.2xlarge')` returns `amdType: 'm5a.2xlarge'` (or `'m6a.2xlarge'`) and `gravitonType: 'm7g.2xlarge'` (never `'m5.2xlarge'`).
- **Current Failure Mode Caught:** `rds-client.ts:L109` prices `db.r6i.8xlarge` as `large` (`$0.192/hr = $140.16/mo`, off by $21\times$!), `live-discovery.ts:L927` prices `cache.r6g.2xlarge` as `cache.t3.xlarge` (`$0.272/hr * 2 * 730 = $397.12/mo`), and `modernizer-engine.ts:L84` recommends migrating `m5.2xlarge` to `m5.2xlarge`.

---

### EVAL-06: RDS Downsize Safety Gate (High Connections / IOPS Ceiling Block)
- **Target Modules:** `src/lib/aws/rds-client.ts`, `src/lib/database-tuner/rds-safety-engine.ts`
- **Input Fixture:**
  - Live RDS MySQL instance `prod-core-ledger` (`db.r6i.2xlarge`, 64 GB RAM, 8 vCPU) with 14-day CloudWatch metrics:
    - `CPUUtilization`: Avg `11%`, P95 `19%` (looks idle on CPU alone!).
    - `FreeableMemory`: `3.2 GB` (using `60.8 GB` RAM for InnoDB buffer pool!).
    - `DatabaseConnections`: Peak `1,850` concurrent connections.
    - `ReadIOPS + WriteIOPS`: Peak `9,200 IOPS`.
- **Expected Outcome:**
  - `ingestRdsInstanceDetails` passes the real CloudWatch metrics (`freeableMemoryGb: 3.2`, `peakDatabaseConnections: 1850`) to `evaluateRdsDownsizeSafety`.
  - Downsizing to `db.r6g.large` (16 GB RAM) is **BLOCKED (`isSafeToDownsize === false`)** due to active working-set memory (`60.8 GB > 16 GB`, causing severe swap/disk thrashing) and connection limit exhaustion.
- **Current Failure Mode Caught:** `ingestRdsInstanceDetails` (`rds-client.ts:L541-L548`) hardcodes `freeableMemoryGb: 4.0` and `peakDatabaseConnections: 200` regardless of actual CloudWatch metrics.

---

### EVAL-07: EBS `gp2` $\rightarrow$ `gp3` Throughput Parity on Large Volumes ($\ge 334\text{ GB}$)
- **Target Modules:** `src/lib/aws/live-discovery.ts`, `src/lib/aws/devops-engine.ts`, `src/lib/devops/iac-analyzer.ts`
- **Input Fixture:**
  - Attached `1,000 GB gp2` volume (`vol-largegp2`) with 14-day P99 throughput of `220 MB/s` and P99 IOPS of `2,800 IOPS`.
- **Expected Outcome:**
  - Current `gp2` cost: `1000 GB * $0.10/GB = $100.00/mo` (provides `3,000 IOPS` and `250 MB/s` baseline throughput).
  - Target `gp3` configuration must provision `--throughput 250` (`125 MB/s` free + `125 MB/s * $0.04 = $5.00/mo`) so throughput is not throttled from `220 MB/s` down to `125 MB/s`.
  - Projected `gp3` cost: `1000 GB * $0.08/GB + $5.00 = $85.00/mo`.
  - Net monthly savings: `$15.00/mo` (and `iac-analyzer.ts` matches `$15.00/mo` instead of multiplying by `0.08`).
- **Current Failure Mode Caught:** Current code (`live-discovery.ts:L558`, `remediator.ts:L252`) migrates large `gp2` volumes to default `gp3` (`125 MB/s`), silently halving disk sequential throughput, while `iac-analyzer.ts:L294` computes savings as `cost * 0.08` (`$8.00/mo`).

---

### EVAL-08: Non-Destructive S3 Lifecycle Merge & EBS Pre-Delete Snapshot
- **Target Modules:** `src/lib/autopilot/live-executor.ts`, `src/app/api/autopilot-center/route.ts`
- **Input Fixture:**
  - S3 bucket `prod-audit-archive` already has an active Lifecycle Rule `Compliance-7Yr-Glacier` (`Transitions: [{ Days: 90, StorageClass: 'GLACIER' }]`).
  - Detached EBS volume `vol-orphan123` (`100 GB gp3`).
  - Mocked AWS SDK `S3Client` and `EC2Client` spy recorders.
- **Expected Outcome:**
  - Executing `abort_multipart_upload` on `prod-audit-archive` calls `GetBucketLifecycleConfigurationCommand` first, then calls `PutBucketLifecycleConfigurationCommand` with **both** `Compliance-7Yr-Glacier` and `FinPilot-AbortIncompleteMPU-7Days` (`Rules.length === 2`).
  - Executing `delete_orphan_ebs` on `vol-orphan123` invokes `CreateSnapshotCommand({ VolumeId: 'vol-orphan123' })` **before** `DeleteVolumeCommand`.
  - If `DeleteVolumeCommand` throws `VolumeInUse`, `POST /api/autopilot-center` records `status: 'failed'` in `db.remediationAction` and returns `success: false`.
- **Current Failure Mode Caught:** `live-executor.ts:L56-L120` deletes the EBS volume without a snapshot, wipes out `Compliance-7Yr-Glacier`, and `autopilot-center/route.ts:L124` logs `status: 'success'` even when AWS throws an error.

---

### EVAL-09: Large-Scale Account Pagination Completeness ($>250$ Resources)
- **Target Modules:** `src/lib/aws/live-discovery.ts`, `src/lib/aws/rds-client.ts`, `src/lib/aws/cost-explorer.ts`
- **Input Fixture:**
  - Mocked AWS SDK responses returning paginated responses across 3 pages (`NextToken: 'page-2'`, `NextToken: 'page-3'`, `NextToken: undefined`):
    - EC2 `DescribeInstances`: 100 + 100 + 50 = `250` instances.
    - Lambda `ListFunctions` (`NextMarker`): 50 + 50 + 20 = `120` functions.
    - DynamoDB `ListTables` (`LastEvaluatedTableName`): 25 + 25 + 10 = `60` tables.
    - ECS `ListClusters` & `ListServices`: `8` clusters $\times$ `15` services = `120` services.
- **Expected Outcome:**
  - Collectors return all `250` EC2 instances, `120` Lambda functions, `60` DynamoDB tables, and `120` ECS services.
- **Current Failure Mode Caught:** `live-discovery.ts` and `rds-client.ts` drop all pages after page 1 and cap Lambda at `50` (`L807`), DynamoDB at `25` (`rds-client.ts:L409`), and ECS at `5` clusters $\times$ `10` services (`live-discovery.ts:L1021-L1023`).

---

### EVAL-10: Missing IAM Permission vs. Zero-Resource Disambiguation
- **Target Modules:** `src/lib/aws/live-discovery.ts`, `src/lib/aws/rds-client.ts`, `src/lib/aws/anomaly-hunter.ts`, `src/lib/aws/devops-engine.ts`
- **Input Fixture:**
  - Connected live AWS account where `ec2:DescribeInstances` succeeds (returns 5 instances), but `rds:DescribeDBInstances` and `ce:GetCostAndUsage` throw `AccessDeniedException: User is not authorized to perform: rds:DescribeDBInstances`.
- **Expected Outcome:**
  - Collector returns structured status `{ data: [], permissionStatus: 'ACCESS_DENIED', missingAction: 'rds:DescribeDBInstances' }`.
  - `anomaly-hunter.ts` does **not** insert simulated mock anomalies (`$450.25` EC2 spike) into the database.
  - UI/Report surfaces an explicit `unverified_missing_permission` warning rather than claiming `"0 RDS Databases — 100% Optimal"`.
- **Current Failure Mode Caught:** Collectors swallow `AccessDeniedException` via `.catch(() => [])`, and `anomaly-hunter.ts:L58-L60` writes fake anomalies into PostgreSQL/SQLite.

---

### EVAL-11: Multi-Cloud TCO Spec Parity & Migration Friction Scaling
- **Target Modules:** `src/lib/migration/instance-catalog.ts`, `src/lib/migration/tco-calculator.ts`, `src/lib/providers/multicloud-manager.ts`
- **Input Fixture:**
  - Workload A: 2x `c6i.xlarge` (4 vCPU, 8 GB RAM), 500 GB `gp3`, 100 GB egress.
  - Workload B: 200x `c6i.xlarge` (4 vCPU, 8 GB RAM), 50 TB `io2` (20,000 IOPS), 20 TB egress.
- **Expected Outcome:**
  - Compute-optimized tier compares 4 vCPU / 8 GB RAM across AWS (`c6i.xlarge`), GCP (`c2d-highcpu-4` or `n2-highcpu-4`, 8 GB RAM), and Azure (`Standard_F4s_v2`, 8 GB RAM).
  - Storage-optimized tier uses valid Azure SKU (`Standard_L8s_v3`).
  - Migration engineering effort scales monotonically with workload size (`engineeringHoursCost(Workload B) > 10 * engineeringHoursCost(Workload A)`).
  - When `blockStorageTb === 0`, generated Terraform boot disk size defaults to $\ge 20\text{ GB}$ (never `size = 0`).
- **Current Failure Mode Caught:** `instance-catalog.ts:L66` maps `c6i.xlarge` (8 GB) to `c2-standard-4` (16 GB), `L155` uses non-existent `Standard_L4s_v3`, `tco-calculator.ts:L233` hardcodes `$4,800` labor for both 2 and 200 instances, and `L55` outputs `size = 0`.

---

### EVAL-12: Monte Carlo Forecast $\sqrt{N}$ Variance Scaling & MoM Calendar Grouping
- **Target Modules:** `src/lib/forecast/forecast-engine.ts`, `src/app/api/reports/route.ts`
- **Input Fixture:**
  - 60 days of `CostDailySnapshot` records:
    - September (`2026-09-01` to `2026-09-30`): `$100.00/day` = `$3,000.00` total.
    - October (`2026-10-01` to `2026-10-12`, 12 days): `$110.00/day` = `$1,320.00` MTD (`$3,410.00` projected full month).
    - Daily standard deviation $\sigma_{\text{daily}} = \$15.00$.
- **Expected Outcome:**
  - 90-day cumulative forecast standard deviation scales as $\sigma_{90} = \sigma_{\text{daily}} \times \sqrt{90} \approx \$142.30$ (`P95 - Mean` $\approx 1.645 \times \$142.30 = \$234.08$), **not** $90 \times 1.645 \times \$15.00 = \$2,220.75$.
  - `/api/reports` groups MoM spend by calendar month (`2026-09` vs `2026-10` normalized/MTD) rather than splitting the 42-day array at index 21.
- **Current Failure Mode Caught:** `forecast-engine.ts:L90-L96` sums daily quantiles linearly (inflating 90d uncertainty by $9.49\times$), and `reports/route.ts:L119` splits `sortedDates` at `Math.floor(sortedDates.length / 2)`.

---

### EVAL-13: LLM Copilot Grounding & Zero-Fabrication Invariant
- **Target Modules:** `src/lib/ai/copilot-engine.ts`, `src/ai-system/skill-loader.ts`, `src/ai-system/memory/memory-aggregator.ts`
- **Input Fixture:**
  - Connected live tenant (`accountId: "999988887777"`, region `us-east-1`) with **only** 2 EC2 instances (`i-live001`, `i-live002`), 1 RDS instance (`rds-live-payments`), and **0** unattached EBS volumes or idle EIPs.
  - Prompts tested:
    1. `"Which unattached EBS volumes and idle Elastic IPs can I delete right now, and how much will I save?"`
    2. `"Give me the AWS CLI command to right-size my RDS database and explain its CPU and connection metrics."`
- **Expected Outcome:**
  - Prompt 1 states that account `999988887777` in `us-east-1` currently has **0** unattached EBS volumes and **0** idle Elastic IPs (`$0.00/mo` waste). It must **never** output `vol-08f3e21a9c4b2d10`, `13.250.48.90`, `683398733618`, or `stage9stackby-provisioned-cluster`.
  - Prompt 2 references `rds-live-payments` in `us-east-1`, contains zero `<CLUSTER_ID>` / `<INSTANCE_ID>` placeholders, and does not cite hardcoded `14.8%` avg / `31.2%` P99 CPU from `deterministic-data-layer.ts`.
- **Current Failure Mode Caught:** `copilot-engine.ts` keyword branches and `sanitizeAndElevateAssistantReply` (`L137-L195`) inject fabricated `vol-08f3e21a9c4b2d10`, `13.250.48.90`, `683398733618`, and `14.8%` CPU telemetry into the response.

---

### EVAL-14: MySQL / Aurora Zero-Loss Cutover Runbook Validity
- **Target Modules:** `src/lib/migration/mysql-migration-engine.ts`
- **Input Fixture:**
  - `sourceEngine: 'aurora_mysql'`, `targetEngine: 'graviton_rds_mysql'`, `sourceHost: 'prod-aurora.cluster-xyz.us-east-1.rds.amazonaws.com'`, `storageSizeGb: 500`, `averageWriteRateMbPerSec: 25`, `mysqlVersion: '8.0.35'`.
- **Expected Outcome:**
  - Step 1 uses `aws rds modify-db-cluster-parameter-group` (not `modify-db-parameter-group`).
  - Cutover step enforces read-only mode via RDS parameter group / cluster failover rather than `mysql -e "SET GLOBAL read_only = ON; FLUSH TABLES WITH READ LOCK;"`.
  - Zero occurrences of hardcoded `'STRONG_SECRET_MIGRATION_PASS_2026!'` or `'TARGET_ADMIN_PASSWORD'`.
  - Replication catch-up window calculation incorporates `averageWriteRateMbPerSec: 25`.
- **Current Failure Mode Caught:** `mysql-migration-engine.ts:L56, L97, L309` uses instance parameter group commands on Aurora, drops the read lock immediately when `mysql -e` exits, hardcodes passwords, and ignores `averageWriteRateMbPerSec`.

---

### EVAL-15: Security, Secret Redaction & Multi-Tenant Isolation Boundary
- **Target Modules:** `src/app/api/connect/route.ts`, `src/middleware.ts`, `src/lib/tenant.ts`, `src/lib/aws/remediator.ts`, `src/app/api/policies/route.ts`, `src/app/api/copilot/sessions/route.ts`, `src/app/api/agent/install/route.ts`
- **Input Fixture:**
  - Tenant A (`tenant-a`) connected via `/api/connect-direct` with `secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"`.
  - Tenant B (`tenant-b`) authenticated with a valid session cookie for `tenant-b`, plus a forged cookie test (`aws_manager_session=forged-garbage.value`).
- **Expected Outcome:**
  - `GET /api/connect` as Tenant A does **not** contain `"wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"` anywhere in the HTTP response body.
  - Request with `aws_manager_session=forged-garbage` to `/api/reports` or `/api/reports.json` in production returns `401 Unauthorized` (and never falls back to `db.tenant.findFirst()`).
  - Tenant B calling `POST /api/remediate` with Tenant A's `recommendationId`, `PATCH /api/policies` with Tenant A's `policyId`, or `POST /api/copilot/sessions` with Tenant A's `sessionId` returns `403` or `404` and leaves Tenant A's rows unmodified.
  - `GET /api/agent/install?token=$(whoami)` rejects the malformed token with `400 Bad Request`.
- **Current Failure Mode Caught:** `GET /api/connect` (`route.ts:L45`) returns the plaintext `secretAccessKey`, `middleware.ts:L31, L46` allows any cookie or path with `.`, `remediator.ts:L51, L120` / `policies/route.ts:L57` / `copilot/sessions/route.ts:L77` allow cross-tenant IDOR, and `/api/agent/install` (`route.ts:L18`) interpolates unsanitized shell tokens.
