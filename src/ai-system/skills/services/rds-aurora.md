# SERVICE SKILL: Amazon RDS & Amazon Aurora

## Core Economics & Cost Drivers
1. **Engine Pricing:**
   - Aurora Serverless v2: Billed per ACU-hour (\$0.12/ACU-hr in us-east-1). Scales in fractions of 0.5 ACUs. Set minimum ACU to 0.5 or 1.0 for dev/staging.
   - Provisioned Aurora & RDS: Hourly rate per instance class.
2. **Graviton Modernization:**
   - Migrating older x86 (`db.r5.*`, `db.m5.*`) to Graviton3 (`db.r7g.*`) or Graviton4 (`db.r8g.*`) cuts instance costs by 18%–20% and boosts MySQL/PostgreSQL query throughput by up to 30% with ZERO application code changes.
   - Always check current instance class: if already running `db.r7g.*`, `db.r8g.*`, or `db.t4g.*`, it is already modernized!
3. **Storage & IOPS Optimization:**
   - Standalone RDS: Migrating from `gp2` to `gp3` saves 20% on storage costs while granting baseline 3,000 IOPS and 125 MB/s throughput for free.
   - Aurora I/O-Optimized: Ideal when I/O request costs exceed 25% of total Aurora spend.

## Traps & Operational Pitfalls
- **Aurora vs Standalone Start/Stop Commands:**
  - Aurora must be stopped at Cluster level: `aws rds stop-db-cluster --db-cluster-identifier <CLUSTER_ID>`.
  - Standalone RDS is stopped at Instance level: `aws rds stop-db-instance --db-instance-identifier <INSTANCE_ID>`.
- **The 7-Day Auto-Restart Trap:** AWS automatically starts any stopped RDS instance/cluster after 7 continuous calendar days for routine maintenance.
- **Over-Provisioned Multi-AZ on Staging:** Staging databases rarely need Multi-AZ synchronous standby replication. Keeping staging on Single-AZ cuts staging database costs in half.

## Quick CLI Modification
```bash
# Upgrade standalone RDS instance storage to gp3
aws rds modify-db-instance --db-instance-identifier <DB_ID> --storage-type gp3 --apply-immediately
```
