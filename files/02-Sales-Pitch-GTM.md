# Sales Pitch & Go-to-Market

## The 30-second pitch

"Most companies have no idea what's driving their AWS bill or what's about to break it. We connect — read-only, no credentials stored — and give you a live cost breakdown across every AWS service, a prioritized list of what to fix, and advance warning of AWS maintenance and deprecations that could hit you. Think of it as a FinOps + DevOps analyst that never sleeps, without the headcount."

---

## The Problem (lead with pain, not features)

- **"We don't know where the money goes."** Most teams can see the top-line AWS bill but not *why* it's what it is — which service, which resource, which team.
- **"We find out about AWS changes too late."** Maintenance windows, deprecations, EOL notices land in an inbox nobody watches, or get missed entirely.
- **"We can't afford a FinOps hire."** A dedicated cloud cost person is a $130K+/year role most companies under 200 people can't justify — but the waste they'd catch often exceeds that.
- **"Trusted Advisor and Cost Explorer are native but painful."** They're free but fragmented, manual, and some of the most useful checks are locked behind an Enterprise support plan most companies don't pay for.

## The Solution

One dashboard, read-only AWS connection, three things it does that native tools don't do well together:
1. **Full-picture cost analysis** — every service, not just the top 5 line items
2. **Prioritized improvement plan** — ranked by dollar impact, advisory-first (we tell you what to fix, we don't touch anything without your say-so)
3. **Proactive alerts** — maintenance windows, deprecations, budget overruns, cost anomalies — pushed to you, not buried in email

---

## Why read-only matters as a sales point, not just a technical detail

Lead with this in security-conscious deals: **"We never ask for your AWS access keys. We use AWS's own cross-account IAM role mechanism — the same pattern AWS itself recommends for third-party tools. You can revoke our access in one click, anytime, from your own AWS console."**

This preempts the #1 objection procurement/security teams raise with cloud tools.

---

## Competitive Landscape (know this before every sales call)

| Competitor | Strength | Where you can win |
|---|---|---|
| AWS Cost Explorer / Trusted Advisor (native) | Free, official | Fragmented, no cross-service correlation, best checks gated behind Enterprise support |
| CloudHealth (VMware) | Enterprise-grade, mature | Expensive, heavy, built for large orgs — you can win on speed/simplicity for SMB/mid-market |
| Cloudability (Apptio) | Strong FinOps features | Also enterprise-priced and complex to onboard |
| Vantage | Clean UX, modern | Strong in pure cost visibility — differentiate on the "DevOps decision maker" layer (actionable, architecture-aware recommendations, not just dashboards) |
| nOps / Densify | Automation-focused | Push further into advisory-first, transparent recommendations if your ICP is wary of automation |

**Your wedge:** SMB/mid-market teams who are priced out of CloudHealth/Cloudability, and want more actionable guidance than a pure dashboard tool — without any risk from write-access automation they haven't approved.

---

## Ideal Customer Profile (ICP) for early sales

- Company size: 20–300 employees, meaningful AWS spend ($10K–$500K/month)
- No dedicated FinOps/cloud-cost role today
- Has felt "bill shock" at least once
- Engineering-led buying process (CTO/VP Eng/Head of DevOps), not procurement-led — faster sales cycle

---

## Pricing Model Options (pick one to start, iterate)

1. **Flat SaaS tiers by AWS spend bracket** — e.g., $99/mo under $10K spend, $499/mo under $50K, custom above. Predictable, easy to sell, easy for customer to budget.
2. **% of identified savings** — e.g., 15–20% of the savings you help them realize in the first 90 days, capped. Aligns incentive with value, but harder to price/track and slower to close (requires baseline measurement).
3. **Per-connected-account** — good fit for agencies managing many client AWS accounts.

**Recommendation for MVP:** flat tiers by spend bracket — fastest to sell, easiest to explain, avoids the measurement disputes that come with a savings-share model.

---

## Objection Handling

| Objection | Response |
|---|---|
| "We already use Cost Explorer / Trusted Advisor" | "Those are great and we build on top of them — we correlate cost with recommendations and proactively alert you, instead of you having to go dig through five different dashboards." |
| "How do I know you won't misuse read access?" | Walk through the cross-account role + external ID model, emphasize one-click revocation, no stored credentials. Offer to show the exact IAM policy before they connect anything. |
| "We don't have Business/Enterprise AWS support, will this even work?" | "Yes — most of what we deliver (cost breakdown, forecasting, rightsizing) doesn't need it. A few features like full Trusted Advisor checks and personalized maintenance alerts need Business support tier or above; we'll tell you exactly what's available for your account before you pay for anything." |
| "Is this going to change things in our account?" | "No — Phase 1 is 100% read-only and advisory. We tell you what to do, you decide whether and how to do it. Nothing gets touched without your explicit action." |

---

## Early Traction Plan (before you have case studies)

1. Dogfood on your own AWS account first — use the resulting before/after cost analysis and savings numbers as your first case study, even if it's small.
2. Offer free "cost audit" reports (manually or semi-automated) to 5–10 target companies in exchange for a testimonial/case study — this doubles as user research.
3. Build a simple ROI calculator (public web tool: "estimate your potential AWS savings") as an inbound lead magnet.
