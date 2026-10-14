# Finpilot System Architecture Map & Phase 1–2 Audit

> **Scope:** Read-only principal engineering audit of the Finpilot codebase (`Next.js 14 App Router` + `Prisma` + `AWS SDK v3` + `Gemini / OpenAI REST`). Every claim is backed by verified `file:line` citations.

---

## 1. High-Level System Topology

```mermaid
flowchart TD
    subgraph Client["Next.js App Router UI (src/app/*/page.tsx)"]
        UI_Dash["Dashboard & Service Tuners\n(src/app/page.tsx, ec2-autopilot, database-tuner, etc.)"]
        UI_Copilot["Ambient Copilot Drawer & Chat\n(src/components/AmbientCopilotDrawer.tsx, src/app/copilot/page.tsx)"]
        UI_Reports["Executive Reports & Print-to-PDF\n(src/app/reports/page.tsx, src/app/digest/page.tsx)"]
        UI_Multi["Multi-Cloud / TCO / Arbitrage\n(src/app/multicloud, migration, page.tsx)"]
    end

    subgraph Middleware_Auth["Auth, Middleware & Tenant Resolution"]
        MW["Middleware Cookie Presence Check\n(src/middleware.ts:L23-L90)"]
        AUTH["AES-256-GCM Cookie Session\n(src/lib/auth.ts:L40-L122)"]
        TENANT["Tenant Resolver & Fallback\n(src/lib/tenant.ts:L11-L81)"]
        CREDS["AWS Credential Broker\n(src/lib/aws/tenant-credentials.ts:L20-L106)"]
    end

    subgraph Collectors["AWS Data Collection Layer (src/lib/aws/*)"]
        STS["STS AssumeRole / GetCallerIdentity\n(src/lib/aws/sts-client.ts:L16-L110)"]
        CE["Cost Explorer Ingest\n(src/lib/aws/cost-explorer.ts:L29-L174)"]
        CO["Compute Optimizer Ingest\n(src/lib/aws/compute-optimizer.ts:L44-L203)"]
        LIVE["Ephemeral Live Discovery\n(src/lib/aws/live-discovery.ts:L47-L1178)\n(src/lib/aws/rds-client.ts:L253-L558)"]
        MREG["Multi-Region Zombie Scanner\n(src/lib/aws/multi-region-scanner.ts:L293-L397)"]
    end

    subgraph Engines["Analysis, Rules & Simulation Engines (src/lib/*)"]
        RANK["Action Ranker\n(src/lib/recommendations/action-ranker.ts:L40-L600)"]
        TUNERS["22 Domain Engines\n(ec2-modernizer, database-tuner, serverless, ecs,\nstorage-lens, elasticache, opensearch, k8s, etc.)"]
        MC_ENG["Multi-Cloud / TCO / Arbitrage\n(src/lib/providers/*, src/lib/migration/*, src/lib/arbitrage/*)"]
        EXEC["Live Executor & Remediator\n(src/lib/autopilot/live-executor.ts:L24-L136)\n(src/lib/aws/remediator.ts:L110-L355)"]
    end

    subgraph AI_Layer["LLM & Copilot Layer"]
        COPILOT["Regex/Keyword Router (25+ static branches)\n(src/lib/ai/copilot-engine.ts:L472-L3956)"]
        SKILL["Modular Skill Loader & Memory Aggregator\n(src/ai-system/skill-loader.ts:L57-L209)\n(src/ai-system/memory/memory-aggregator.ts:L35-L267)"]
        LLM_EXT["External LLM REST Fetch (Gemini / OpenAI)\n(src/lib/ai/copilot-engine.ts:L207-L465)"]
        SANITIZE["Regex Post-Processor (Fabricates Tables)\n(src/lib/ai/copilot-engine.ts:L76-L202)"]
    end

    subgraph Storage["Persistence Layer (Prisma)"]
        DB[("SQLite dev.db / PostgreSQL\n(prisma/schema.prisma:L1-L456)")]
    end

    Client --> MW --> AUTH --> TENANT --> CREDS
    CREDS --> STS
    STS --> CE & CO & LIVE & MREG
    CE & CO --> DB
    LIVE & MREG --> RANK & TUNERS & SKILL
    DB --> RANK & UI_Reports & COPILOT
    UI_Copilot --> COPILOT
    COPILOT -->|"Only if attachments or 0 keyword matches"| SKILL --> LLM_EXT --> SANITIZE
```

---

## 2. Architecture Component Breakdown (Phase 1)

### 2.1 Entry Points
- **HTTP Middleware (`src/middleware.ts:L23-L90`)**: Intercepts non-static requests (`matcher` at `L92-L100`). Checks only cookie existence (`Boolean(req.cookies.get('aws_manager_session')?.value)` at `L45-L46`) without cryptographic verification, skips all routes containing `.` (`L31`), and only blocks unauthenticated requests when `process.env.NODE_ENV === 'production'` (`L73`).
- **UI Pages (`src/app/**/page.tsx`)**: 39 App Router pages covering dashboard (`src/app/page.tsx`), onboarding (`src/app/connect/page.tsx`), reports (`src/app/reports/page.tsx`), copilot (`src/app/copilot/page.tsx`), multi-cloud (`src/app/multicloud/page.tsx`, `src/app/migration/page.tsx`), DevOps/IaC (`src/app/devops/page.tsx`, `src/app/iac/page.tsx`, `src/app/cicd/page.tsx`, `src/app/resilience/page.tsx`), and service tuners (`ec2-autopilot`, `database-tuner`, `serverless-tuner`, `ecs-autopilot`, `k8s-headroom`, `k8s-autoscale`, `elasticache-tuner`, `opensearch-tuner`, `storage-lens`, `edge-optimizer`, `data-transfer`, `sp-autopilot`, `cleanup`, `tag-enforcer`, `trusted-advisor`, `quotas`, `organizations`, `cost-categories`, `unit-economics`, `forecast`).
- **API Routes (`src/app/api/**/route.ts`)**: 58 REST route handlers invoked by UI pages, webhooks (`/api/webhooks/slack-action`, `/api/billing/webhook`), and external cron triggers (`/api/cron/sync-and-alert`).

### 2.2 Auth, Credentials & Multi-Tenant Flow
- **Session Management (`src/lib/auth.ts:L40-L122`)**: Encrypts `{ userId, email, name, role, tenantId }` into cookie `aws_manager_session` using AES-256-GCM with `process.env.APP_ENCRYPTION_KEY || 'default-secret-encryption-key-32-chars'` (`L16`). No expiration timestamp (`exp`) is stored inside the payload.
- **Tenant Resolution (`src/lib/tenant.ts:L11-L81`)**: `getOrCreateDefaultTenant()` resolves the tenant from the session cookie (`L13-L23`). If not in production (or if a session exists whose `tenantId` is missing from the DB), it falls back to `db.tenant.findFirst()` (`L33-L51`).
- **AWS Credential Broker (`src/lib/aws/tenant-credentials.ts:L20-L106`, `src/lib/aws/sts-client.ts:L39-L110`)**:
  - Supports two modes stored in `AwsConnection` (`prisma/schema.prisma:L68-L89`):
    1. **Cross-Account IAM Role**: Stores encrypted `ExternalId` in `externalIdEncrypted` and calls `STSClient.AssumeRoleCommand` (`src/lib/aws/sts-client.ts:L54-L61`) with 1-hour duration.
    2. **Direct IAM Access Keys (`/api/connect-direct`)**: Stores JSON `{"type":"direct","accessKeyId":...,"secretAccessKey":...}` encrypted inside `AwsConnection.externalIdEncrypted` (`src/app/api/connect-direct/route.ts:L212-L219`).
  - **Region Overwrite Side-Effect (`src/lib/aws/tenant-credentials.ts:L53-L60`)**: Any connection whose `primaryRegion` is `'us-east-1'` is automatically mutated in the database to `'ap-southeast-1'`.

### 2.3 AWS Data Collectors (Real SDK Calls vs. Simulated/Missing)
- **Ingested into Database (on `/api/verify`, `/api/connect-direct`, `/api/sync`)**:
  - **Cost Explorer (`src/lib/aws/cost-explorer.ts:L29-L174`)**: Calls `GetCostAndUsageCommand` (`DAILY`, `UnblendedCost`, grouped by `SERVICE` only) and `GetCostForecastCommand` (`MONTHLY`). Persists to `CostDailySnapshot` and `CostForecast`.
  - **Compute Optimizer (`src/lib/aws/compute-optimizer.ts:L44-L203`)**: Calls `GetEC2InstanceRecommendationsCommand`, `GetEBSVolumeRecommendationsCommand`, and `GetLambdaFunctionRecommendationsCommand` (hardcoded to `process.env.AWS_REGION || 'us-east-1'` at `L19`). Persists to `ComputeRecommendation`.
  - **AWS Budgets (`src/lib/aws/budgets-client.ts:L19-L80`)**: Calls `DescribeBudgetsCommand`. Persists to `BudgetCache`.
  - **Support Tier Probe (`src/lib/aws/support-probe.ts:L18-L68`)**: Calls `SupportClient.DescribeServicesCommand` to detect Business/Enterprise vs. Basic support.
- **Queried Ephemerally per HTTP Request (Never Persisted to DB)**:
  - **S3 (`src/lib/aws/live-discovery.ts:L47-L332`)**: Calls `ListBucketsCommand`, `GetBucketLocationCommand`, `GetBucketLifecycleConfigurationCommand`, `GetBucketVersioningCommand`, `ListMultipartUploadsCommand`, CloudWatch `BucketSizeBytes`/`NumberOfObjects`, and `ListObjectsV2Command(MaxKeys: 1000)` fallback. Cached in a Node process `Map` for 60s (`L43-L44`).
  - **EC2 / EBS / EIP / Snapshots / NAT / VPC Endpoints (`src/lib/aws/live-discovery.ts:L389-L788`, `src/lib/aws/multi-region-scanner.ts:L86-L288`)**: Calls `DescribeInstancesCommand`, `DescribeVolumesCommand`, `DescribeAddressesCommand`, `DescribeSnapshotsCommand`, `DescribeNatGatewaysCommand`, `DescribeVpcEndpointsCommand`, `DescribeRegionsCommand`.
  - **Lambda (`src/lib/aws/live-discovery.ts:L791-L886`)**: Calls `ListFunctionsCommand(MaxItems: 50)` and CloudWatch `GetMetricStatisticsCommand` for `Invocations` and `Duration` (30d).
  - **ElastiCache (`src/lib/aws/live-discovery.ts:L900-L961`)**: Calls `DescribeCacheClustersCommand`.
  - **ECS & EKS (`src/lib/aws/live-discovery.ts:L973-L1122`)**: Calls `ECSClient` (`ListClusters`, `DescribeClusters`, `ListServices`, `DescribeServices`) and `EKSClient` (`ListClusters`, `DescribeCluster`).
  - **CloudWatch Alarms (`src/lib/aws/live-discovery.ts:L1125-L1178`)**: Calls `DescribeAlarmsCommand(MaxRecords: 50)`.
  - **RDS, Aurora & DynamoDB (`src/lib/aws/rds-client.ts:L253-L558`)**: Calls `DescribeDBInstancesCommand`, `DescribeDBClustersCommand`, `ListTablesCommand(Limit: 25)`, and `DescribeTableCommand`.

### 2.4 Analysis & Rules Layer
- **22 Domain Engines in `src/lib/`**:
  - **Live-fed engines with hardcoded telemetry gaps**: `ec2-modernizer`, `database-tuner`, `serverless`, `ecs`, `elasticache`, `storage-lens`, `cleanup`, `tag-enforcer`, `devops/resilience-engine`, `recommendations/action-ranker`. Even when fed live resource lists from `live-discovery.ts` or `rds-client.ts`, critical utilization fields (`p99MemoryUsedMb`, `peakCpuPercent`, `cpuUtilizationP95`, `avgRcuUtilizationPct`, `peakDatabaseConnections`) are hardcoded in the collector layer (`live-discovery.ts:L859, L948-L949, L1052-L1055`, `rds-client.ts:L315, L468-L469, L541-L547`).
  - **100% Mocked / Formula-only engines**: `k8s-headroom`, `kubernetes/autoscale-engine`, `opensearch`, `edge-optimizer`, `data-transfer`, `sp-autopilot`, `quotas`, `organizations`, `cost-categories`, `unit-economics`, `forecast`, `governance/policy-engine`, `devops/drift-detector`, `arbitrage`, `providers/gcp`, `providers/azure`.

### 2.5 LLM Calls, Prompts & Context Assembly
- **Copilot Engine (`src/lib/ai/copilot-engine.ts:L1-L3956`)**:
  - **Static Interceptor Layer (`L643-L3892`)**: Contains 25+ regex/keyword `if` blocks that intercept queries mentioning almost any AWS service or FinOps keyword and return deterministic template strings labeled `provider: 'finpilot-expert'`.
  - **External LLM Call (`tryExternalLLM` at `L207-L465`)**: Only reached if attachments are uploaded (`L1384`, after 7 prior `if` blocks) or if zero keyword branches match (`L3895`).
  - **Models & Endpoints**: Raw `fetch()` to Google Gemini REST API (`gemini-2.5-pro` $\rightarrow$ `gemini-2.5-flash` $\rightarrow$ `gemini-2.0-flash` at `L310-L331`, `temperature: 0.2`, `maxOutputTokens: 4096`) and OpenAI REST API (`gpt-4o` at `L413-L425`, `temperature: 0.2`, `max_tokens: 4096`).
  - **Context Assembly (`src/ai-system/skill-loader.ts:L57-L209`, `src/ai-system/memory/memory-aggregator.ts:L35-L267`)**: Concatenates `AGENTS.md`, persona markdown (`finops-auditor.md` or `devops-architect.md`), live account memory (`getConnectedAccountMemory`), service skill markdowns (`src/ai-system/skills/services/*.md`), dynamic synthesized skills (`skill-synthesizer.ts`), and action playbooks (`src/ai-system/skills/actions/*.md`).
  - **Post-Processing (`sanitizeAndElevateAssistantReply` at `copilot-engine.ts:L76-L202`)**: Regex filter that replaces `us-east-1` globally (`L95`) and replaces `aws ec2 describe-volumes` / `describe-addresses` / `describe-instances` code blocks with hardcoded fake resource tables (`L137-L195`).

### 2.6 Pricing Data Sources
- **100% Hardcoded Lookup Tables & Multipliers**: Zero integration with `@aws-sdk/client-pricing`, GCP Cloud Billing Catalog API, or Azure Retail Prices API.
  - EC2: 42 hardcoded instance types in `src/lib/aws/live-discovery.ts:L335-L386` and 26 in `src/lib/devops/iac-analyzer.ts:L41-L67`.
  - RDS: Substring matching (`micro`, `small`, `medium`, `xlarge`, `2xlarge`, `4xlarge`, `large`) in `src/lib/aws/rds-client.ts:L100-L114`.
  - Multi-Cloud TCO: 6 hardcoded instance rows in `src/lib/migration/instance-catalog.ts:L29-L160`.

### 2.7 Report Generation
- **Visual Report & Print-to-PDF (`src/app/reports/page.tsx:L1-L1354`, `src/app/api/reports/route.ts:L1-L851`)**:
  - `GET /api/reports` aggregates DB snapshots, Compute Optimizer rows, remediation history, and live EC2/S3/RDS/Lambda/waste items, filling any gaps with hardcoded percentage heuristics (`28%` of EC2 spend, `25%` of RDS spend, `35%` of EBS spend, `45%` of VPC spend at `src/app/api/reports/route.ts:L741-L850`).
  - PDF export (`src/app/reports/page.tsx:L443-L445`) calls browser `window.print()`. No server-side or client-side PDF library exists in `package.json`.
- **Executive Digest (`src/lib/reports/digest-generator.ts:L1-L521`)**: Generates weekly digest UI, Slack Block Kit JSON, and HTML email strings, using hardcoded static risk drivers (`L91-L110`) and hardcoded recommended actions (`L113-L132`).

### 2.8 Storage & Background Jobs
- **Database (`src/lib/db.ts`, `prisma/schema.prisma`)**: Prisma ORM. Note a schema drift: `prisma/schema.prisma:L6` declares `provider = "postgresql"`, while local development uses SQLite (`dev.db` / `prisma/schema.sqlite.prisma`).
- **Background Jobs (`src/lib/cron-scheduler.ts:L23-L167`, `src/app/api/cron/sync-and-alert/route.ts:L1-L39`)**:
  - There is **no in-process scheduler (`node-cron` / BullMQ / Temporal)** running in the application.
  - `/api/cron/sync-and-alert` exposes an HTTP webhook that calls `runDailyFinOpsSyncAndAlert()`, which **only reads existing `costDailySnapshot` rows from the database** (`src/lib/cron-scheduler.ts:L57-L60`) and **never calls AWS Cost Explorer or Compute Optimizer** to sync new data!

### 2.9 What Could Not Be Found (Verified Absent)
1. **No Cost and Usage Report (CUR) / Athena / S3 Parquet ingestion** anywhere in the codebase.
2. **No AWS SDK pagination (`NextToken` / `NextPageToken` / `ContinuationToken` / `Marker`)** in any collector.
3. **No AWS Pricing API (`@aws-sdk/client-pricing`), GCP SDK, or Azure SDK** in `package.json` or `src/`.
4. **No installed SDKs** for `@aws-sdk/client-elastic-load-balancing-v2`, `@aws-sdk/client-cloudwatch-logs`, `@aws-sdk/client-cloudtrail`, `@aws-sdk/client-cloudfront`, `@aws-sdk/client-route-53`, `@aws-sdk/client-opensearch`, `@aws-sdk/client-organizations`, `@aws-sdk/client-config-service`, `@aws-sdk/client-savingsplans`, `@aws-sdk/client-service-quotas`, or `@aws-sdk/client-bedrock`.
5. **No PDF generation library** (`puppeteer`, `playwright`, `@react-pdf/renderer`, `jspdf`, `pdfkit`).
6. **No Jira API integration** (only clipboard Markdown copy).
7. **No background worker or digest scheduler** executing `DigestSchedule` records.

---

## 3. Phase 2 Gap Audit Matrix (Found / Partial / Missing)

### A. Data Collection Coverage

| Capability | Status | Evidence (`file:line`) | Audit Notes |
| :--- | :--- | :--- | :--- |
| **Cost Explorer (CE)** | **Partial** | `src/lib/aws/cost-explorer.ts:L29-L174` | Calls `GetCostAndUsage` (30–60d daily `UnblendedCost` grouped by `SERVICE` only) & `GetCostForecast`. Missing `AmortizedCost`, `NetUnblendedCost`, `USAGE_TYPE` grouping, `LINKED_ACCOUNT` grouping, and `GetSavingsPlansCoverage`/`Utilization`. |
| **Cost & Usage Report (CUR)** | **Missing** | `package.json:L18-L35`, `prisma/schema.prisma` | Zero Athena/S3 CUR integration. Cannot see resource-level hourly billing, data transfer line items, or RI/SP discounts per resource. |
| **CloudWatch Metrics (Time Windows)** | **Partial** | `src/lib/aws/live-discovery.ts:L140-L183, L824-L847`<br>`src/lib/cloudwatch/cloudwatch-client.ts:L223-L398` | S3 `BucketSizeBytes` (5d) and Lambda `Invocations`/`Duration` (30d) are queried. However, `fetchLiveEc2Fleet` (`live-discovery.ts:L389-L493`) and `fetchLiveRdsInstances` (`rds-client.ts:L253-L338`) **do not query CloudWatch CPU at all**, and `cloudwatch-client.ts:L19-L41, L223-L398` fabricates 14-day metrics using `Math.sin()`! |
| **Compute Optimizer** | **Partial** | `src/lib/aws/compute-optimizer.ts:L44-L203` | Calls EC2, EBS, and Lambda recommendation APIs, but hardcodes client region to `process.env.AWS_REGION \|\| 'us-east-1'` (`L19`) and omits RDS, ECS Fargate, and Auto Scaling Group recommendations. |
| **Trusted Advisor** | **Partial (Mocked Checks)** | `src/lib/aws/support-probe.ts:L18-L68`<br>`src/lib/trusted-advisor/advisor-engine.ts:L400-L509` | `support-probe.ts` calls `DescribeServicesCommand` only to detect support tier. `advisor-engine.ts` **never calls `DescribeTrustedAdvisorChecksCommand`**; it overlays partial EC2/EBS/EIP/S3 lists onto `MOCK_TRUSTED_ADVISOR_CHECKS` while keeping hardcoded dollar savings (`$412`, `$128`, `$14.40`). |
| **AWS Config** | **Missing** | `package.json:L18-L35` | `@aws-sdk/client-config-service` is not installed or called. |
| **EC2 / EBS / EIP / NAT** | **Found (Live)** | `src/lib/aws/live-discovery.ts:L389-L788`<br>`src/lib/aws/multi-region-scanner.ts:L86-L288` | Calls `DescribeInstances`, `DescribeVolumes`, `DescribeAddresses`, `DescribeSnapshots`, `DescribeNatGateways`, `DescribeVpcEndpoints`. Missing `ELBv2` (`@aws-sdk/client-elastic-load-balancing-v2` not installed; ALBs/NLBs are 100% mocked in `cleanup/scanner.ts:L297-L318`). |
| **RDS / Aurora** | **Partial** | `src/lib/aws/rds-client.ts:L253-L394, L512-L558` | Calls `DescribeDBInstances` and `DescribeDBClusters` across 10 regions, but hardcodes `cpuUtilizationP95: 0` (`L315`) and hardcodes all CloudWatch/Parameter Group safety metrics in `ingestRdsInstanceDetails` (`L539-L553`). |
| **S3** | **Found (Live + Heuristics)** | `src/lib/aws/live-discovery.ts:L47-L332` | Queries all buckets for location, lifecycle, versioning, incomplete MPUs, and CloudWatch `BucketSizeBytes` (`StandardStorage` + `StandardIAStorage`), but fabricates MPU waste (`count * 0.025 GB` at `L224`) and noncurrent version size (`totalStorageTb * 0.15` at `L234`). |
| **Lambda** | **Partial** | `src/lib/aws/live-discovery.ts:L791-L886` | Calls `ListFunctionsCommand(MaxItems: 50)` and 30d CloudWatch `Invocations`/`Duration`, but hardcodes `p99MemoryUsedMb = Math.round(memorySizeMb * 0.35)` (`L859`) and `hasProvisionedConcurrency: false` (`L873`). |
| **ECS / EKS** | **Partial** | `src/lib/aws/live-discovery.ts:L973-L1122`<br>`src/lib/aws/kubernetes-engine.ts:L49-L248` | Lists ECS/EKS clusters and ECS services, but **never calls `DescribeTaskDefinitionCommand`** or Container Insights—hardcoding `cpu: '1024'`, `memory: '2048'`, `peakCpuPercent: 28` (`live-discovery.ts:L1044-L1056`) and fabricating K8s namespaces/pods (`kubernetes-engine.ts:L59-L203`). |
| **CloudFront** | **Missing (Mocked)** | `src/lib/edge-optimizer/edge-engine.ts:L1-L217` | `@aws-sdk/client-cloudfront` is not installed. 100% parametric math simulator. |
| **DynamoDB** | **Partial** | `src/lib/aws/rds-client.ts:L399-L506` | Calls `ListTables(Limit: 25)` and `DescribeTable`, but hardcodes `avgRcuUtilizationPct: 15`, `avgWcuUtilizationPct: 10`, `globalSecondaryIndexes: []`, and `unusedGsiCount: 0` (`L468-L471`). |
| **ElastiCache** | **Partial** | `src/lib/aws/live-discovery.ts:L900-L961` | Calls `DescribeCacheClusters`, but hardcodes `peakMemoryPercent: 45` and `peakCpuPercent: 22` (`L948-L949`) and uses `t3` pricing for all node families (`L923-L928`). |
| **OpenSearch** | **Missing (Mocked)** | `src/lib/opensearch/opensearch-engine.ts:L1-L261` | `@aws-sdk/client-opensearch` is not installed. Uses 3 hardcoded sample domains (`L157-L241`). |
| **CloudWatch Logs** | **Missing (Mocked)** | `src/lib/cleanup/scanner.ts:L320-L356` | `@aws-sdk/client-cloudwatch-logs` is not installed. Live waste discovery never calls `DescribeLogGroups`. |
| **Bedrock** | **Missing** | `package.json:L18-L35` | No Bedrock runtime or model invocation telemetry / cost collector exists. |
| **IAM** | **Missing** | `package.json:L45`, `src/lib/aws/iam-wizard.ts` | `@aws-sdk/client-iam` is in `devDependencies` and never imported in `src/`. No live IAM credential report, role, or policy analyzer exists. |
| **Organizations / Multi-Account** | **Missing (Mocked)** | `src/lib/organizations/organizations-engine.ts:L1-L651` | `@aws-sdk/client-organizations` is not installed. Uses 9 hardcoded member accounts (`L189-L362`). |
| **All Regions** | **Partial** | `src/lib/aws/multi-region-scanner.ts:L67-L81`<br>`src/lib/aws/rds-client.ts:L232-L248` | `multi-region-scanner.ts` queries enabled regions via `DescribeRegions`, and `rds-client.ts` probes 10 regions, **but `fetchLiveEc2Fleet`, `fetchLiveLambdaFunctions`, `fetchLiveElastiCacheClusters`, `fetchLiveEcsServices`, and `compute-optimizer.ts` only query a single region!** |
| **Pagination** | **Missing** | All files in `src/lib/aws/*.ts` | **Zero** SDK calls loop over `NextToken`, `NextPageToken`, `NextMarker`, or `ContinuationToken`. Hard caps (`MaxItems: 50`, `Limit: 25`, `.slice(0, 5)`, `MaxKeys: 1000`) silently drop resources. |
| **Throttling / Retries** | **Partial** | `src/lib/aws/cost-explorer.ts:L22` (`maxAttempts: 4`)<br>`src/lib/aws/live-discovery.ts:L64` (`maxAttempts: 2`) | Relies on basic SDK `maxAttempts: 2..4`, but `live-discovery.ts:L92-L183` fans out $7 \times N_{\text{buckets}}$ unthrottled parallel requests (`Promise.all`), triggering `SlowDown` / `ThrottlingException` on accounts with $>20$ buckets. |
| **Partial-Failure & Missing-Permission Handling** | **Partial (Dangerous)** | `src/lib/aws/live-discovery.ts:L103-L106, L328-L331, L489-L492` | `preflight-probe.ts` explicitly reports failed probes, but all runtime collectors swallow `AccessDeniedException` via `.catch(() => null)` or `.catch(() => [])`, rendering `"0 resources"` or silently falling back to mock demo data! |

---

### B. Analysis Rules Coverage
- **Deterministic Code vs. LLM**: Rules are implemented in deterministic TypeScript functions (`src/lib/**`), **not** delegated to the LLM. However, because live collectors hardcode utilization metrics or fall back to mock arrays, deterministic rules produce inaccurate or fabricated findings.
- **Status by Check Category**:
  - **Idle / Unattached Resources**: **Partial** — Detects detached EBS, unassociated EIPs, stopped EC2, and aged snapshots (`src/lib/aws/live-discovery.ts:L516-L735`), but misses idle ALBs/NLBs, idle RDS instances (`DatabaseConnections == 0`), unused NAT Gateways (`BytesOutToDestination == 0`), and unretained CloudWatch Log Groups in live mode. Worse, `multi-region-scanner.ts:L256-L280` flags **every running EC2 instance in any secondary region** for termination!
  - **Right-Sizing**: **Partial (Broken Telemetry)** — Rules exist in `ec2-modernizer`, `rds-safety-engine`, `serverless-engine`, `ecs-engine`, `elasticache-engine`, and `opensearch-engine`, but live collectors hardcode Lambda memory usage to `35%` (`live-discovery.ts:L859`), ECS peak CPU to `28%` (`L1052`), ElastiCache peak memory to `45%` (`L948`), RDS P95 CPU to `0%` (`rds-client.ts:L315`), and RDS safety metrics to static constants (`rds-client.ts:L541-L553`).
  - **Savings Plans / RI Coverage & Utilization**: **Partial (Mocked)** — `src/lib/sp-autopilot/commitment-engine.ts:L12-L15` runs ternary search on 24 hardcoded hourly spend numbers, and `src/lib/aws/savings-plans.ts:L95` hardcodes `currentCoveragePercent: 0`.
  - **Spot / Graviton**: **Partial** — Evaluates x86 vs ARM64 across EC2, RDS, Lambda, ECS, ElastiCache, and OpenSearch, but `modernizer-engine.ts:L66-L88` only maps `t3.*` and `c5.*` (recommending migrating `m5.xlarge` to `m5.xlarge` while still claiming 20% Graviton savings!).
  - **NAT & Data-Transfer Cost**: **Partial** — `live-discovery.ts:L738-L781` checks if a VPC with a NAT Gateway lacks an S3 or DynamoDB Gateway Endpoint (hardcoding `$18.50/mo` waste at `L758`), while `src/lib/data-transfer/transfer-engine.ts:L11-L514` relies on hardcoded `MOCK_TRANSFER_FLOWS`.
  - **S3 Lifecycle**: **Found (With Destructive Bug)** — Checks lifecycle and incomplete MPUs (`live-discovery.ts:L104-L133`), but its live executor (`src/lib/autopilot/live-executor.ts:L99-L116`) calls `PutBucketLifecycleConfigurationCommand` without preserving existing rules, wiping out customer lifecycle policies!
  - **Log Retention**: **Missing in Live Mode** — Only exists as 2 hardcoded mock items in `src/lib/cleanup/scanner.ts:L320-L356`.
  - **Dev/Test Scheduling**: **Partial** — `src/lib/aws/scheduler-client.ts:L28` checks tag keys, and `live-executor.ts:L80-L90` can stop instances, but no rule calculates actual uptime hours vs. business hours or generates EventBridge Scheduler schedules for live tagged dev/test EC2/RDS fleets.
  - **Untagged Spend**: **Found** — `src/lib/tag-enforcer/enforcer-engine.ts:L180-L323` and `src/lib/aws/tag-analyzer.ts` audit tag compliance and unallocated spend, though `buildCliTagCommand` (`enforcer-engine.ts:L145, L155`) hardcodes account `123456789012`.
  - **Multi-AZ / Backup / SPOF**: **Found** — `src/lib/devops/resilience-engine.ts:L128-L153` and `src/lib/aws/devops-engine.ts:L150-L219` check Single-AZ RDS, RDS backup retention $<7$ days, single-AZ EC2 concentration, and unversioned S3 buckets.
  - **Quotas**: **Missing in Live Mode** — `src/lib/trusted-advisor/advisor-engine.ts:L314-L385` and `src/lib/quotas/quota-engine.ts` are 100% hardcoded.
  - **IAM / Security Basics**: **Partial** — `devops-engine.ts:L428-L459` checks `rootMfaEnabled`, and `iac-analyzer.ts:L310-L348` checks static HCL strings, but `advisor-engine.ts:L490-L508` marks live S3 buckets `Green` without calling `GetPublicAccessBlock`.
  - **IaC Drift**: **Missing in Live Mode** — `src/lib/devops/drift-detector.ts:L67-L151` seeds 4 hardcoded drift rows into the DB instead of querying CloudFormation drift or Terraform state.
  - **CI/CD Maturity**: **Partial (Static)** — Regex log matcher (`src/lib/devops/ci-troubleshooter.ts`) and static template generator (`src/lib/devops/pipeline-generator.ts`).

---

### C. Cost Math & Pricing
- **Price Sources**: 100% hardcoded `us-east-1` Linux On-Demand tables and substring heuristics (`live-discovery.ts:L335-L386`, `rds-client.ts:L100-L114`, `instance-catalog.ts:L29-L196`).
- **Critical Math & Pricing Flaws**:
  - **Hours-per-month mismatch**: `720` hrs/mo in `sp-autopilot/commitment-engine.ts:L226` vs. `730` hrs/mo in all other engines (`ec2-modernizer`, `ecs`, `elasticache`, `opensearch`, `live-discovery`, `rds-client`).
  - **Unreachable `else if` pricing bug**: In `fetchLiveElastiCacheClusters` (`src/lib/aws/live-discovery.ts:L926-L927`), `else if (nodeType.includes('xlarge'))` catches `2xlarge`/`4xlarge`/`16xlarge` and prices all node families (`r6g`, `m6g`) at `cache.t3.xlarge` rate (`$0.272/hr`).
  - **Additive Double-Counting (>100% Savings)**: `ecs-engine.ts:L46-L141, L283`, `serverless-engine.ts:L28-L116, L162`, `elasticache-engine.ts:L57-L141, L239`, and `opensearch-engine.ts:L69-L151, L250` calculate right-sizing, Graviton, and Spot/tiering percentages independently against the **unoptimized baseline cost** and sum them linearly (producing up to `122.5%` savings on a single ECS service!).
  - **Linear Summation of Daily Standard Deviations in Forecast**: `src/lib/forecast/forecast-engine.ts:L90-L96` sums daily P80/P95 offsets linearly over 90 days instead of scaling by $\sqrt{N}$, inflating 90-day uncertainty bounds by $9.49\times$.
  - **Arbitrary % Heuristics in Executive Report**: `src/app/api/reports/route.ts:L741-L850` fabricates savings as `28%` of EC2 spend, `25%` of RDS spend, `35%` of EBS spend, `32%` of S3 spend, and `45%` of VPC spend whenever specific findings are absent.

---

### D. LLM Layer
- **95% Keyword Hijacking**: `src/lib/ai/copilot-engine.ts:L643-L3892` intercepts nearly all queries with static regex/keyword `if` blocks before reaching `tryExternalLLM` (`L3895`).
- **Prompt Conflicts**: `AGENTS.md:L13, L19` forbids `<PLACEHOLDER>` tokens and read CLI commands, while loaded skills (`src/ai-system/skills/services/*.md`, `skill-synthesizer.ts:L45-L125`) inject `<INSTANCE_ID>`, `<CLUSTER_ID>`, and `describe-*` commands into the same system prompt.
- **No Output Schema Enforcement**: `tryExternalLLM` (`copilot-engine.ts:L317-L425`) requests raw markdown text without JSON schema or tool-calling definitions, breaking `BlastRadiusCard` extraction.
- **Hallucinated Resource Injection**: `sanitizeAndElevateAssistantReply` (`copilot-engine.ts:L137-L195`) replaces `aws ec2 describe-volumes` or `describe-addresses` in LLM replies with hardcoded tables of fake EBS volumes (`vol-08f3e21a9c4b2d10`) and fake EIPs (`13.250.48.90`).
- **Context Overflow Risk**: `src/ai-system/memory/memory-aggregator.ts:L116-L204` dumps the entire untruncated EC2, RDS, S3, Lambda, and waste arrays into the system prompt.
- **PII / Account Exposure**: Sends cleartext 12-digit AWS account IDs, VPC/subnet/SG IDs, public IPs, and raw 16KB file attachments to external Gemini/OpenAI APIs (`copilot-engine.ts:L241-L301`).

---

### E. Report & Output
- **Why PDF Fails**: Uses `window.print()` (`src/app/reports/page.tsx:L443-L445`) with incomplete dark-mode overrides (`L934, L1078, L1181`), unapplied `.print-avoid-break` classes (`src/app/globals.css:L118-L126`), `<div className="overflow-x-auto">` table clipping (`src/app/reports/page.tsx:L1055, L1114, L1167`), and missing `no-print` on the bottom action bar (`L1220`).
- **Dropped Evidence & Remediation in Report UI**: `src/app/reports/page.tsx:L1114-L1143` renders only 4 columns (`Service`, `Target Resource`, `Plain-English Explanation`, `Monthly Savings`), dropping `utilizationEvidence`, `annualSavings`, `riskTier`, `confidencePercent`, `dryRunCommand`, and `rollbackCommand` even though the API returns them.
- **Missing Workflow & Audit Diff**: No `priority`, `owner`, or `status` lifecycle fields; no historical audit persistence or diff between audits; broken `<link>` download tag in `src/app/architecture/page.tsx:L88`; unescaped CSV quotes in `src/app/reports/page.tsx:L453-L488`.

---

### F. Security & Trust
- **Plaintext AWS Secret Key Leak**: `GET /api/connect` (`src/app/api/connect/route.ts:L37-L54`) decrypts `externalIdEncrypted` and returns it as `externalId` in JSON—exposing `{ accessKeyId, secretAccessKey }` in plaintext for direct-connected accounts!
- **Middleware Auth Bypass**: `src/middleware.ts:L31, L45-L46` trusts any non-empty cookie string and skips paths containing `.`.
- **Cross-Tenant Leakage & IDOR**: `src/lib/tenant.ts:L13-L51` falls through to `db.tenant.findFirst()` if `session.tenantId` is not found in the DB; `src/lib/aws/remediator.ts:L51, L120`, `src/app/api/policies/route.ts:L57`, and `src/app/api/copilot/sessions/route.ts:L77` query/mutate records by `id` without scoping by `tenantId`.
- **Unauthenticated Endpoints & Shell Injection**: `/api/agent/install` (`src/app/api/agent/install/route.ts:L7, L18`) interpolates raw query parameter `token` into a bash script (`TOKEN="${token}"`), and `/api/agent/telemetry`, `/api/migration`, `/api/arbitrage` require zero authentication.

---

### G. Reliability & Quality
- **Destructive Live Remediation Bugs**: `src/lib/autopilot/live-executor.ts:L56-L66` deletes EBS volumes (`DeleteVolumeCommand`) without taking the promised snapshot first; `L92-L120` overwrites the entire S3 bucket lifecycle configuration (`PutBucketLifecycleConfigurationCommand`).
- **False-Positive Execution Logging**: `src/app/api/autopilot-center/route.ts:L111-L134` logs `status: 'success'` to `db.remediationAction` even when `executeLiveAwsAutopilotAction` returns `executedLive: false, error: ...`.
- **Test & Eval Coverage**: `tests/run-all.ts` runs 14 suites against mocked/seeded data, explicitly deletes `GEMINI_API_KEY` and `OPENAI_API_KEY` (`tests/phase3-deterministic-copilot.test.ts:L9-L10`), tests zero API routes (`src/app/api/**`), and has **zero golden-set accuracy evaluations**.
