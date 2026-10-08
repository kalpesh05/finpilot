# ACTION PLAYBOOK: Resource Start/Stop Schedule Automation

## Purpose
Safely schedule off-hours shutdown for non-production environments (Dev, Staging, QA, Standby) using Amazon EventBridge Scheduler.

## Execution Rules
1. **Audit Existing Schedules First:**
   - Always run `inspectResourceSchedules()` first.
   - If the target resource ALREADY has an active start/stop schedule, **warn the user immediately** and do not propose creating a duplicate schedule!

2. **Target Scope: Dev/Staging vs Production:**
   - Strongly caution against scheduling shutdowns on Production systems (causes downtime for real users).
   - Target Dev, Staging, and Standby instances, where shutting down off-hours (e.g. 7 PM to 7 AM + weekends) cuts running hours from 720 to ~190 hours/month (**~68% to ~73% cost cut**).

3. **Aurora vs Standalone RDS Distinction:**
   - Aurora DB Clusters: Must use `rds:startDBCluster` and `rds:stopDBCluster` targeting `DbClusterIdentifier`.
   - Standalone RDS: Must use `rds:startDBInstance` and `rds:stopDBInstance` targeting `DbInstanceIdentifier`.

4. **The 7-Day Auto-Restart Trap:**
   - Explicitly warn the user: AWS RDS automatically restarts any stopped database after 7 consecutive calendar days for maintenance.
   - A schedule MUST include both a weekday stop and a regular start trigger to avoid being caught by unexpected maintenance reboots.

5. **Modern AWS EventBridge Scheduler Standards:**
   - Use `aws scheduler create-schedule` with direct universal SDK invocation (`arn:aws:scheduler:::aws-sdk:rds:stopDBCluster` or `ec2:stopInstances`). Do not generate legacy Lambda functions when the universal target is supported.
