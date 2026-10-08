# SERVICE SKILL: Amazon CloudWatch & Observability

## Core Economics & Cost Drivers
1. **Logs Ingestion & Storage:**
   - Ingestion: **\$0.50 per GB ingested**. This is frequently a top 5 expense on enterprise bills!
   - Storage: \$0.03 per GB-month.
2. **Metrics & Alarms:**
   - Standard metrics: \$0.30 per custom metric/month (volume discounts above 10,000 metrics).
   - Standard alarms: \$0.10/alarm/month. Composite alarms: \$0.50/alarm/month.

## Traps & Operational Pitfalls
- **"Never Expire" Log Group Retention Default:** By default, every CloudWatch Log Group has retention set to "Never Expire". Debug logs from 3 years ago continue accumulating storage charges. Set retention to 30 or 90 days.
- **Debug-Level Log Spam in Production:** Containers logging raw database queries, HTTP headers, or health-check polling at DEBUG level generating 50GB/day (\$750/month in ingestion fees).
- **High-Resolution Custom Metrics:** Publishing custom metrics with 1-second storage resolution costs 3x more than standard 1-minute metrics.

## Quick CLI Remediation (Enforce 30-Day Retention)
```bash
aws logs put-retention-policy \
  --log-group-name "/aws/ecs/production-api" \
  --retention-in-days 30
```
