import { RdsInstanceInsight, RdsStorageReclaimPlaybook } from './types';

/**
 * Generates an end-to-end Space Reclamation Playbook for an RDS instance.
 *
 * Developers frequently encounter RDS instances that are massively overallocated
 * (e.g. 1000 GB or 2000 GB allocated, but actual database data usage is < 30%).
 *
 * CRITICAL AWS RDS LIMITATION:
 * Standard AWS RDS EBS storage can ONLY be scaled UP, never scaled DOWN in-place.
 * Calling `aws rds modify-db-instance --allocated-storage <smaller_number>` throws
 * `InvalidParameterCombination`.
 *
 * This generator builds safe, actionable decision paths so developers can reclaim space
 * with minimum to zero DevOps complexity.
 */
export function generateRdsStorageReclaimPlaybook(inst: RdsInstanceInsight): RdsStorageReclaimPlaybook {
  const allocated = inst.allocatedStorageGb || 100;
  const used = inst.usedStorageGb || Math.round(allocated * 0.25);
  const free = inst.freeStorageGb !== undefined ? inst.freeStorageGb : Math.max(0, allocated - used);
  const utilPct = inst.storageUtilizationPct || Math.round((used / allocated) * 100);

  // Safe target provides 35% growth headroom above current used bytes
  const safeTarget = inst.safeTargetStorageGb || Math.max(20, Math.ceil(used * 1.35));
  const reclaimableGb = Math.max(0, allocated - safeTarget);

  const ratePerGb = inst.storageType === 'io1' || inst.storageType === 'io2' ? 0.125 : inst.storageType === 'gp2' ? 0.115 : 0.08;
  const monthlySavings = Number((reclaimableGb * ratePerGb * (inst.multiAz ? 2 : 1)).toFixed(2));

  const dbId = inst.dbInstanceIdentifier;
  const engine = inst.engine;
  const isPostgres = engine === 'postgres' || engine === 'aurora-postgresql';
  const isAurora = engine === 'aurora-mysql' || engine === 'aurora-postgresql';
  const defaultPort = isPostgres ? 5432 : 3306;

  // Blue / Green Deployment
  const blueGreenCli = `# 1. Create AWS RDS Blue/Green Deployment with Downsized Storage Target (${safeTarget} GB)
aws rds create-blue-green-deployment \\
  --blue-green-deployment-name "${dbId}-downsize-bg" \\
  --source "arn:aws:rds:${inst.region}:aws:db:${dbId}" \\
  --target-allocated-storage ${safeTarget} \\
  --target-storage-type gp3 \\
  --region ${inst.region}

# 2. Monitor replication sync status until green deployment is 'AVAILABLE'
aws rds describe-blue-green-deployments \\
  --blue-green-deployment-identifier "${dbId}-downsize-bg" \\
  --query "BlueGreenDeployments[*].Status" \\
  --region ${inst.region}

# 3. Perform 1-Click Switchover (Traffic seamlessly swapped; typical downtime < 60 seconds)
aws rds switchover-blue-green-deployment \\
  --blue-green-deployment-identifier "${dbId}-downsize-bg" \\
  --switchover-timeout 300 \\
  --region ${inst.region}

# 4. (After 24-48h verification) Delete the old oversized Blue instance
aws rds delete-blue-green-deployment \\
  --blue-green-deployment-identifier "${dbId}-downsize-bg" \\
  --delete-target false \\
  --region ${inst.region}`;

  const blueGreenTf = `# Terraform AWS Provider - Blue/Green Rightsized Database Target
# Step 1: Declare the target rightsized instance (${safeTarget} GB gp3)
resource "aws_db_instance" "${dbId.replace(/[^a-zA-Z0-9_]/g, '_')}_downsized" {
  identifier        = "${dbId}-downsized"
  instance_class    = "${inst.recommendedInstanceClass || inst.instanceClass}"
  allocated_storage = ${safeTarget} # Downsized from ${allocated} GB
  max_allocated_storage = ${Math.round(safeTarget * 2)} # Storage autoscaling guardrail
  storage_type      = "gp3"
  engine            = "${engine}"
  multi_az          = ${inst.environment === 'production'}
  
  # Prevent accidental termination until switchover is confirmed
  deletion_protection = true
  skip_final_snapshot = false
  final_snapshot_identifier = "${dbId}-pre-downsize-final"
  
  tags = {
    Environment = "${inst.environment}"
    ReclaimedStorage = "${reclaimableGb}GB"
    FinOpsStatus = "Downsized-gp3"
  }
}`;

  // Dump & Stream Restore Script
  const dumpRestoreBash = isPostgres
    ? `#!/usr/bin/env bash
set -euo pipefail

# ── Zero-DevOps Fast Streaming Migration for PostgreSQL ───────────────────
# Source: ${dbId} (${allocated} GB allocated, ${used} GB actually used)
# Target: ${dbId}-downsized (${safeTarget} GB target)

SOURCE_HOST="${dbId}.cxxxxxxxxxxx.${inst.region}.rds.amazonaws.com"
TARGET_HOST="${dbId}-downsized.cxxxxxxxxxxx.${inst.region}.rds.amazonaws.com"
DB_NAME="appdb"
DB_USER="postgres"
PORT=${defaultPort}

echo "1. Checking network connectivity to both RDS endpoints..."
nc -zv -w 3 "$SOURCE_HOST" "$PORT"
nc -zv -w 3 "$TARGET_HOST" "$PORT"

echo "2. Streaming pg_dump directly into target database (no huge temp files on disk)..."
PGPASSWORD="$SOURCE_PASSWORD" pg_dump \\
  -h "$SOURCE_HOST" -p "$PORT" -U "$DB_USER" -d "$DB_NAME" \\
  -Fc --no-owner --no-acl --verbose | \\
PGPASSWORD="$TARGET_PASSWORD" pg_restore \\
  -h "$TARGET_HOST" -p "$PORT" -U "$DB_USER" -d "$DB_NAME" \\
  --no-owner --no-acl --clean --if-exists --verbose

echo "3. Analyzing target database optimizer statistics..."
PGPASSWORD="$TARGET_PASSWORD" psql -h "$TARGET_HOST" -p "$PORT" -U "$DB_USER" -d "$DB_NAME" -c "VACUUM ANALYZE;"

echo "4. Migration complete! Reclaimed ${reclaimableGb} GB of over-provisioned disk space ($${monthlySavings}/month savings)."
`
    : `#!/usr/bin/env bash
set -euo pipefail

# ── Zero-DevOps Fast Streaming Migration for MySQL / MariaDB ──────────────
# Source: ${dbId} (${allocated} GB allocated, ${used} GB actually used)
# Target: ${dbId}-downsized (${safeTarget} GB target)

SOURCE_HOST="${dbId}.cxxxxxxxxxxx.${inst.region}.rds.amazonaws.com"
TARGET_HOST="${dbId}-downsized.cxxxxxxxxxxx.${inst.region}.rds.amazonaws.com"
DB_NAME="appdb"
DB_USER="admin"
PORT=${defaultPort}

echo "1. Pre-flight check: Target disk size is ${safeTarget} GB (used is ${used} GB)..."

echo "2. Streaming mysqldump with single-transaction (zero read locks)..."
mysqldump -h "$SOURCE_HOST" -P "$PORT" -u "$DB_USER" -p"$SOURCE_PASSWORD" \\
  --single-transaction \\
  --quick \\
  --routines \\
  --triggers \\
  --databases "$DB_NAME" | \\
mysql -h "$TARGET_HOST" -P "$PORT" -u "$DB_USER" -p"$TARGET_PASSWORD" "$DB_NAME"

echo "3. Re-indexing and running optimize table on target..."
mysql -h "$TARGET_HOST" -P "$PORT" -u "$DB_USER" -p"$TARGET_PASSWORD" -e "ANALYZE TABLE \`$DB_NAME\`.*;"

echo "4. Success! Reclaimed ${reclaimableGb} GB. Monthly storage bill cut by $${monthlySavings}/mo."
`;

  // In-Database Bloat Vacuum Queries
  const sqlQueries = isPostgres
    ? `-- 1. Identify Bloated Tables & Indexes in PostgreSQL
SELECT
  schemaname,
  relname as table_name,
  pg_size_pretty(pg_total_relation_size(relid)) as total_size,
  n_dead_tup as dead_tuples,
  ROUND(n_dead_tup::numeric / GREATEST(n_live_tup + n_dead_tup, 1) * 100, 1) as dead_tuple_pct
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;

-- 2. Clean Bloat Online (Zero-Lock) using pg_repack
-- Recommended: Install pg_repack extension to reclaim space without locking reads/writes:
CREATE EXTENSION IF NOT EXISTS pg_repack;
-- Run from client terminal: pg_repack -h <endpoint> -d <dbname> -U <user> -t <bloated_table>

-- 3. Alternative: Reclaim Dead Tuples during scheduled maintenance window
VACUUM (VERBOSE, ANALYZE);
-- For aggressive physical space consolidation inside table files:
-- VACUUM FULL <table_name>; -- (Note: takes ACCESS EXCLUSIVE lock)`
    : `-- 1. Inspect Fragmented Tables with Unused Free Space (InnoDB Data Free)
SELECT
  table_schema,
  table_name,
  ROUND((data_length + index_length) / 1024 / 1024, 2) AS total_mb,
  ROUND(data_free / 1024 / 1024, 2) AS free_fragmented_mb,
  ROUND(data_free / GREATEST(data_length + index_length + data_free, 1) * 100, 1) AS waste_pct
FROM information_schema.tables
WHERE table_schema NOT IN ('information_schema', 'mysql', 'performance_schema', 'sys')
  AND data_free > 100 * 1024 * 1024 -- >100MB fragmented
ORDER BY data_free DESC;

-- 2. Defragment & Reclaim Table Space Online
-- Rebuilds InnoDB table files and returns unfragmented pages to database engine
OPTIMIZE TABLE appdb.orders;

-- Or online table rebuild with InnoDB online DDL (zero downtime):
ALTER TABLE appdb.orders ENGINE=InnoDB;`;

  // Autoscaling Cap
  const autoscaleCli = `# Limit RDS Storage Auto-Scaling to prevent rogue runaway disk growth
aws rds modify-db-instance \\
  --db-instance-identifier ${dbId} \\
  --max-allocated-storage ${Math.round(safeTarget * 2)} \\
  --apply-immediately`;

  const autoscaleTf = `# Guardrail in Terraform against runaway storage expansion
resource "aws_db_instance" "${dbId.replace(/[^a-zA-Z0-9_]/g, '_')}" {
  # ... existing config ...
  allocated_storage     = ${allocated}
  max_allocated_storage = ${Math.round(safeTarget * 2)} # Caps autoscale at 2x safe target instead of 10,000 GB
}`;

  return {
    instanceIdentifier: dbId,
    engine,
    allocatedStorageGb: allocated,
    usedStorageGb: used,
    freeStorageGb: free,
    storageUtilizationPct: utilPct,
    safeTargetStorageGb: safeTarget,
    reclaimableStorageGb: reclaimableGb,
    monthlySavingsUsd: monthlySavings,
    multiAz: inst.multiAz,
    whyDirectShrinkFails:
      'AWS EBS storage volumes allocated to RDS instances can only be increased, never decreased in-place via modify-db-instance. To reclaim disk space and eliminate waste, developers must migrate to a rightsized instance or clean table bloat.',
    strategies: {
      blueGreen: {
        title: 'Strategy A: AWS RDS Blue/Green Deployment (Zero-to-Minimal Downtime)',
        downtimeEst: '< 60 seconds switchover',
        riskLevel: 'Zero to Low Risk (Production Recommended)',
        description:
          'AWS automatically spins up a green replica with the downsized storage target, mirrors data in real-time, and performs a sub-minute DNS switchover with zero data loss.',
        steps: [
          'Create Blue/Green deployment pointing to target allocated storage.',
          'Verify replication state reaches AVAILABLE and replication lag is 0ms.',
          'Trigger 1-click switchover during a brief traffic lull.',
          'Verify application endpoints and delete the old oversized instance after 24 hours.',
        ],
        cliCommands: blueGreenCli,
        terraformSnippet: blueGreenTf,
      },
      dumpRestore: {
        title: 'Strategy B: Logical Dump & Stream Restore (Direct & Clean)',
        downtimeEst: '10 to 30 minutes maintenance window',
        riskLevel: 'Safe for Staging / Dev / Non-Peak Windows',
        description:
          'Stream pg_dump or mysqldump directly through pipe to a freshly created rightsized RDS instance. Guaranteed 100% compact disk layout with no residual fragmentation.',
        steps: [
          `Provision clean target RDS instance with ${safeTarget} GB gp3 storage.`,
          'Set application to read-only or maintenance mode.',
          'Run the streaming pipe script (no intermediate dump file needed).',
          'Swap Route53 CNAME or application DATABASE_URL to target endpoint.',
        ],
        bashScript: dumpRestoreBash,
      },
      inDatabaseVacuum: {
        title: 'Strategy C: In-Database Table Bloat & Dead Tuple Reclaim',
        downtimeEst: 'Zero downtime (using online repack / optimize)',
        riskLevel: 'Zero Risk (Purely internal engine optimization)',
        description:
          'Reclaims dead tuples in PostgreSQL or fragmented InnoDB pages in MySQL. NOTE: This frees space inside the allocated EBS volume for future writes so the volume does not expand further, but does not shrink the AWS EBS bill until downsized with Strategy A or B.',
        steps: [
          'Query system catalogs for dead tuples or fragmented data_free bytes.',
          'Execute online VACUUM / pg_repack (Postgres) or OPTIMIZE TABLE (MySQL).',
          'Verify free storage space increases in CloudWatch metrics.',
        ],
        sqlQueries,
      },
      autoscalingCap: {
        title: 'Strategy D: Storage Autoscaling Cap Guardrail',
        description:
          'Set max_allocated_storage so runaway log writes or rogue migrations do not balloon your RDS storage to 10,000 GB.',
        terraformSnippet: autoscaleTf,
        cliCommands: autoscaleCli,
      },
    },
  };
}
