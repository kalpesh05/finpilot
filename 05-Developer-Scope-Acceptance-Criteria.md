# Developer Scope of Work & Acceptance Criteria
## AWS Cost Analyzer & DevOps Decision Platform

**Purpose of this document:** hand this directly to a developer or dev team. It explains what the product is, exactly what is in scope to build (and what is explicitly out of scope), and how to know each part is "done" — i.e., built as expected, not just built.

---

## 1. What This Product Is (in plain terms)

A web application where a customer connects their AWS account to us in a **read-only** way (no access keys — see §3), and we show them:
1. Where their AWS money is going, broken down by service/resource/tag
2. A ranked list of ways they could reduce that spend
3. Alerts when something needs their attention — a budget being exceeded, unusual spend, or an AWS-side maintenance/deprecation event

We do **not** change anything in the customer's AWS account in this phase. We only read data and display it. Nothing is automated, nothing is remediated, nothing is deleted or modified in their account.

Think of the end result as: **"a live, always-on dashboard + report that a human FinOps/DevOps analyst would otherwise manually produce."**

---

## 2. Scope for This Build (Phase 1 / MVP)

This is what the developer should build in this phase. Anything not listed here is explicitly **out of scope** unless separately requested in writing.

### In scope

| Area | What to build |
|---|---|
| Account connection | Onboarding flow that generates a unique External ID per customer, provides a CloudFormation template download/link, and lets the customer paste back their Role ARN once created |
| Role verification | Backend job that calls `sts:AssumeRole` using the customer's Role ARN + External ID, confirms it works, and stores only: Role ARN, External ID (encrypted at rest), connection status — never any access key/secret |
| Data ingestion | Scheduled jobs that pull: Cost Explorer data (daily granularity minimum), Compute Optimizer recommendations, AWS Budgets data, Cost Anomaly data. See §4 for exact API list. |
| Cost dashboard | UI showing: total spend trend (day/week/month), spend broken down by AWS service, top 10 cost-driving resources, forecasted spend for current month |
| Recommendations list | UI showing a ranked list (by estimated $ savings) of Compute Optimizer recommendations, pulled directly from AWS, displayed with no modification action available (view-only) |
| Alerts | Budget threshold breach notification (email), delivered when a Budgets API threshold is crossed |
| Support-tier detection | On connection, attempt one Trusted Advisor/Health API call; if it fails with a permissions/subscription-type error, mark the tenant as "Basic/Developer support" and hide the UI sections that depend on it (rather than showing broken/empty sections) |
| Multi-tenancy | Every piece of data stored must be scoped to a tenant ID; one customer must never be able to see another customer's data under any circumstance |
| Disconnect flow | A button in the UI that stops all polling for that tenant and shows instructions for deleting the IAM role on the AWS side |
| Audit log | Every AssumeRole call and every AWS API call made on behalf of a tenant is logged (timestamp, tenant ID, API called, success/failure) — internal only, not customer-facing in this phase |

### Explicitly out of scope for this phase (do not build unless told otherwise)

- Any feature that writes, modifies, or deletes anything in the customer's AWS account
- AWS Health API / maintenance-event alerts (Phase 2)
- Trusted Advisor full check ingestion (Phase 2 — Phase 1 only needs the *detection* of whether it's available, not full ingestion)
- Reserved Instance / Savings Plan recommendation engine (Phase 2)
- Multi-account / AWS Organizations consolidated view (Phase 2)
- Tag-based cost allocation / chargeback by team (Phase 2)
- Pricing engine covering all AWS services — Phase 1 only needs the ~15 services listed in the PRD (§5), not full Price List API coverage
- Any "what-if" simulator or architecture recommendation logic (Phase 3)
- Slack/Teams webhook alerts (email is sufficient for Phase 1; add other channels only if explicitly requested)

If a developer is unsure whether something is in scope, the default answer is **no, it is not** — confirm with product before building it.

---

## 3. Non-Negotiable Security Requirement

**The product must never request, accept, or store an AWS access key or secret key from a customer, under any circumstance, in any part of the flow.** This is a hard constraint, not a preference. The only accepted mechanism for connecting to a customer's AWS account is:

- Customer creates an IAM Role in their own account (via a CloudFormation template we provide)
- That role has a trust policy restricted to our AWS account ID + a unique External ID
- We call `sts:AssumeRole` to get temporary credentials (max 1 hour lifetime) whenever we need to pull data
- We store only: the Role ARN and the External ID (External ID encrypted at rest)

Any pull request, design, or implementation that involves a customer-entered access key/secret field should be rejected in code review, full stop.

---

## 4. Exact AWS APIs Needed for This Phase

Developer should only request IAM permissions for what's actually used in Phase 1:

- `ce:GetCostAndUsage`, `ce:GetCostForecast`, `ce:GetDimensionValues` (Cost Explorer)
- `budgets:ViewBudget`, `budgets:DescribeBudgets` (Budgets)
- `compute-optimizer:GetEC2InstanceRecommendations`, `compute-optimizer:GetEBSVolumeRecommendations`, `compute-optimizer:GetLambdaFunctionRecommendations` (Compute Optimizer — start with these three resource types)
- `trustedadvisor:DescribeTrustedAdvisorChecks` (used only for support-tier detection in Phase 1, not full check ingestion)
- `support:DescribeServices` (support-tier detection)
- `sts:AssumeRole` (this is called by our system against the customer's role — not a permission granted by the customer's policy)

Do not request broader permissions (e.g., full `ec2:Describe*`, `s3:List*`, IAM read access) in Phase 1 — those come in Phase 2 when resource inventory features are built. Requesting permissions you don't yet use is a security review red flag and should be avoided.

---

## 5. Acceptance Criteria — How to Know Each Piece Is "Done as Expected"

A feature is **not** done just because it technically runs. It is done when it meets the criteria below.

### 5.1 Account Connection
- [ ] A new customer can complete the full connection flow (generate External ID → download/launch CloudFormation template → paste Role ARN) in under 5 minutes without needing to contact support
- [ ] If the Role ARN is invalid or the AssumeRole call fails, the customer sees a specific, actionable error message (not a generic "something went wrong") — e.g., "We couldn't assume this role. Please check the trust policy includes External ID: `xxxx`."
- [ ] No access key or secret key input field exists anywhere in the flow
- [ ] The External ID is unique per tenant and never reused

### 5.2 Data Ingestion
- [ ] Cost data for a newly connected account appears in the dashboard within the time window agreed with product (e.g., within 4 hours of successful connection)
- [ ] If an AWS API call fails (rate limit, permission error, etc.), the system retries with backoff and logs the failure — it does not silently drop data or crash the ingestion job for other tenants
- [ ] Data is refreshed on the agreed schedule (e.g., cost data daily, recommendations daily) without manual intervention

### 5.3 Cost Dashboard
- [ ] Numbers shown in the dashboard match what the customer sees in their own AWS Cost Explorer console for the same time period and granularity (spot-check this during QA — this is the single most important accuracy test)
- [ ] Dashboard correctly handles accounts with zero spend, very high spend, and missing data for part of the period, without breaking or showing misleading blank charts
- [ ] Forecast figures are clearly labeled as estimates, not guaranteed amounts

### 5.4 Recommendations
- [ ] Every recommendation shown ties back to an actual AWS Compute Optimizer recommendation — nothing is fabricated or estimated by us in this phase
- [ ] Recommendations are sorted by estimated dollar impact, highest first
- [ ] If Compute Optimizer has not been opted into on the customer's account (a prerequisite on AWS's side), the customer sees clear instructions on how to enable it, not an empty/broken screen

### 5.5 Alerts
- [ ] A budget threshold breach triggers an email within an agreed time window (e.g., within 1 hour of AWS reporting the breach)
- [ ] Alerts are tenant-scoped — a customer never receives an alert about another customer's account (test this explicitly, don't assume)

### 5.6 Support-Tier Detection
- [ ] A customer on Basic/Developer AWS support sees a clear, correctly-labeled message explaining which features are unavailable and why, instead of a broken or empty UI section
- [ ] A customer on Business/Enterprise support sees the full feature set with no unnecessary restrictions

### 5.7 Multi-Tenancy & Security
- [ ] Automated test (not just manual check) confirms tenant A cannot retrieve tenant B's data through any API endpoint, even by directly manipulating request parameters
- [ ] External IDs and Role ARNs are never printed in plaintext logs
- [ ] Every AssumeRole call and every downstream AWS API call is present in the audit log with correct tenant attribution

### 5.8 Disconnect Flow
- [ ] Clicking disconnect immediately stops all future polling jobs for that tenant (verify no job runs after disconnect, not just that the UI shows "disconnected")
- [ ] Customer is shown clear instructions for deleting the role on the AWS side as well

---

## 6. Definition of Done for the Overall Phase 1 Release

Phase 1 is ready to consider "developed as expected" — and ready to demo to a real prospective customer — only when **all** of the following are true simultaneously:

1. All acceptance criteria in §5 pass, verified by someone other than the developer who built the feature (basic QA/peer review, not self-certification)
2. The product has been connected to and tested against at least one real AWS account with genuine billing history (your own account from Phase 0 dogfooding is sufficient) and the numbers have been manually cross-checked against that account's actual AWS Cost Explorer console
3. No feature in the out-of-scope list (§2) has been silently added — if something extra was built, it should be flagged and reviewed, not treated as a bonus
4. Security review confirms: no access-key/secret input exists anywhere, IAM policy requested matches exactly what's listed in §4 (nothing broader), and the multi-tenancy isolation test in §5.7 has been run and passed
5. A non-technical stakeholder (e.g., product owner) can complete the entire flow — connect an account, view the dashboard, view a recommendation, disconnect — without developer assistance

If any of these five conditions are not met, the phase is not done, regardless of how much of the feature list has been "built."
