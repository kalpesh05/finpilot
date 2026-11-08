# SERVICE SKILL: Amazon DynamoDB (NoSQL Database)

## Core Economics & Cost Drivers
1. **Database Engine Matching (Rule Framework 02):**
   - **Key-Value & Session Caching Mandate:** If an architecture requires pure key-value lookups, user session caching, or unstructured metadata storage, flag any recommendation for a heavy relational RDS PostgreSQL/MySQL instance. Enforce high-speed **Amazon DynamoDB with On-Demand capacity scaling**.
   - *Justification:* DynamoDB On-Demand charges \$0.00 during idle periods with sub-10ms latency, zero connection pool limits, zero maintenance windows, and zero server provisioning overhead.
2. **Capacity Billing Modes:**
   - **On-Demand (Pay-Per-Request):** \$1.25/M write request units, \$0.25/M read request units. Best for unpredictable or spiky workloads.
   - **Provisioned with Auto-Scaling:** 5x–7x cheaper than On-Demand when baseline utilization is steady and sustained above 50%.
3. **Storage Tiering:**
   - Standard-Infrequent Access (Standard-IA) cuts storage by 60% (\$0.10/GB-mo vs \$0.25/GB-mo) for historical tables.

## Traps & Security Constraints
- **Public Subnet Exposure Mandate:** DynamoDB is a managed AWS service accessed securely via IAM Roles and AWS SigV4, or privately inside VPCs via **Gateway VPC Endpoints** (`com.amazonaws.<region>.dynamodb`) at zero data transfer cost. Never expose database access keys publicly.
- **Forgotten Time-To-Live (TTL):** Accumulating expired session records without native TTL enabled. Native TTL purges expired items automatically at \$0 write capacity cost.

## Production-Ready IaC (On-Demand DynamoDB with TTL)
```hcl
resource "aws_dynamodb_table" "sessions_table" {
  name         = "user-sessions"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "session_id"

  attribute {
    name = "session_id"
    type = "S"
  }

  ttl {
    attribute_name = "expires_at"
    enabled        = true
  }

  point_in_time_recovery {
    enabled = true
  }
}
```
