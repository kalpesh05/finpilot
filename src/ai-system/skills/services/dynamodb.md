# SERVICE SKILL: Amazon DynamoDB (NoSQL Database)

## Core Economics & Cost Drivers
1. **Billing Modes:**
   - **On-Demand (Pay-per-request):** \$1.25 per million write request units (WRU), \$0.25 per million read request units (RRU). Ideal for unpredictable, spiky traffic or early-stage products.
   - **Provisioned Mode with Auto-Scaling:** Ideal for steady, predictable baselines. 5x–7x cheaper than on-demand when utilization is sustained above 50%.
2. **Storage Classes:**
   - Standard: \$0.25/GB-month.
   - Standard-Infrequent Access (Standard-IA): 60% cheaper storage (\$0.10/GB-month) for tables storing logs or historical records where storage dominates over throughput.

## Traps & Operational Pitfalls
- **Hot Partitions:** Poor partition key design channeling 90% of requests into a single partition key, triggering provisioned throughput throttles while overall table capacity sits idle.
- **Forgotten Time-To-Live (TTL):** Tables accumulating millions of expired session rows or telemetry data without native TTL enabled. Native DynamoDB TTL deletes expired items at zero write capacity cost.
- **Global Tables Multi-Region Overhead:** Enabling Global Tables replicates every single write to replica regions at full replicated write rates.

## Quick CLI Command (Enable Native TTL)
```bash
aws dynamodb update-time-to-live \
  --table-name UserSessions \
  --time-to-live-specification "Enabled=true, AttributeName=expiresAt"
```
