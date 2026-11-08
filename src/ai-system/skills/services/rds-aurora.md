# SERVICE SKILL: Amazon RDS & Amazon Aurora

## Core Economics & Cost Drivers
1. **Security First Mandate (Zero Public Exposure):**
   - **Never Publicly Accessible:** An RDS database or Aurora cluster must **NEVER** be assigned a public IP (`publicly_accessible = false`) or placed in a public subnet. Always deploy inside **Private Isolated Subnets** with no direct route to an Internet Gateway.
2. **Graviton Modernization (Rule Framework 01):**
   - Migrating older x86 (`db.r5.*`, `db.m5.*`) to Graviton3 (`db.r7g.*`) or Graviton4 (`db.r8g.*`) cuts instance pricing by 18%–20% and boosts MySQL/PostgreSQL query throughput by up to 30% with ZERO application code changes.
3. **Storage & IOPS Optimization (Rule Framework 02):**
   - **Mandatory `gp3` Lockdown:** Upgrade legacy `gp2` storage to `gp3` for an immediate 20% storage cost reduction.
   - **Decoupled Baseline Performance:** Standalone RDS on `gp3` grants **3,000 IOPS and 125 MB/s baseline throughput for free**. Do not provision additional paid IOPS unless database metrics exceed 3,000 IOPS.
4. **RDS Proxy & Connection Pooling:**
   - For unpredictable or serverless (Lambda/Fargate) connection surges, front RDS with **AWS RDS Proxy** to eliminate connection exhaustion, pool database connections, and cut failover times by up to 66%.
5. **Workload State Cross-Reference:**
   - If user requirements describe pure key-value storage, temporary caching, or simple session state, do not deploy RDS Postgres. Redirect to **Amazon DynamoDB with On-Demand capacity scaling**.

## Traps & Operational Pitfalls
- **Public Subnet Misconfiguration:** Creating DB Subnet Groups containing public subnets exposes port 5432/3306 to brute-force security risks.
- **Over-Provisioned Multi-AZ on Staging:** Staging and dev environments rarely require Multi-AZ standby replication. Keeping staging on Single-AZ cuts database compute in half.
- **The 7-Day Auto-Restart Trap:** AWS automatically starts stopped RDS instances after 7 consecutive calendar days.

## Production-Ready IaC (Secure Private Subnet RDS on gp3)
```hcl
resource "aws_db_instance" "app_db" {
  identifier             = "production-db-instance"
  instance_class         = "db.r7g.xlarge" # AWS Graviton3
  allocated_storage      = 100
  storage_type           = "gp3"           # Decoupled free 3000 IOPS / 125 MB/s
  publicly_accessible    = false           # Strictly private isolated
  db_subnet_group_name   = "private-isolated-db-subnet-group"
  vpc_security_group_ids = ["sg-0123456789abcdef0"]
  skip_final_snapshot    = false
  final_snapshot_identifier = "production-db-final-snapshot"
}
```
