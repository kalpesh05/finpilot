# SERVICE SKILL: Amazon EventBridge & EventBridge Scheduler

## Core Economics & Cost Drivers
1. **EventBridge Scheduler Pricing:**
   - 14,000,000 scheduled invocations per month are included in the AWS Free Tier. \$1.00 per million scheduled invocations thereafter.
2. **Universal AWS SDK Direct Integration:**
   - EventBridge Scheduler can directly call any AWS SDK API (e.g., `ec2:stopInstances`, `rds:stopDBCluster`) without provisioning or paying for an intermediate AWS Lambda function.

## Operational Playbook: Off-Hours Start/Stop
- **Timezone Precision:** Always configure `--schedule-expression-timezone` (e.g. `America/New_York`, `Asia/Kolkata`, or `UTC`).
- **Flexible Time Window:** Set flexible time window to `{ "Mode": "OFF" }` or `{ "Mode": "FLEXIBLE", "MaximumWindowInMinutes": 15 }` to avoid throttling spikes across large fleets.
- **Standby Server Check:** Before applying, always check whether an automated schedule already exists to avoid redundant rules or conflicting start/stop signals.

## Quick CLI Command (Direct SDK Target)
```bash
aws scheduler create-schedule \
  --name "stop-staging-db-nightly" \
  --schedule-expression "cron(0 20 ? * MON-FRI *)" \
  --schedule-expression-timezone "UTC" \
  --flexible-time-window '{"Mode":"OFF"}' \
  --target '{
    "Arn": "arn:aws:scheduler:::aws-sdk:rds:stopDBCluster",
    "RoleArn": "<SCHEDULER_ROLE_ARN>",
    "Input": "{\"DbClusterIdentifier\":\"stage-db-cluster\"}"
  }'
```
