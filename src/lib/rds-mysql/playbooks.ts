/**
 * DBA Runbooks and Script Generators for Amazon Aurora & RDS MySQL
 */

export interface DbaRunbook {
  id: string;
  title: string;
  category: 'DDL' | 'Replication' | 'Proxy' | 'Failover' | 'Diagnostics' | 'Performance';
  description: string;
  prerequisites: string[];
  executionSteps: {
    title: string;
    description: string;
    language: 'sql' | 'bash' | 'json';
    code: string;
    isDestructive?: boolean;
    cautionNote?: string;
  }[];
}

export const DBA_RUNBOOKS: DbaRunbook[] = [
  {
    id: 'zero-downtime-ddl',
    title: 'Zero-Downtime Schema Change (Native INPLACE & pt-osc)',
    category: 'DDL',
    description: 'Safely alter large production MySQL/Aurora tables without taking metadata read/write locks, preventing connection spikes and replica lag.',
    prerequisites: [
      'Check free disk space: INPLACE requires temporary space equal to table size',
      'Verify no active long-running transactions (lock wait timeout risk)',
    ],
    executionSteps: [
      {
        title: 'Step 1: Check Active Long-Running Queries and Locks',
        description: 'Ensure no long transactions are holding metadata locks on the target table before starting DDL.',
        language: 'sql',
        code: `-- Check for running transactions older than 30 seconds
SELECT
  trx_id, trx_mysql_thread_id AS pid, trx_state, trx_started,
  TIMESTAMPDIFF(SECOND, trx_started, NOW()) AS duration_sec,
  trx_query
FROM information_schema.innodb_trx
WHERE TIMESTAMPDIFF(SECOND, trx_started, NOW()) > 30
ORDER BY trx_started ASC;

-- Check for metadata lock waits
SELECT * FROM performance_schema.metadata_locks
WHERE OBJECT_TYPE = 'TABLE' AND OBJECT_NAME = 'orders';`,
      },
      {
        title: 'Step 2: Execute Native INPLACE DDL (MySQL 8.0 & Aurora 3)',
        description: 'Runs concurrent DDL without table lock using ALGORITHM=INPLACE, LOCK=NONE.',
        language: 'sql',
        code: `-- Add an index without locking concurrent reads and writes
ALTER TABLE orders
  ADD INDEX idx_customer_created (customer_id, created_at),
  ALGORITHM=INPLACE, LOCK=NONE;

-- Add a column with default value (instant in MySQL 8.0 / Aurora 3)
ALTER TABLE orders
  ADD COLUMN fulfillment_status VARCHAR(32) DEFAULT 'PENDING',
  ALGORITHM=INSTANT;`,
      },
      {
        title: 'Step 3: Large Table Rewrite via gh-ost or pt-online-schema-change',
        description: 'For operations that require table copy (e.g. changing column data type) use gh-ost to throttle by Aurora replica lag.',
        language: 'bash',
        code: `# Run gh-ost with throttling pegged to Aurora Replica Lag (< 500ms)
gh-ost \\
  --host="aurora-cluster-writer.rds.amazonaws.com" \\
  --user="admin" \\
  --ask-pass \\
  --database="ecommerce" \\
  --table="orders" \\
  --alter="MODIFY COLUMN description TEXT" \\
  --throttle-query="SELECT IF(VARIABLE_VALUE > 1.0, 1, 0) FROM performance_schema.global_status WHERE VARIABLE_NAME = 'Aurora_replica_lag'" \\
  --max-load="Threads_running=50" \\
  --critical-load="Threads_running=100" \\
  --chunk-size=1500 \\
  --execute`,
      },
    ],
  },
  {
    id: 'aurora-failover-drill',
    title: 'Aurora Sub-30s Failover Drill & Priority Tiers',
    category: 'Failover',
    description: 'Configure multi-AZ Aurora promotion tiers to guarantee predictable failover targets, and execute controlled failover drills.',
    prerequisites: [
      'At least one Aurora Read Replica in a separate AZ',
      'Applications configured to connect to the Aurora Cluster Writer Endpoint',
    ],
    executionSteps: [
      {
        title: 'Step 1: Assign Failover Promotion Tiers (Tier 0 to Tier 15)',
        description: 'Assign Tier 0 or Tier 1 to your primary standby replica so Aurora promotes it first.',
        language: 'bash',
        code: `# Promote replica-1 to tier-0 (highest priority failover standby)
aws rds modify-db-instance \\
  --db-instance-identifier "aurora-prod-ecommerce-reader-1" \\
  --promotion-tier 0 \\
  --apply-immediately

# Assign tier-2 to analytical replica to prevent it from ever becoming writer
aws rds modify-db-instance \\
  --db-instance-identifier "aurora-prod-ecommerce-analytics" \\
  --promotion-tier 15 \\
  --apply-immediately`,
      },
      {
        title: 'Step 2: Trigger Zero-Data-Loss Manual Failover',
        description: 'Initiate graceful cluster failover. In Aurora, failover takes 15-30 seconds with no data loss.',
        language: 'bash',
        code: `# Trigger failover to specific standby instance
aws rds failover-db-cluster \\
  --db-cluster-identifier "aurora-prod-ecommerce" \\
  --target-db-instance-identifier "aurora-prod-ecommerce-reader-1"

# Monitor cluster failover event in real-time
aws rds describe-events \\
  --source-identifier "aurora-prod-ecommerce" \\
  --source-type db-cluster \\
  --duration 10`,
      },
    ],
  },
  {
    id: 'rds-proxy-setup',
    title: 'RDS Proxy Connection Pooler Deployment',
    category: 'Proxy',
    description: 'Deploy AWS RDS Proxy in front of Aurora/RDS MySQL to reduce connection storms from Lambda, ECS, and auto-scaling apps by up to 90%.',
    prerequisites: [
      'AWS Secrets Manager secret holding the MySQL database master credentials',
      'IAM Role allowing rds.amazonaws.com to get secret value',
    ],
    executionSteps: [
      {
        title: 'Step 1: Create IAM Auth Role for RDS Proxy',
        description: 'Allows RDS Proxy to authenticate users via Secrets Manager.',
        language: 'bash',
        code: `aws iam create-role \\
  --role-name "RDSProxyDatabaseRole" \\
  --assume-role-policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Principal": { "Service": "rds.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }]
  }'`,
      },
      {
        title: 'Step 2: Provision RDS Proxy with Connection Pooling Limits',
        description: 'Sets idle connection timeout and connection borrowing percentages.',
        language: 'bash',
        code: `aws rds create-db-proxy \\
  --db-proxy-name "aurora-prod-proxy" \\
  --engine-family "MYSQL" \\
  --auth '[{
    "AuthScheme": "SECRETS",
    "SecretArn": "arn:aws:secretsmanager:us-east-1:123456789012:secret:rds/mysql/prod-pwd",
    "IAMAuth": "DISABLED"
  }]' \\
  --role-arn "arn:aws:iam::123456789012:role/RDSProxyDatabaseRole" \\
  --vpc-subnet-ids "subnet-0a1b2c3d" "subnet-0e1f2a3b" \\
  --vpc-security-group-ids "sg-0987654321fedcba0" \\
  --idle-client-timeout 1800 \\
  --require-tls

# Register cluster target group
aws rds register-db-proxy-targets \\
  --db-proxy-name "aurora-prod-proxy" \\
  --target-group-name "default" \\
  --db-cluster-identifiers "aurora-prod-ecommerce"`,
      },
    ],
  },
  {
    id: 'diagnose-kill-slow-queries',
    title: 'Emergency DBA Slow Query & Deadlock Inspector',
    category: 'Diagnostics',
    description: 'Quickly find blocking transactions, locked tables, and unindexed queries consuming 100% CPU, and safely kill them.',
    prerequisites: ['MySQL PROCESS and SUPER/RDS Admin privilege'],
    executionSteps: [
      {
        title: 'Inspect Running Queries and Active Threads',
        description: 'Find long queries running for > 15 seconds.',
        language: 'sql',
        code: `-- List longest active queries with process IDs
SELECT
  id, user, host, db, command, time AS duration_seconds, state,
  LEFT(info, 120) AS query_preview
FROM information_schema.processlist
WHERE command != 'Sleep' AND time > 15
ORDER BY time DESC;

-- In Aurora: Check engine threads and internal locks
SHOW ENGINE INNODB STATUS\\G;`,
      },
      {
        title: 'Safely Terminate Runaway Query (RDS Procedure)',
        description: 'On AWS RDS & Aurora MySQL, use rds_kill or rds_kill_query instead of native KILL command.',
        language: 'sql',
        code: `-- Cancel only the executing SQL query without dropping the client connection
CALL mysql.rds_kill_query(14892);

-- If query is completely stuck in unkillable state, terminate the whole connection:
CALL mysql.rds_kill(14892);`,
      },
    ],
  },
];
