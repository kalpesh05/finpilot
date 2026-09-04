# Admin / Internal Operations Guide

*(Internal use — for the team operating and supporting the platform, not customer-facing.)*

---

## 1. Purpose of the Admin Console

A separate internal application (or a gated section of the main app) for:
- Managing tenant onboarding/offboarding
- Monitoring the health of every customer's cross-account role connection
- Investigating support/escalation tickets
- Tracking your own platform's AWS spend (you'll be a customer of AWS's Pricing/Cost APIs at scale — monitor this)
- Auditing every access event for compliance

---

## 2. Tenant & Role Management

- **Per-tenant record:** account ID, External ID (never log this in plaintext outside secure storage), role ARN, connection status, detected support-plan tier, last successful sync timestamp.
- **Role health check job:** run a lightweight `sts:AssumeRole` + trivial API call (e.g., `ce:GetDimensionValues`) on a schedule (e.g., every 6 hours) per tenant to detect:
  - Role deleted/revoked by customer → flag tenant as "disconnected," trigger a customer notification, pause billing if applicable
  - Permissions narrowed below what's needed → flag which specific features are degraded, notify customer with the exact missing permission
  - AssumeRole failing for other reasons (trust policy edited, External ID mismatch) → alert internal on-call if this spikes across many tenants simultaneously (could indicate a platform-side issue, e.g., your AWS account ID changed or was flagged)

- **Offboarding:** when a customer cancels, mark tenant inactive, stop all polling jobs immediately, retain data per your data-retention policy (define this — e.g., 30 days then hard delete), and confirm to the customer that you've stopped accessing their account.

---

## 3. Support-Tier Detection Logic (operational detail)

Attempt calls to Trusted Advisor / Health "describe events" APIs during onboarding sync:
- Success → tier supports Business/Enterprise-gated features, enable in UI
- Specific permission/subscription error → tier is Basic/Developer, disable those UI sections and show the "upgrade your AWS support plan" prompt instead of silently failing
- Re-check periodically (support plans can change) — e.g., weekly re-detection job per tenant

---

## 4. Monitoring & Alerting (your platform's own health)

- **Per-tenant sync success/failure rates** — dashboard for support team to see which customers are having sync issues without needing to dig through logs
- **AWS API rate-limit tracking** — Cost Explorer and Price List APIs have low RPS limits; alert before you hit throttling at scale, not after
- **Pricing catalog freshness** — Price List API data changes infrequently but should be re-synced on a schedule (e.g., daily) with alerting if a sync fails, since stale pricing directly affects the accuracy of every customer's recommendations
- **Your own AWS bill** — ironically, you need to watch this closely; at scale, calling Cost Explorer/Price List APIs across many tenants is itself a cost driver. Cache aggressively.

---

## 5. Audit Logging (build this from day one, not retroactively)

Every one of these should be logged, immutable, and retained per your compliance policy:
- Every `AssumeRole` call: timestamp, tenant, which internal service initiated it
- Every AWS API call made against a customer account: which API, which tenant, timestamp, success/failure
- Every admin console action taken by your own staff (e.g., viewing a customer's data, manually triggering a resync)
- Every customer-initiated connect/disconnect event

This is essential both for debugging support tickets and for any future security review or compliance certification (SOC 2, etc.) — retrofit-later is much more painful than building it in from the start.

---

## 6. Support Playbook

| Scenario | Response |
|---|---|
| Customer reports "dashboard shows no data" | Check role health status first — most common cause is a revoked/misconfigured role. Check sync job logs for the tenant. |
| Customer reports "recommendation seems wrong" | Check pricing catalog sync freshness for the relevant service/region; check whether the underlying Compute Optimizer/Trusted Advisor data itself has changed since your last sync. |
| Customer asks "why don't I see feature X" | Check detected support-tier for their account — likely gated behind AWS Business/Enterprise support, not a bug. |
| Customer wants to fully disconnect and delete data | Confirm role deletion on their end (or walk them through it), mark tenant inactive, purge data per retention policy, send written confirmation. |
| Spike in AssumeRole failures across many tenants simultaneously | Escalate immediately — likely a platform-side issue (e.g., your AWS account flagged, IAM policy misconfigured on your side), not a customer issue. |

---

## 7. Internal Security Practices

- Treat customer cost/inventory data as sensitive even though it's "just read-only" — it reveals company scale, architecture, and spend patterns that could be valuable to a bad actor.
- Restrict internal staff access to customer data via role-based access control in the admin console; log every internal access.
- Never log External IDs, role ARNs with account context, or temporary STS credentials in plaintext application logs — scrub before logging or use structured logging with sensitive-field redaction.
- Rotate/review your own platform AWS account's permissions and access regularly — you are now a high-value target since a breach of your systems could expose visibility into every connected customer account.

---

## 8. Metrics to Track for the Product (internal KPIs)

- Time-to-first-value: signup → first useful dashboard view
- % of tenants with fully active role connection (health)
- Average estimated savings surfaced per tenant (this is also a sales/marketing asset if customers consent to sharing it)
- Feature usage split by AWS support-tier (helps you decide whether to build workarounds for Basic/Developer-tier customers)
- Churn correlated with role-disconnect events (are people quietly revoking access before cancelling?)
