# Customer Overview & Onboarding Guide

*(This is written in customer-facing language — reuse directly in your docs site, onboarding emails, or FAQ page.)*

---

## What this product does

We connect to your AWS account — **read-only, never storing your credentials** — and give you:
- A complete breakdown of what's driving your AWS bill, service by service
- A prioritized list of ways to reduce spend, ranked by dollar impact
- Advance notice of AWS maintenance windows, service deprecations, and account-health events that could affect you
- Forecasts and budget alerts so you're never surprised by next month's bill

We tell you what to fix. We don't change anything in your account without your explicit action.

---

## How the connection works (and why it's safe)

We do **not** ask for your AWS access key or secret key. Instead, we use the same cross-account role mechanism AWS itself recommends for third-party tools:

1. You run a one-click CloudFormation template (or Terraform, if you prefer) in your AWS account.
2. It creates an IAM Role that only *our* AWS account is allowed to assume — and only using a unique code (an "External ID") that's specific to your account.
3. We never receive or store a password, access key, or secret key. When we need to pull data, we request a temporary, time-limited credential (expires within the hour) directly from AWS.
4. **You can revoke our access at any time** by deleting the role from your AWS console — no need to contact us, no coordination required, takes effect immediately.

This is the same trust model used by AWS's own partner tools, and it means a breach of our systems can never expose a long-lived credential to your account.

---

## What we can see (and what we can't)

**We can see (read-only):**
- Billing and cost data (Cost Explorer, Cost and Usage Reports)
- Resource inventory — what services and resources exist, their configuration, and tags
- AWS's own recommendations for your account (Compute Optimizer, Trusted Advisor where available)
- AWS Health/maintenance events relevant to your account

**We cannot:**
- Create, modify, or delete anything in your AWS account
- Access your application data, databases, or customer data stored in S3/RDS/etc.
- See secrets stored in Secrets Manager, Parameter Store, or similar (not included in our permission set)

---

## Onboarding Steps

1. **Sign up** and create your workspace.
2. **Connect your AWS account** — we'll generate a unique External ID and give you a one-click CloudFormation link.
3. **Run the template** in your AWS account (takes under 2 minutes, no AWS expertise required).
4. **We detect your AWS support plan tier automatically** and show you exactly which features are fully active vs. limited (some features, like personalized maintenance alerts, require a Business or Enterprise AWS support plan — we'll tell you plainly if that applies to you).
5. **Initial analysis runs** — typically ready within a few hours, depending on account size and billing data availability.
6. **Review your dashboard** — cost breakdown, top recommendations, and any active alerts.

---

## What you'll see in your dashboard

- **Cost Overview** — spend by service, by day/week/month, trend lines, forecast
- **Top Cost Drivers** — the specific resources/services costing you the most, ranked
- **Recommendations** — ranked by estimated dollar savings (e.g., "resize this EC2 instance," "this EBS volume is unattached," "you're not using Reserved Instance/Savings Plan coverage here")
- **Alerts** — budget threshold breaches, unusual spend spikes, upcoming AWS maintenance/deprecation events relevant to services you actually use
- **Account Health** — a summary view of anything AWS has flagged for your account

---

## Frequently Asked Questions

**Will this change anything in my AWS account?**
No. In this phase, everything is read-only and advisory. We show you what to do; you (or your team) decide whether and how to act on it.

**What if I don't have a Business or Enterprise AWS support plan?**
Most of our core features (cost breakdown, forecasting, rightsizing recommendations) work regardless of support plan. A few features — full Trusted Advisor checks and personalized AWS Health maintenance alerts — require Business support or above. We'll show you clearly which features are active for your account.

**Can I disconnect at any time?**
Yes. Delete the IAM role from your AWS console, and our access ends immediately. You can also disconnect from within our dashboard, which walks you through the same steps.

**Do you support multiple AWS accounts / AWS Organizations?**
(Phase 2 feature — note here once available.) Yes — you can connect multiple accounts and view them individually or consolidated.

**Is my data shared with anyone else?**
No. Your account data is isolated to your workspace and never shared across customers.
