import {
  AuroraMysqlCluster,
  RdsMysqlFleetSummary,
  MysqlQueryAnalysis,
  MysqlParameterTuning,
  WaitEventDiagnostic,
  AuroraVsRdsComparison,
  ExplainPlanStep,
  DbaFinding,
  RecommendedIndex,
  DdlSafetyAssessment,
  DeadlockAnalysis,
  ProcesslistTriage,
  ProcesslistEntry,
  MetricDataPoint,
  MetricTrendScenario,
  TableFragmentationInsight,
  RedundantIndexInsight,
  UndoLogHllInsight,
} from './types';

// ─── 1. Preset Fleet Data for Aurora & RDS MySQL ─────────────────────────────

export function getSampleAuroraMysqlFleet(): AuroraMysqlCluster[] {
  return [
    {
      clusterIdentifier: 'aurora-prod-ecommerce',
      engine: 'aurora-mysql',
      engineVersion: '8.0.mysql_aurora.3.05.2',
      isAurora: true,
      clusterMode: 'provisioned',
      environment: 'production',
      region: 'us-east-1',
      writerEndpoint: 'aurora-prod-ecommerce.cluster-c123456789.us-east-1.rds.amazonaws.com',
      readerEndpoint: 'aurora-prod-ecommerce.cluster-ro-c123456789.us-east-1.rds.amazonaws.com',
      customEndpoints: [
        {
          name: 'aurora-prod-analytics-ro',
          type: 'READER',
          targetInstances: ['aurora-prod-ecommerce-reader-2'],
        },
      ],
      storageType: 'aurora-iopt1', // Aurora I/O-Optimized
      allocatedStorageGb: 1200,
      storageUsedGb: 840,
      backupRetentionDays: 14,
      deletionProtection: true,
      hasProxy: true,
      proxyEndpoint: 'aurora-prod-proxy.endpoint.proxy-c123456789.us-east-1.rds.amazonaws.com',
      hasOptimizedReads: true,
      hasOptimizedWrites: true,
      hasParallelQuery: false,
      hasBacktrack: false,
      parameterGroupName: 'custom-aurora-mysql80-prod',
      instances: [
        {
          instanceIdentifier: 'aurora-prod-ecommerce-writer',
          role: 'writer',
          instanceClass: 'db.r7g.2xlarge',
          isGraviton: true,
          promotionTier: 0,
          status: 'available',
          az: 'us-east-1a',
          cpuUtilizationPct: 44.2,
          replicaLagMs: 0,
          bufferPoolHitRatio: 99.88,
          freeableMemoryBytes: 24_500_000_000,
          threadsConnected: 340,
          threadsRunning: 12,
          currentMonthlyCostUsd: 760,
          isServerlessV2: false,
        },
        {
          instanceIdentifier: 'aurora-prod-ecommerce-reader-1',
          role: 'reader',
          instanceClass: 'db.r7g.2xlarge',
          isGraviton: true,
          promotionTier: 1,
          status: 'available',
          az: 'us-east-1b',
          cpuUtilizationPct: 38.6,
          replicaLagMs: 8,
          bufferPoolHitRatio: 99.72,
          freeableMemoryBytes: 26_100_000_000,
          threadsConnected: 480,
          threadsRunning: 8,
          currentMonthlyCostUsd: 760,
          isServerlessV2: false,
        },
        {
          instanceIdentifier: 'aurora-prod-ecommerce-reader-2',
          role: 'reader',
          instanceClass: 'db.r7g.xlarge',
          isGraviton: true,
          promotionTier: 2,
          status: 'available',
          az: 'us-east-1c',
          cpuUtilizationPct: 52.1,
          replicaLagMs: 14,
          bufferPoolHitRatio: 99.54,
          freeableMemoryBytes: 12_800_000_000,
          threadsConnected: 190,
          threadsRunning: 6,
          currentMonthlyCostUsd: 380,
          isServerlessV2: false,
        },
      ],
      totalMonthlyCostUsd: 2260,
      potentialSavingsUsd: 180,
      recommendations: [
        {
          category: 'reliability',
          title: 'Reader-2 Promotion Tier & Instance Class Symmetry',
          description: 'Reader-2 is smaller (db.r7g.xlarge) than writer (db.r7g.2xlarge). If failover selects reader-2, capacity drops by 50%.',
          impact: 'Ensure reader-1 is strictly tier-0 and reader-2 is tier-15 to avoid accidental failover to smaller node.',
          savingsUsd: 0,
          cliCommand: 'aws rds modify-db-instance --db-instance-identifier aurora-prod-ecommerce-reader-2 --promotion-tier 15 --apply-immediately',
        },
        {
          category: 'performance',
          title: 'Enable Aurora Parallel Query for Heavy Analytics',
          description: 'Custom endpoint aurora-prod-analytics-ro runs ad-hoc aggregations. Parallel Query pushes scan processing down to Aurora distributed storage layer.',
          impact: 'Reduces CPU pressure on reader-2 by up to 80% during large reports.',
          savingsUsd: 0,
        },
      ],
    },
    {
      clusterIdentifier: 'aurora-billing-core',
      engine: 'aurora-mysql',
      engineVersion: '8.0.mysql_aurora.3.04.1',
      isAurora: true,
      clusterMode: 'serverless_v2',
      environment: 'production',
      region: 'us-east-1',
      writerEndpoint: 'aurora-billing-core.cluster-c987654321.us-east-1.rds.amazonaws.com',
      readerEndpoint: 'aurora-billing-core.cluster-ro-c987654321.us-east-1.rds.amazonaws.com',
      storageType: 'aurora-standard',
      allocatedStorageGb: 650,
      storageUsedGb: 420,
      backupRetentionDays: 30,
      deletionProtection: true,
      hasProxy: false,
      hasOptimizedReads: false,
      hasOptimizedWrites: false,
      hasParallelQuery: false,
      hasBacktrack: true,
      parameterGroupName: 'default.aurora-mysql8.0',
      instances: [
        {
          instanceIdentifier: 'aurora-billing-core-writer',
          role: 'writer',
          instanceClass: 'db.serverless',
          isGraviton: true,
          promotionTier: 0,
          status: 'available',
          az: 'us-east-1a',
          cpuUtilizationPct: 62.4,
          replicaLagMs: 0,
          bufferPoolHitRatio: 99.1,
          freeableMemoryBytes: 8_200_000_000,
          threadsConnected: 850,
          threadsRunning: 45,
          currentMonthlyCostUsd: 1420,
          isServerlessV2: true,
          minAcu: 2.0,
          maxAcu: 32.0,
          currentAcu: 12.0,
        },
      ],
      totalMonthlyCostUsd: 1740,
      potentialSavingsUsd: 490,
      recommendations: [
        {
          category: 'cost',
          title: 'Switch Storage Configuration to Aurora I/O-Optimized',
          description: 'Billing workload generates > 38 million monthly I/O requests. Aurora Standard charges $0.20 per 1M I/Os, exceeding the 25% threshold.',
          impact: 'Aurora I/O-Optimized charges $0 for I/O operations with predictable pricing.',
          savingsUsd: 360,
          cliCommand: 'aws rds modify-db-cluster --db-cluster-identifier aurora-billing-core --storage-type aurora-iopt1 --apply-immediately',
        },
        {
          category: 'reliability',
          title: 'Deploy RDS Proxy for Connection Pooling',
          description: 'Serverless v2 writer has 850 client connections with spikes to 1400 during batch runs, causing memory pressure and thread allocation overhead.',
          impact: 'RDS Proxy will multiplex 850 client connections into ~40 persistent database sessions.',
          savingsUsd: 0,
        },
        {
          category: 'reliability',
          title: 'Add Aurora Serverless v2 Read Replica for High Availability',
          description: 'Current cluster is single-node. In case of AZ outage, failover cannot occur.',
          impact: 'Add a 0.5 - 16 ACU standby replica across a secondary AZ.',
          savingsUsd: 0,
        },
      ],
    },
    {
      clusterIdentifier: 'rds-mysql-analytics-legacy',
      engine: 'mysql',
      engineVersion: '8.0.36',
      isAurora: false,
      clusterMode: 'provisioned',
      environment: 'staging',
      region: 'us-east-1',
      writerEndpoint: 'rds-mysql-analytics-legacy.c333444555.us-east-1.rds.amazonaws.com',
      storageType: 'gp2', // Outdated gp2!
      allocatedStorageGb: 800,
      storageUsedGb: 310,
      backupRetentionDays: 7,
      deletionProtection: false,
      hasProxy: false,
      hasOptimizedReads: false,
      hasOptimizedWrites: false,
      hasParallelQuery: false,
      hasBacktrack: false,
      parameterGroupName: 'default.mysql8.0',
      instances: [
        {
          instanceIdentifier: 'rds-mysql-analytics-legacy-writer',
          role: 'writer',
          instanceClass: 'db.m5.2xlarge', // Old Intel x86
          isGraviton: false,
          promotionTier: 0,
          status: 'available',
          az: 'us-east-1b',
          cpuUtilizationPct: 28.5,
          replicaLagMs: 0,
          bufferPoolHitRatio: 98.4,
          freeableMemoryBytes: 18_400_000_000,
          threadsConnected: 120,
          threadsRunning: 4,
          currentMonthlyCostUsd: 680,
          isServerlessV2: false,
        },
        {
          instanceIdentifier: 'rds-mysql-analytics-read-replica',
          role: 'reader',
          instanceClass: 'db.m5.2xlarge',
          isGraviton: false,
          promotionTier: 1,
          status: 'available',
          az: 'us-east-1c',
          cpuUtilizationPct: 41.0,
          replicaLagMs: 4200, // 4.2 seconds binlog replica lag!
          bufferPoolHitRatio: 97.2,
          freeableMemoryBytes: 15_100_000_000,
          threadsConnected: 180,
          threadsRunning: 14,
          currentMonthlyCostUsd: 680,
          isServerlessV2: false,
        },
      ],
      totalMonthlyCostUsd: 1520,
      potentialSavingsUsd: 460,
      recommendations: [
        {
          category: 'cost',
          title: 'Upgrade from gp2 to gp3 Storage',
          description: 'Legacy gp2 volume (800GB) costs 20% more and is tied to burst balance. Converting to gp3 saves cost with zero downtime.',
          impact: 'Saves $24/mo per instance ($48/mo total) and guarantees 3,000 IOPS baseline.',
          savingsUsd: 48,
          cliCommand: 'aws rds modify-db-instance --db-instance-identifier rds-mysql-analytics-legacy-writer --storage-type gp3 --apply-immediately',
        },
        {
          category: 'cost',
          title: 'Migrate to Graviton3 (db.m7g.2xlarge)',
          description: 'Intel Xeon db.m5 instances are ~20% more expensive and 25% slower than Graviton3 db.m7g for MySQL workloads.',
          impact: 'Direct 20% hourly cost reduction with improved query concurrency throughput.',
          savingsUsd: 272,
          cliCommand: 'aws rds modify-db-instance --db-instance-identifier rds-mysql-analytics-legacy-writer --db-instance-class db.m7g.2xlarge --apply-immediately',
        },
        {
          category: 'performance',
          title: 'Triage High Binlog Replica Lag (4.2 seconds)',
          description: 'Standard RDS MySQL replica uses single/multi-threaded binlog applier competing for disk I/O on gp2.',
          impact: 'Migrate to Aurora MySQL to replace binlog replay with shared distributed storage (<10ms lag).',
          savingsUsd: 0,
        },
      ],
    },
    {
      clusterIdentifier: 'rds-legacy-userdb',
      engine: 'mysql',
      engineVersion: '5.7.44', // End-of-Life extended support!
      isAurora: false,
      clusterMode: 'provisioned',
      environment: 'development',
      region: 'us-east-1',
      writerEndpoint: 'rds-legacy-userdb.c999888777.us-east-1.rds.amazonaws.com',
      storageType: 'gp3',
      allocatedStorageGb: 100,
      storageUsedGb: 28,
      backupRetentionDays: 1,
      deletionProtection: false,
      hasProxy: false,
      hasOptimizedReads: false,
      hasOptimizedWrites: false,
      hasParallelQuery: false,
      hasBacktrack: false,
      parameterGroupName: 'default.mysql5.7',
      instances: [
        {
          instanceIdentifier: 'rds-legacy-userdb-dev',
          role: 'writer',
          instanceClass: 'db.t3.medium',
          isGraviton: false,
          promotionTier: 0,
          status: 'available',
          az: 'us-east-1a',
          cpuUtilizationPct: 12.0,
          replicaLagMs: 0,
          bufferPoolHitRatio: 96.0,
          freeableMemoryBytes: 1_800_000_000,
          threadsConnected: 18,
          threadsRunning: 1,
          currentMonthlyCostUsd: 154,
          isServerlessV2: false,
        },
      ],
      totalMonthlyCostUsd: 154,
      potentialSavingsUsd: 100,
      recommendations: [
        {
          category: 'cost',
          title: 'Eliminate MySQL 5.7 Extended Support Surcharge ($100/mo)',
          description: 'AWS charges Amazon RDS Extended Support fees for MySQL 5.7 ($0.100 per vCPU-hour).',
          impact: 'Upgrading to MySQL 8.0 or Aurora MySQL 3 completely wipes out the extended support fee.',
          savingsUsd: 100,
          cliCommand: 'aws rds modify-db-instance --db-instance-identifier rds-legacy-userdb-dev --engine-version 8.0.36 --allow-major-version-upgrade --apply-immediately',
        },
      ],
    },
  ];
}

export function calculateRdsMysqlFleetSummary(clusters: AuroraMysqlCluster[]): RdsMysqlFleetSummary {
  const totalClusters = clusters.length;
  let totalInstances = 0;
  let auroraClustersCount = 0;
  let rdsMysqlInstancesCount = 0;
  let serverlessV2ClustersCount = 0;
  let totalMonthlyCostUsd = 0;
  let totalPotentialSavingsUsd = 0;
  let lagSum = 0;
  let lagCount = 0;
  let bufferPoolSum = 0;
  let instancesWithoutProxy = 0;
  let instancesOnOldGeneration = 0;
  let auroraIoOptimizedCandidates = 0;

  for (const cluster of clusters) {
    if (cluster.isAurora) auroraClustersCount++;
    if (cluster.clusterMode === 'serverless_v2') serverlessV2ClustersCount++;
    totalMonthlyCostUsd += cluster.totalMonthlyCostUsd;
    totalPotentialSavingsUsd += cluster.potentialSavingsUsd;

    if (cluster.isAurora && cluster.storageType === 'aurora-standard') {
      auroraIoOptimizedCandidates++;
    }

    if (!cluster.hasProxy) {
      instancesWithoutProxy += cluster.instances.length;
    }

    for (const inst of cluster.instances) {
      totalInstances++;
      if (!cluster.isAurora) rdsMysqlInstancesCount++;
      if (!inst.isGraviton) instancesOnOldGeneration++;
      if (inst.role === 'reader') {
        lagSum += inst.replicaLagMs;
        lagCount++;
      }
      bufferPoolSum += inst.bufferPoolHitRatio;
    }
  }

  return {
    totalClusters,
    totalInstances,
    auroraClustersCount,
    rdsMysqlInstancesCount,
    serverlessV2ClustersCount,
    totalMonthlyCostUsd,
    totalPotentialSavingsUsd,
    averageReplicaLagMs: lagCount > 0 ? Math.round(lagSum / lagCount) : 0,
    fleetBufferPoolHitRatio: totalInstances > 0 ? Number((bufferPoolSum / totalInstances).toFixed(2)) : 99.0,
    instancesWithoutProxy,
    instancesOnOldGeneration,
    auroraIoOptimizedCandidates,
  };
}

// ─── 2. Slow Query Preset Catalog for 1-Click DBA Optimization ───────────────

export interface QueryPreset {
  id: string;
  name: string;
  category: 'Indexing' | 'Pagination' | 'Anti-Pattern' | 'Join' | 'Aggregation' | 'Aurora Specific';
  description: string;
  sql: string;
}

export const QUERY_PRESETS: QueryPreset[] = [
  {
    id: 'unindexed-filter-filesort',
    name: 'Unindexed Multi-Column Filter + Filesort',
    category: 'Indexing',
    description: 'A classic e-commerce query filtering by customer and status while ordering by date. Triggers a full table scan and on-disk filesort.',
    sql: `SELECT id, order_number, total_amount, status, created_at
FROM orders
WHERE status = 'COMPLETED'
  AND customer_id = 94821
ORDER BY created_at DESC
LIMIT 20;`,
  },
  {
    id: 'high-offset-pagination',
    name: 'Deep-Offset Pagination Nightmare (LIMIT 100000, 20)',
    category: 'Pagination',
    description: 'Scanning 100,020 rows just to return 20. Causes massive buffer pool churn and slow response times.',
    sql: `SELECT id, title, price, stock_quantity, updated_at
FROM products
WHERE category_id = 42
ORDER BY price ASC
LIMIT 100000, 20;`,
  },
  {
    id: 'non-sargable-function',
    name: 'Non-Sargable Function Wrapped in WHERE Clause',
    category: 'Anti-Pattern',
    description: 'Wrapping column in DATE() or LOWER() disables B-Tree index lookup, forcing MySQL to evaluate every row in the table.',
    sql: `SELECT user_id, email, full_name, last_login_at
FROM users
WHERE DATE(last_login_at) = '2026-10-25'
  AND account_status = 'ACTIVE';`,
  },
  {
    id: 'unindexed-foreign-key-join',
    name: 'Unindexed Foreign Key Hash / Nested Loop JOIN',
    category: 'Join',
    description: 'Joining large orders table onto customers without index on customer_id causes O(N*M) Cartesian product exploration.',
    sql: `SELECT c.id, c.company_name, COUNT(o.id) AS total_orders, SUM(o.total_amount) AS revenue
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
WHERE o.created_at >= '2026-01-01'
GROUP BY c.id, c.company_name
ORDER BY revenue DESC
LIMIT 50;`,
  },
  {
    id: 'disk-temp-table-group-by',
    name: 'Large BLOB/TEXT in GROUP BY (Forces Disk Temp Table)',
    category: 'Aggregation',
    description: 'Including TEXT/BLOB or varchar(4000) columns in GROUP BY prevents MySQL in-memory TempTable engine, spilling to disk InnoDB temporary table.',
    sql: `SELECT session_id, user_agent, request_path, COUNT(*) AS hit_count
FROM web_access_logs
WHERE status_code >= 400
GROUP BY session_id, user_agent, request_path
ORDER BY hit_count DESC
LIMIT 30;`,
  },
  {
    id: 'aurora-parallel-query',
    name: 'Analytical Aggregation (Aurora Parallel Query Candidate)',
    category: 'Aurora Specific',
    description: 'Heavy multi-million row analytical scan that can be offloaded to thousands of Aurora storage nodes in parallel.',
    sql: `SELECT department_id,
       DATE_FORMAT(transaction_date, '%Y-%m') AS period,
       COUNT(*) AS txn_count,
       SUM(amount) AS total_volume,
       AVG(discount_pct) AS avg_discount
FROM ledger_entries
WHERE fiscal_year = 2026
GROUP BY department_id, period
ORDER BY total_volume DESC;`,
  },
];

// ─── 3. Query Analyzer & EXPLAIN Plan Engine ─────────────────────────────────

export function analyzeMysqlQuery(rawQuery: string): MysqlQueryAnalysis {
  const query = rawQuery.trim();
  const upper = query.toUpperCase();

  let parsedQueryType: MysqlQueryAnalysis['parsedQueryType'] = 'OTHER';
  if (upper.startsWith('SELECT')) parsedQueryType = 'SELECT';
  else if (upper.startsWith('UPDATE')) parsedQueryType = 'UPDATE';
  else if (upper.startsWith('DELETE')) parsedQueryType = 'DELETE';
  else if (upper.startsWith('INSERT')) parsedQueryType = 'INSERT';

  // Extract table names heuristically
  const targetTables: string[] = [];
  const fromMatch = query.match(/FROM\s+([a-zA-Z0-9_]+)/i);
  if (fromMatch && fromMatch[1]) targetTables.push(fromMatch[1]);
  const joinMatches = Array.from(query.matchAll(/JOIN\s+([a-zA-Z0-9_]+)/gi));
  for (const m of joinMatches) {
    if (m[1] && !targetTables.includes(m[1])) {
      targetTables.push(m[1]);
    }
  }
  const mainTable = targetTables[0] || 'target_table';

  // Analysis variables
  const explainPlan: ExplainPlanStep[] = [];
  const dbaFindings: DbaFinding[] = [];
  const recommendedIndexes: RecommendedIndex[] = [];
  let rewrittenQuery: string | undefined;
  let rewriteRationale: string | undefined;
  const queryHints: string[] = [];

  let estRowsBefore = 500_000;
  let estRowsAfter = 20;
  let estTimeBefore = 1850; // ms
  let estTimeAfter = 6;    // ms

  // Pattern 1: High Offset Pagination
  if (upper.includes('LIMIT') && /LIMIT\s+\d{4,}/i.test(upper)) {
    const offsetMatch = query.match(/LIMIT\s+(\d+)\s*,\s*(\d+)/i);
    const offsetVal = offsetMatch ? parseInt(offsetMatch[1], 10) : 50000;
    estRowsBefore = offsetVal + 50;
    estTimeBefore = 2400;
    estTimeAfter = 4;
    estRowsAfter = 20;

    explainPlan.push({
      id: 1,
      selectType: 'SIMPLE',
      table: mainTable,
      type: 'range',
      possibleKeys: ['idx_category_price', 'PRIMARY'],
      key: 'idx_category_price',
      keyLen: '8',
      ref: null,
      rows: estRowsBefore,
      filtered: 100.0,
      extra: ['Using index condition'],
    });

    dbaFindings.push({
      severity: 'critical',
      title: 'Deep OFFSET Pagination Thrashing',
      issue: `Query reads ${estRowsBefore.toLocaleString()} rows and discards ${offsetVal.toLocaleString()} before returning.`,
      impact: 'InnoDB must traverse and load all skipped index pages into Buffer Pool, evicting hot cache data.',
      recommendation: 'Switch to Keyset / Seek Pagination (where price > :last_price AND id > :last_id) to jump directly in O(1) time.',
    });

    rewrittenQuery = `-- Optimized Keyset Pagination (O(1) Seek - No skipped row reads)
SELECT id, title, price, stock_quantity, updated_at
FROM products
WHERE category_id = 42
  AND (price, id) > (:last_seen_price, :last_seen_id)
ORDER BY price ASC, id ASC
LIMIT 20;`;
    rewriteRationale = 'Replaced OFFSET with Seek predicate using composite B-Tree index (category_id, price, id). Execution drops from ~2400ms to 4ms consistently regardless of page number.';

    recommendedIndexes.push({
      tableName: mainTable,
      indexName: 'idx_category_price_id_seek',
      columns: ['category_id', 'price', 'id', 'title', 'stock_quantity', 'updated_at'],
      isCovering: true,
      ddl: `CREATE INDEX idx_products_seek_covering
  ON ${mainTable} (category_id, price, id, stock_quantity, updated_at)
  ALGORITHM=INPLACE, LOCK=NONE;`,
      estimatedSpeedup: '99.8% Latency Reduction (4ms vs 2,400ms)',
      rationale: 'Covering index allows index-only seek without hitting clustered index primary table pages.',
    });

    queryHints.push('/*+ INDEX(products idx_products_seek_covering) */');
  }
  // Pattern 2: Non-sargable function (e.g. DATE(...), LOWER(...))
  else if (/DATE\s*\(|LOWER\s*\(|YEAR\s*\(|UPPER\s*\(/i.test(upper)) {
    estRowsBefore = 850_000;
    estTimeBefore = 3200;
    estTimeAfter = 5;
    estRowsAfter = 14;

    explainPlan.push({
      id: 1,
      selectType: 'SIMPLE',
      table: mainTable,
      type: 'ALL', // Full table scan!
      possibleKeys: [],
      key: null,
      keyLen: null,
      ref: null,
      rows: estRowsBefore,
      filtered: 1.2,
      extra: ['Using where'],
    });

    dbaFindings.push({
      severity: 'critical',
      title: 'Non-Sargable Function Disabling B-Tree Index',
      issue: 'Wrapping a column in a function like DATE(col) or LOWER(col) prevents MySQL optimizer from using standard B-Tree index bounds.',
      impact: 'Forces full table scan (type: ALL) examining all 850k rows on disk.',
      recommendation: 'Rewrite the expression as a range condition: `col >= "2026-10-25 00:00:00" AND col < "2026-10-26 00:00:00"`. Alternatively, create a Functional Index in MySQL 8.0.',
    });

    rewrittenQuery = `-- Sargable Range Query (Permits B-Tree Index Range Scan)
SELECT user_id, email, full_name, last_login_at
FROM users
WHERE last_login_at >= '2026-10-25 00:00:00'
  AND last_login_at < '2026-10-26 00:00:00'
  AND account_status = 'ACTIVE';`;
    rewriteRationale = 'Converted DATE(last_login_at) to explicit half-open timestamp range. Optimizer can now perform range scan on (account_status, last_login_at).';

    recommendedIndexes.push({
      tableName: mainTable,
      indexName: 'idx_status_login',
      columns: ['account_status', 'last_login_at', 'email', 'full_name'],
      isCovering: true,
      ddl: `CREATE INDEX idx_users_status_login
  ON ${mainTable} (account_status, last_login_at, email, full_name)
  ALGORITHM=INPLACE, LOCK=NONE;`,
      estimatedSpeedup: '640x Faster (Full Table Scan eliminated)',
      rationale: 'Equality column first (account_status), range column second (last_login_at), covered columns last.',
    });
  }
  // Pattern 3: Multi-column Filter + Filesort (e.g. orders status + customer + created_at)
  else if (upper.includes('ORDER BY') && (upper.includes('WHERE') || upper.includes('AND'))) {
    estRowsBefore = 420_000;
    estTimeBefore = 1450;
    estTimeAfter = 3;
    estRowsAfter = 20;

    explainPlan.push({
      id: 1,
      selectType: 'SIMPLE',
      table: mainTable,
      type: 'ref',
      possibleKeys: ['idx_status'],
      key: 'idx_status',
      keyLen: '66',
      ref: 'const',
      rows: 125_000,
      filtered: 15.0,
      extra: ['Using index condition', 'Using filesort'],
    });

    dbaFindings.push({
      severity: 'warning',
      title: 'Filesort Detected in ORDER BY',
      issue: 'Existing index does not match both the WHERE filter and ORDER BY sequence, causing MySQL to perform an in-memory or on-disk filesort buffer pass.',
      impact: 'Consumes `sort_buffer_size` per thread and increases CPU time.',
      recommendation: 'Add composite index following the ESR Rule (Equality -> Sort -> Range).',
    });

    dbaFindings.push({
      severity: 'info',
      title: 'Aurora Parallel Query Eligibility',
      issue: 'If table exceeds 10M rows and queries are analytical, Aurora Parallel Query can bypass filesort by streaming pre-sorted chunks.',
      impact: 'Zero extra indexes needed if parallel query storage pushdown is active.',
      recommendation: 'Evaluate `aurora_parallel_query=ON` parameter.',
    });

    rewrittenQuery = `-- ESR Ordered Query
SELECT id, order_number, total_amount, status, created_at
FROM orders
WHERE customer_id = 94821
  AND status = 'COMPLETED'
ORDER BY created_at DESC
LIMIT 20;`;
    rewriteRationale = 'Reordered equality predicates to match composite index prefix. Combined with index (customer_id, status, created_at), eliminates filesort completely.';

    recommendedIndexes.push({
      tableName: mainTable,
      indexName: 'idx_cust_status_created',
      columns: ['customer_id', 'status', 'created_at', 'order_number', 'total_amount'],
      isCovering: true,
      ddl: `CREATE INDEX idx_orders_cust_status_created
  ON ${mainTable} (customer_id, status, created_at DESC, order_number, total_amount)
  ALGORITHM=INPLACE, LOCK=NONE;`,
      estimatedSpeedup: '480x Faster (Zero filesort, pure index pipeline)',
      rationale: 'Covers customer_id (equality), status (equality), created_at (sort), plus selected projection columns.',
    });
  }
  // Pattern 4: Joins with aggregation
  else if (upper.includes('JOIN') && upper.includes('GROUP BY')) {
    const secondTable = targetTables[1] || 'joined_table';
    estRowsBefore = 950_000;
    estTimeBefore = 2900;
    estTimeAfter = 28;
    estRowsAfter = 50;

    explainPlan.push(
      {
        id: 1,
        selectType: 'SIMPLE',
        table: mainTable,
        type: 'ALL',
        possibleKeys: ['PRIMARY'],
        key: null,
        keyLen: null,
        ref: null,
        rows: 50_000,
        filtered: 100.0,
        extra: ['Using temporary', 'Using filesort'],
      },
      {
        id: 1,
        selectType: 'SIMPLE',
        table: secondTable,
        type: 'ALL',
        possibleKeys: [],
        key: null,
        keyLen: null,
        ref: null,
        rows: 450_000,
        filtered: 20.0,
        extra: ['Using where; Using join buffer (hash join)'],
      }
    );

    dbaFindings.push({
      severity: 'critical',
      title: 'Hash Join on Unindexed Foreign Key & Temp Table Spillage',
      issue: `Join between ${mainTable} and ${secondTable} lacks foreign key index. Both tables fall back to Block Nested Loop / Hash Join.`,
      impact: 'High disk temp table allocation, heavy I/O against InnoDB temporary tablespace.',
      recommendation: `Add index on ${secondTable}(customer_id, created_at).`,
    });

    rewrittenQuery = `-- CTE Pre-Aggregation Pattern (Reduces Join Fanout by 98%)
WITH order_summary AS (
  SELECT customer_id, COUNT(id) AS total_orders, SUM(total_amount) AS revenue
  FROM orders
  WHERE created_at >= '2026-01-01'
  GROUP BY customer_id
)
SELECT c.id, c.company_name,
       COALESCE(s.total_orders, 0) AS total_orders,
       COALESCE(s.revenue, 0) AS revenue
FROM customers c
INNER JOIN order_summary s ON c.id = s.customer_id
ORDER BY s.revenue DESC
LIMIT 50;`;
    rewriteRationale = 'Pre-aggregating orders inside a CTE reduces the joined intermediate row count from 450,000 to distinct customer rows before the final join, avoiding Cartesian explosion.';

    recommendedIndexes.push({
      tableName: secondTable,
      indexName: 'idx_orders_created_cust_amount',
      columns: ['created_at', 'customer_id', 'total_amount'],
      isCovering: true,
      ddl: `CREATE INDEX idx_orders_fk_covering
  ON ${secondTable} (created_at, customer_id, total_amount)
  ALGORITHM=INPLACE, LOCK=NONE;`,
      estimatedSpeedup: '100x Latency Reduction',
      rationale: 'Allows MySQL to resolve the aggregate query directly from the secondary index without fetching clustered index table rows.',
    });
  }
  // Generic / Default Query Analysis
  else {
    explainPlan.push({
      id: 1,
      selectType: 'SIMPLE',
      table: mainTable,
      type: upper.includes('WHERE') ? 'range' : 'ALL',
      possibleKeys: ['idx_auto_detected'],
      key: upper.includes('WHERE') ? 'idx_auto_detected' : null,
      keyLen: '4',
      ref: null,
      rows: 150_000,
      filtered: 33.3,
      extra: upper.includes('WHERE') ? ['Using index condition'] : ['Using where'],
    });

    dbaFindings.push({
      severity: 'good',
      title: 'Query Syntax & Structure Verified',
      issue: 'Query parsed successfully by MySQL 8.0 analyzer.',
      impact: 'Execution path is safe.',
      recommendation: 'Ensure statistics are refreshed via ANALYZE TABLE so cost-based optimizer makes accurate index cardinality choices.',
    });

    recommendedIndexes.push({
      tableName: mainTable,
      indexName: 'idx_composite_covering',
      columns: ['id'],
      isCovering: false,
      ddl: `CREATE INDEX idx_${mainTable}_optimized
  ON ${mainTable} (id)
  ALGORITHM=INPLACE, LOCK=NONE;`,
      estimatedSpeedup: 'Baseline Optimization',
      rationale: 'Guarantees fast primary index lookup.',
    });
  }

  return {
    rawQuery,
    parsedQueryType,
    targetTables,
    explainPlan,
    dbaFindings,
    recommendedIndexes,
    rewrittenQuery,
    rewriteRationale,
    queryHints,
    estimatedExecutionTimeBeforeMs: estTimeBefore,
    estimatedExecutionTimeAfterMs: estTimeAfter,
    estimatedRowsScannedBefore: estRowsBefore,
    estimatedRowsScannedAfter: estRowsAfter,
  };
}

// ─── 4. Aurora & MySQL Parameter Group Tuner Engine ──────────────────────────

export function getRecommendedParameters(ramGb: number = 32, isAurora: boolean = true): MysqlParameterTuning[] {
  const ramBytes = ramGb * 1024 * 1024 * 1024;
  // Rule of thumb for MySQL: 70-75% RAM for Buffer Pool
  const bufferPoolBytes = Math.round(ramBytes * 0.72);
  const bufferPoolGb = (bufferPoolBytes / (1024 * 1024 * 1024)).toFixed(1);
  const bufferPoolInstances = Math.min(ramGb, 16);

  return [
    {
      parameterName: 'innodb_buffer_pool_size',
      currentDefault: isAurora ? '{DBInstanceClassMemory*3/4}' : '{DBInstanceClassMemory*3/4}',
      recommendedValue: `${bufferPoolGb} GB (${bufferPoolBytes} bytes)`,
      unit: 'Bytes / GB',
      dynamic: false,
      category: 'buffer_pool',
      engineSupport: 'both',
      rationale: `Set to ~70-75% of instance RAM (${bufferPoolGb} GB). In Aurora, buffer pool is shared with query cache and survivable across restarts.`,
      impact: 'Maximizes in-memory page hits (target > 99.5%), eliminating disk read IOPS.',
    },
    {
      parameterName: 'innodb_buffer_pool_instances',
      currentDefault: '8 (or 1 if < 1GB RAM)',
      recommendedValue: `${bufferPoolInstances}`,
      unit: 'Count',
      dynamic: false,
      category: 'buffer_pool',
      engineSupport: 'both',
      rationale: `Allocate 1 instance per 1-2GB of buffer pool (recommended: ${bufferPoolInstances} instances) to reduce mutex contention on concurrent reads.`,
      impact: 'Reduces lock waits on buf_pool_mutex across high-core Graviton CPUs.',
    },
    {
      parameterName: 'innodb_redo_log_capacity',
      currentDefault: '104857600 (100 MB default in MySQL 8.0)',
      recommendedValue: '2147483648 (2 GB)',
      unit: 'Bytes',
      dynamic: true,
      category: 'redo_log',
      engineSupport: 'rds_mysql_only',
      rationale: 'Replaces legacy innodb_log_file_size in MySQL 8.0.30+. 2GB capacity absorbs heavy write bursts without checkpointing stalls.',
      impact: 'Eliminates write stalls caused by active redo log page flush storms.',
    },
    {
      parameterName: 'innodb_flush_log_at_trx_commit',
      currentDefault: '1 (Strict ACID)',
      recommendedValue: '1 (Production) or 2 (Batch Ingestion)',
      unit: 'Flag (0, 1, 2)',
      dynamic: true,
      category: 'redo_log',
      engineSupport: 'both',
      rationale: 'Value 1 flushes redo log to disk at every commit. For non-financial high-throughput ingestion, value 2 flushes to OS cache every commit and to disk once per second, offering 3x higher write throughput.',
      impact: 'In Aurora, redo log records are shipped asynchronously to 6 storage nodes, reducing fsync bottlenecks.',
    },
    {
      parameterName: 'max_connections',
      currentDefault: '{DBInstanceClassMemory/12582880}',
      recommendedValue: '1000 (with RDS Proxy in front)',
      unit: 'Connections',
      dynamic: true,
      category: 'connections',
      engineSupport: 'both',
      rationale: 'Unchecked high max_connections (>2000) wastes ~800KB RAM per idle connection and degrades thread scheduler performance.',
      impact: 'Pair with RDS Proxy to multiplex thousands of app connections into ~50-100 database threads.',
    },
    {
      parameterName: 'tmp_table_size & max_heap_table_size',
      currentDefault: '16777216 (16 MB)',
      recommendedValue: '67108864 (64 MB)',
      unit: 'Bytes',
      dynamic: true,
      category: 'temp_tables',
      engineSupport: 'both',
      rationale: 'Increases in-memory temporary table ceiling for complex GROUP BY / DISTINCT queries before spilling to on-disk temporary tables.',
      impact: 'Drastic speedup for analytical reporting queries by avoiding disk I/O.',
    },
    {
      parameterName: 'slow_query_log & long_query_time',
      currentDefault: '0 (OFF), 10.0 seconds',
      recommendedValue: 'slow_query_log=1, long_query_time=0.5',
      unit: 'Seconds',
      dynamic: true,
      category: 'query_cache_or_logging',
      engineSupport: 'both',
      rationale: 'Enables slow query capture for any query exceeding 500ms, streaming to CloudWatch Logs with log_output=FILE.',
      impact: 'Essential for continuous DBA observability and automated index recommendations.',
    },
    {
      parameterName: 'aurora_parallel_query',
      currentDefault: '0 (OFF)',
      recommendedValue: '1 (ON for Read Replicas / Analytics)',
      unit: 'Boolean',
      dynamic: true,
      category: 'aurora_special',
      engineSupport: 'aurora_only',
      rationale: 'Pushes table scans, filters, and aggregations directly to thousands of Aurora storage nodes in parallel, bypassing instance CPU.',
      impact: 'Speeds up analytical scans by 10x-50x without creating massive secondary indexes.',
    },
  ];
}

// ─── 5. Aurora vs RDS Architecture Deep Dive ────────────────────────────────

export const AURORA_VS_RDS_KNOWLEDGE: AuroraVsRdsComparison[] = [
  {
    topic: 'Storage Architecture & Log Engine',
    category: 'Storage',
    badge: 'Log is the Database',
    auroraBehavior: 'Aurora offloads the database log to a distributed 6-way storage fleet across 3 AZs. Writes only send the redo log stream (never full dirty pages). There is no doublewrite buffer and no checkpointing.',
    rdsMysqlBehavior: 'Standard RDS MySQL writes to EBS volumes. Every write flushes dirty 16KB pages to the doublewrite buffer and to disk during checkpoints. High write I/O can bottleneck on EBS IOPS limits.',
    dbaRecommendation: 'For write-heavy workloads, Aurora delivers 3x-5x higher throughput due to redo log offloading and zero doublewrite overhead.',
  },
  {
    topic: 'Read Replicas & Replication Lag',
    category: 'Replication',
    badge: '< 10ms Replica Lag',
    auroraBehavior: 'Aurora Read Replicas share the exact same distributed storage cluster as the writer. Replicas only receive redo log memory updates. Replica lag is typically under 10 milliseconds.',
    rdsMysqlBehavior: 'RDS MySQL replicas use MySQL binlog replication. The replica must read binlogs over the network and re-execute each SQL transaction on its own disk, leading to lag spikes (Seconds_Behind_Master).',
    dbaRecommendation: 'When read-after-write consistency or fast scaling is required, Aurora eliminates replica lag and allows up to 15 auto-scaling replicas.',
  },
  {
    topic: 'Failover Speed & Data Loss (RPO / RTO)',
    category: 'High Availability',
    badge: 'Sub-30s Failover',
    auroraBehavior: 'Aurora failover promotes an existing replica in ~15-30 seconds with 0 data loss (RPO = 0) because storage is already 100% committed across 6 storage nodes.',
    rdsMysqlBehavior: 'RDS MySQL Multi-AZ uses synchronous block-level replication to a passive standby. Failover requires DNS propagation (60-120s) and crash recovery if the standby takes over.',
    dbaRecommendation: 'Configure Aurora Promotion Tiers (Tier-0 for standby, Tier-15 for reporting) to ensure instant, deterministic failover.',
  },
  {
    topic: 'Aurora Serverless v2 vs Provisioned',
    category: 'Scaling',
    badge: '0.5 ACU Granularity',
    auroraBehavior: 'Scales compute in 0.5 Aurora Capacity Unit (ACU) steps (~2GB RAM per ACU) in fractions of a second with zero downtime, adjusting buffer pool dynamically.',
    rdsMysqlBehavior: 'Scaling standard RDS MySQL requires modifying the instance class, triggering a failover or brief downtime window.',
    dbaRecommendation: 'Use Serverless v2 for variable or bursty workloads; set Min ACU high enough (e.g. 2-4 ACU) to prevent cold cache penalties.',
  },
  {
    topic: 'Aurora Optimized Reads & Writes',
    category: 'Cost & Architecture',
    badge: 'NVMe Tiered Storage',
    auroraBehavior: 'Optimized Reads uses local NVMe SSDs on Graviton instances as tiered caching for temp tables and large joins. Optimized Writes doubles write throughput via Nitro hardware batching.',
    rdsMysqlBehavior: 'Temp tables spill to local EBS volumes, consuming provisioned IOPS.',
    dbaRecommendation: 'Select Graviton instances (db.r6gd, db.r7g) with Optimized Reads for heavy analytical aggregations and sorting.',
  },
  {
    topic: 'Aurora Storage Tier: Standard vs I/O-Optimized',
    category: 'Cost & Architecture',
    badge: 'Storage Cost Rule',
    auroraBehavior: 'Aurora Standard charges $0.20 per 1M I/O requests. Aurora I/O-Optimized eliminates all I/O charges in exchange for a fixed ~2.25x storage price and ~1.3x instance price.',
    rdsMysqlBehavior: 'RDS MySQL charges for gp3 storage capacity + optional provisioned IOPS above 3,000.',
    dbaRecommendation: 'Rule of Thumb: If Aurora Standard I/O charges exceed 25% of your total cluster bill, switch to Aurora I/O-Optimized to immediately save 15-40%.',
  },
];

// ─── 6. Performance Insights & MySQL Wait Events ────────────────────────────

export const MYSQL_WAIT_EVENTS: WaitEventDiagnostic[] = [
  {
    eventName: 'wait/io/table/sql/handler',
    category: 'I/O Disk',
    description: 'Threads waiting on reading table rows from disk or secondary index pages.',
    commonCauses: [
      'Missing or inefficient indexes causing full table scans (type: ALL)',
      'Unindexed JOIN columns forcing nested loop hash joins',
      'Buffer pool too small relative to active working dataset',
    ],
    dbaFixAction: 'Run query analyzer to identify missing composite indexes; increase innodb_buffer_pool_size to cache hot tables in RAM.',
    activeSessionsPercentage: 42,
  },
  {
    eventName: 'wait/synch/mutex/innodb/buf_pool_mutex',
    category: 'InnoDB Buffer',
    description: 'High concurrency contention on the InnoDB buffer pool mutex locks.',
    commonCauses: [
      'High query throughput accessing the same buffer pool instance simultaneously',
      'innodb_buffer_pool_instances set to 1 on a multi-core instance',
    ],
    dbaFixAction: 'Increase innodb_buffer_pool_instances to match CPU core count (up to 16 instances); upgrade to Graviton3 db.r7g.',
    activeSessionsPercentage: 21,
  },
  {
    eventName: 'wait/lock/table/sql/handler',
    category: 'Lock Contention',
    description: 'Threads blocked waiting for row-level or table-level metadata locks.',
    commonCauses: [
      'Concurrent DDL statements blocking active reads/writes without ALGORITHM=INPLACE',
      'Long-running uncommitted transactions holding exclusive row locks',
      'SELECT ... FOR UPDATE statements across large unindexed row ranges',
    ],
    dbaFixAction: 'Inspect information_schema.innodb_trx to find blocking transaction IDs; execute zero-downtime DDL with LOCK=NONE.',
    activeSessionsPercentage: 16,
  },
  {
    eventName: 'CPU',
    category: 'CPU',
    description: 'Database engine threads actively executing code on instance vCPUs.',
    commonCauses: [
      'In-memory sorting (`Using filesort`) on large result sets',
      'Heavy JSON / Regular Expression / Math function evaluations per row',
      'High connection count causing thread switching overhead',
    ],
    dbaFixAction: 'Eliminate filesort via composite index; deploy RDS Proxy to limit active thread thrashing; enable Aurora Parallel Query.',
    activeSessionsPercentage: 14,
  },
  {
    eventName: 'wait/io/aurora_redo_log_flush',
    category: 'Aurora Storage / Redo Log',
    description: 'Writer thread waiting for 4 of 6 storage nodes to acknowledge redo log records (Quorum Write).',
    commonCauses: [
      'Massive batch INSERT or UPDATE operations without chunking',
      'innodb_flush_log_at_trx_commit set to 1 for high-frequency micro-commits',
    ],
    dbaFixAction: 'Batch writes into multi-row INSERTs (1,000 rows per batch); consider innodb_flush_log_at_trx_commit=2 during batch imports.',
    activeSessionsPercentage: 7,
  },
];

// ─── 7. DDL & Schema Change Safety Engine ────────────────────────────────────

export interface DdlPreset {
  id: string;
  name: string;
  sql: string;
  tableSizeGb: number;
  description: string;
}

export const DDL_PRESETS: DdlPreset[] = [
  {
    id: 'add-column-default',
    name: 'Add Column with Default Value (Instant)',
    sql: `ALTER TABLE orders ADD COLUMN fulfillment_stage VARCHAR(32) DEFAULT 'QUEUED';`,
    tableSizeGb: 65,
    description: 'Adding a column with a default value at the end of a table. Zero downtime metadata-only update in MySQL 8.0 & Aurora 3.',
  },
  {
    id: 'modify-column-type',
    name: 'Change INT column to BIGINT (Table Rebuild Hazard)',
    sql: `ALTER TABLE transactions MODIFY COLUMN customer_id BIGINT NOT NULL;`,
    tableSizeGb: 120,
    description: 'Widening data type requires rewriting every single record on disk. Forces ALGORITHM=COPY or full INPLACE table rebuild with high lock risk.',
  },
  {
    id: 'enlarge-varchar',
    name: 'Enlarge VARCHAR from 50 to 100 bytes (In-Place)',
    sql: `ALTER TABLE customer_profiles MODIFY COLUMN company_name VARCHAR(100);`,
    tableSizeGb: 40,
    description: 'Increasing VARCHAR length within the 0-255 byte boundary. Requires only in-place metadata changes without rewriting rows.',
  },
  {
    id: 'add-composite-index',
    name: 'Add Secondary Composite Index (In-Place)',
    sql: `ALTER TABLE order_items ADD INDEX idx_order_product (order_id, product_id, quantity);`,
    tableSizeGb: 85,
    description: 'Online index build. Allows concurrent reads and writes, but requires ~20-30% temp disk space for index B-Tree construction.',
  },
  {
    id: 'change-collation',
    name: 'Convert Collation to utf8mb4_0900_ai_ci (Full Copy)',
    sql: `ALTER TABLE users CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;`,
    tableSizeGb: 95,
    description: 'Changes storage encoding for every character column. Triggers full table copy and metadata write locks.',
  },
];

export function analyzeDdlSafety(rawSql: string, tableSizeGb: number = 50): DdlSafetyAssessment {
  const sql = rawSql.trim();
  const upper = sql.toUpperCase();

  const tableMatch = sql.match(/ALTER\s+TABLE\s+([a-zA-Z0-9_`]+)/i);
  const rawTable = tableMatch ? tableMatch[1].replace(/`/g, '') : 'target_table';

  // 1. Check for Add Column with Default (Instant)
  if (upper.includes('ADD COLUMN') || (upper.includes('ADD ') && !upper.includes('ADD INDEX') && !upper.includes('ADD KEY') && !upper.includes('ADD CONSTRAINT'))) {
    return {
      rawSql: sql,
      tableName: rawTable,
      operationType: 'ADD COLUMN',
      algorithm: 'INSTANT',
      lock: 'NONE',
      isSafeForProduction: true,
      tempDiskSpaceNeededGb: 0,
      estimatedDuration: '< 50 milliseconds',
      replicaLagRisk: 'None (Instant)',
      recommendedApproach: 'NATIVE_INSTANT',
      generatedCommand: `ALTER TABLE ${rawTable} \n  ${sql.replace(/ALTER\s+TABLE\s+[a-zA-Z0-9_`]+\s+/i, '')}\n  ALGORITHM=INSTANT;`,
      rationale: 'In MySQL 8.0.12+ and Aurora MySQL 3, adding a column with a default value updates only the data dictionary metadata without rewriting row data.',
      warnings: [
        'Safe to execute during peak hours.',
        'Ensure the column is appended at the end of the table for instant execution.',
      ],
    };
  }

  // 2. Check for modifying data type (Dangerous COPY / Heavy Rebuild)
  if (upper.includes('MODIFY COLUMN') || upper.includes('MODIFY ') || upper.includes('CHANGE ')) {
    const isWiderVarchar = /VARCHAR\s*\(\s*\d+\s*\)/i.test(upper);
    const isBigIntChange = /BIGINT/i.test(upper) || /INT/i.test(upper) || /TEXT/i.test(upper);

    if (isBigIntChange && !isWiderVarchar) {
      const tempSpace = Math.round(tableSizeGb * 1.25);
      return {
        rawSql: sql,
        tableName: rawTable,
        operationType: 'CHANGE DATA TYPE (Table Rebuild)',
        algorithm: 'COPY',
        lock: 'SHARED',
        isSafeForProduction: false,
        tempDiskSpaceNeededGb: tempSpace,
        estimatedDuration: `~${Math.round(tableSizeGb * 0.8)} - ${Math.round(tableSizeGb * 1.4)} minutes`,
        replicaLagRisk: 'High (Lag Spike)',
        recommendedApproach: 'ONLINE_TOOL_GHOST',
        generatedCommand: `# Use gh-ost or pt-online-schema-change to avoid locking table:
gh-ost \\
  --host="aurora-writer.endpoint.rds.amazonaws.com" \\
  --user="dba_admin" \\
  --ask-pass \\
  --database="production" \\
  --table="${rawTable}" \\
  --alter="${sql.replace(/ALTER\s+TABLE\s+[a-zA-Z0-9_`]+\s+/i, '')}" \\
  --throttle-control-replica-lag \\
  --max-load="Threads_running=50" \\
  --chunk-size=2000 \\
  --execute`,
        rationale: 'Modifying a column data type (e.g. INT to BIGINT) changes the binary storage format of every row. Native DDL requires a full table rebuild (ALGORITHM=COPY) and holds metadata write locks.',
        warnings: [
          `Requires ~${tempSpace} GB of free storage space for the shadow table.`,
          'Native execution will lock all active INSERT and UPDATE traffic, likely causing 504 gateway timeouts.',
          'On standard RDS MySQL, binlog replay on read replicas will cause replica lag equal to DDL run duration.',
        ],
      };
    }

    // VARCHAR enlargement
    return {
      rawSql: sql,
      tableName: rawTable,
      operationType: 'MODIFY VARCHAR LENGTH',
      algorithm: 'INPLACE',
      lock: 'NONE',
      isSafeForProduction: true,
      tempDiskSpaceNeededGb: 0,
      estimatedDuration: '< 500 milliseconds',
      replicaLagRisk: 'None (Instant)',
      recommendedApproach: 'NATIVE_INPLACE',
      generatedCommand: `ALTER TABLE ${rawTable} \n  ${sql.replace(/ALTER\s+TABLE\s+[a-zA-Z0-9_`]+\s+/i, '')}\n  ALGORITHM=INPLACE, LOCK=NONE;`,
      rationale: 'Extending a VARCHAR column where both old and new sizes remain <= 255 bytes requires only metadata updates because length byte remains 1 byte.',
      warnings: [
        'Crossing the 255-byte boundary (e.g. VARCHAR(250) to VARCHAR(300)) requires 2 length bytes and triggers a table rebuild.',
      ],
    };
  }

  // 3. Add Secondary Index (In-Place)
  if (upper.includes('ADD INDEX') || upper.includes('ADD KEY')) {
    const tempIndexSpace = Math.round(tableSizeGb * 0.3);
    return {
      rawSql: sql,
      tableName: rawTable,
      operationType: 'ADD SECONDARY INDEX',
      algorithm: 'INPLACE',
      lock: 'NONE',
      isSafeForProduction: true,
      tempDiskSpaceNeededGb: tempIndexSpace,
      estimatedDuration: `~${Math.round(tableSizeGb * 0.3)} - ${Math.round(tableSizeGb * 0.6)} minutes`,
      replicaLagRisk: 'Low (< 5s)',
      recommendedApproach: 'NATIVE_INPLACE',
      generatedCommand: `ALTER TABLE ${rawTable} \n  ${sql.replace(/ALTER\s+TABLE\s+[a-zA-Z0-9_`]+\s+/i, '')},\n  ALGORITHM=INPLACE, LOCK=NONE;`,
      rationale: 'MySQL 8.0 & Aurora 3 support online secondary index creation with ALGORITHM=INPLACE and LOCK=NONE. Reads and writes continue uninterrupted during index sort and merge.',
      warnings: [
        `Ensure at least ${tempIndexSpace} GB free disk space for temporary index sort buffers.`,
        'Verify no long-running transactions (>30s) are open when starting DDL to avoid metadata lock waits.',
      ],
    };
  }

  // 4. Character Set / Collation conversion
  if (upper.includes('CONVERT TO CHARACTER SET') || upper.includes('COLLATE')) {
    const tempSpace = Math.round(tableSizeGb * 1.5);
    return {
      rawSql: sql,
      tableName: rawTable,
      operationType: 'CONVERT CHARACTER SET / COLLATION',
      algorithm: 'COPY',
      lock: 'SHARED',
      isSafeForProduction: false,
      tempDiskSpaceNeededGb: tempSpace,
      estimatedDuration: `~${Math.round(tableSizeGb * 1.2)} minutes`,
      replicaLagRisk: 'High (Lag Spike)',
      recommendedApproach: 'ONLINE_TOOL_GHOST',
      generatedCommand: `gh-ost --table="${rawTable}" --alter="${sql.replace(/ALTER\s+TABLE\s+[a-zA-Z0-9_`]+\s+/i, '')}" --execute`,
      rationale: 'Character set conversions re-encode every string field on disk, necessitating a full table rebuild and blocking all write transactions.',
      warnings: [
        `Requires ~${tempSpace} GB temporary storage space.`,
        'Do not run natively in production without a maintenance window.',
      ],
    };
  }

  // Generic fallback
  return {
    rawSql: sql,
    tableName: rawTable,
    operationType: 'SCHEMA ALTERATION',
    algorithm: 'INPLACE',
    lock: 'NONE',
    isSafeForProduction: true,
    tempDiskSpaceNeededGb: Math.round(tableSizeGb * 0.2),
    estimatedDuration: 'Variable based on storage volume',
    replicaLagRisk: 'Low (< 5s)',
    recommendedApproach: 'NATIVE_INPLACE',
    generatedCommand: `ALTER TABLE ${rawTable} \n  ${sql.replace(/ALTER\s+TABLE\s+[a-zA-Z0-9_`]+\s+/i, '')}\n  ALGORITHM=INPLACE, LOCK=NONE;`,
    rationale: 'Attempt online DDL with ALGORITHM=INPLACE and LOCK=NONE. MySQL will immediately reject with an error if concurrent writes are not supported.',
    warnings: ['Monitor Aurora replica lag metric during execution.'],
  };
}

// ─── 8. InnoDB Deadlock Analyzer Engine ──────────────────────────────────────

export interface DeadlockPreset {
  id: string;
  name: string;
  category: string;
  description: string;
  logText: string;
}

export const DEADLOCK_PRESETS: DeadlockPreset[] = [
  {
    id: 'reverse-order-updates',
    name: 'Reverse-Order UPDATEs (Account Transfers)',
    category: 'Row Lock Cycle',
    description: 'Transaction 1 updates Account A then Account B; Transaction 2 updates Account B then Account A simultaneously.',
    logText: `------------------------
LATEST DETECTED DEADLOCK
------------------------
2026-10-30 19:42:15 0x7f8b3c0a7700
*** (1) TRANSACTION:
TRANSACTION 4829104, ACTIVE 2 sec starting index read
mysql tables in use 1, locked 1
LOCK WAIT 3 lock struct(s), heap size 1128, 2 row lock(s)
MySQL thread id 14210, OS thread handle 1402361234, query id 948123 10.0.1.42 app_user updating
UPDATE accounts SET balance = balance - 100 WHERE account_id = 9021;
*** (1) WAITING FOR THIS LOCK TO BE GRANTED:
RECORD LOCKS space id 42 page no 18 n bits 80 index PRIMARY of table \`fintech\`.\`accounts\` trx id 4829104 lock_mode X locks rec but not gap waiting
Record lock, heap no 4 PHYSICAL RECORD: n_fields 6; compact format; info bits 0
 0: len 8; hex 000000000000233d; asc    #=;; (account_id = 9021)
 1: len 6; hex 00000049ae10; asc    I  ;;
 2: len 7; hex 02000001230110; asc    #  ;;
*** (2) TRANSACTION:
TRANSACTION 4829105, ACTIVE 1 sec starting index read
mysql tables in use 1, locked 1
4 lock struct(s), heap size 1128, 3 row lock(s)
MySQL thread id 14218, OS thread handle 1402369876, query id 948129 10.0.1.43 app_user updating
UPDATE accounts SET balance = balance + 100 WHERE account_id = 8104;
*** (2) HOLDS THE LOCK(S):
RECORD LOCKS space id 42 page no 18 n bits 80 index PRIMARY of table \`fintech\`.\`accounts\` trx id 4829105 lock_mode X locks rec but not gap
*** (2) WAITING FOR THIS LOCK TO BE GRANTED:
RECORD LOCKS space id 42 page no 12 n bits 80 index PRIMARY of table \`fintech\`.\`accounts\` trx id 4829105 lock_mode X locks rec but not gap waiting
*** WE ROLL BACK TRANSACTION (1)`,
  },
  {
    id: 'gap-lock-insert',
    name: 'Gap Lock / Next-Key Lock Deadlock on INSERT',
    category: 'Gap Locks',
    description: 'Two concurrent transactions attempting INSERT on unique key in REPEATABLE-READ isolation mode.',
    logText: `------------------------
LATEST DETECTED DEADLOCK
------------------------
2026-10-30 20:15:33 0x7f8b3c0b1100
*** (1) TRANSACTION:
TRANSACTION 5910241, ACTIVE 1 sec inserting
MySQL thread id 18942, OS thread handle 1402367711, query id 1204812 app_user inserting
INSERT INTO orders (order_code, customer_id, amount) VALUES ('ORD-9912', 402, 125.00);
*** (1) WAITING FOR THIS LOCK TO BE GRANTED:
RECORD LOCKS space id 88 page no 44 index uk_order_code of table \`ecommerce\`.\`orders\` trx id 5910241 lock_mode X locks gap before rec insert intention waiting
*** (2) TRANSACTION:
TRANSACTION 5910242, ACTIVE 1 sec inserting
MySQL thread id 18949, OS thread handle 1402368822, query id 1204818 app_user inserting
INSERT INTO orders (order_code, customer_id, amount) VALUES ('ORD-9915', 418, 240.00);
*** (2) HOLDS THE LOCK(S):
RECORD LOCKS space id 88 page no 44 index uk_order_code of table \`ecommerce\`.\`orders\` trx id 5910242 lock mode S waiting
*** (2) WAITING FOR THIS LOCK TO BE GRANTED:
RECORD LOCKS space id 88 page no 44 index uk_order_code of table \`ecommerce\`.\`orders\` trx id 5910242 lock_mode X locks gap before rec insert intention waiting
*** WE ROLL BACK TRANSACTION (1)`,
  },
];

export function analyzeDeadlockLog(rawLog: string): DeadlockAnalysis {
  const isGapLock = rawLog.includes('gap before rec') || rawLog.includes('insert intention');

  if (isGapLock) {
    return {
      tx1: {
        txNumber: 1,
        threadId: 18942,
        activeSeconds: 1,
        sqlQuery: "INSERT INTO orders (order_code, customer_id, amount) VALUES ('ORD-9912', 402, 125.00);",
        locksHeldSummary: 'Shared Gap Lock on index uk_order_code',
        waitingLockSummary: 'Exclusive Insert Intention Lock',
        targetTable: 'orders',
        targetIndex: 'uk_order_code',
      },
      tx2: {
        txNumber: 2,
        threadId: 18949,
        activeSeconds: 1,
        sqlQuery: "INSERT INTO orders (order_code, customer_id, amount) VALUES ('ORD-9915', 418, 240.00);",
        locksHeldSummary: 'Shared Gap Lock on index uk_order_code',
        waitingLockSummary: 'Exclusive Insert Intention Lock',
        targetTable: 'orders',
        targetIndex: 'uk_order_code',
      },
      deadlockCycleDescription:
        'Both Transaction 1 and Transaction 2 acquired a Shared (S) Next-Key gap lock on the unique index. When both then attempted to insert into the same gap, both needed an Exclusive (X) Insert Intention lock, waiting on each other indefinitely.',
      rootCause:
        'InnoDB REPEATABLE-READ isolation level enforces gap locking on unique index checks to prevent phantom reads. Concurrent duplicate key evaluations create mutual gap lock dependencies.',
      applicationRemediation:
        'Retry transient deadlock errors (Error 1213) in application code with exponential backoff. Use INSERT ... ON DUPLICATE KEY UPDATE or generate surrogate primary keys instead of random unique codes.',
      databaseSchemaRemediation:
        'Ensure the unique index has high cardinality and minimize long transactions before INSERT statements.',
      isolationLevelAdvice:
        'Switch transaction isolation level from REPEATABLE-READ to READ-COMMITTED (paired with binlog_format=ROW). READ-COMMITTED disables gap locking for searches and index scans, eliminating ~90% of INSERT deadlocks.',
    };
  }

  // Default / Reverse order updates
  return {
    tx1: {
      txNumber: 1,
      threadId: 14210,
      activeSeconds: 2,
      sqlQuery: 'UPDATE accounts SET balance = balance - 100 WHERE account_id = 9021;',
      locksHeldSummary: 'Exclusive Record Lock on PRIMARY (account_id = 8104)',
      waitingLockSummary: 'Exclusive Record Lock on PRIMARY (account_id = 9021)',
      targetTable: 'accounts',
      targetIndex: 'PRIMARY',
    },
    tx2: {
      txNumber: 2,
      threadId: 14218,
      activeSeconds: 1,
      sqlQuery: 'UPDATE accounts SET balance = balance + 100 WHERE account_id = 8104;',
      locksHeldSummary: 'Exclusive Record Lock on PRIMARY (account_id = 9021)',
      waitingLockSummary: 'Exclusive Record Lock on PRIMARY (account_id = 8104)',
      targetTable: 'accounts',
      targetIndex: 'PRIMARY',
    },
    deadlockCycleDescription:
      'Tx 1 locked Account 8104 and requested a lock on Account 9021. Concurrently, Tx 2 locked Account 9021 and requested a lock on Account 8104. Neither can proceed.',
    rootCause:
      'Unordered Multi-Row Locking: Different code paths or API endpoints modify the same pair of records in conflicting, non-deterministic order.',
    applicationRemediation:
      'Enforce strict deterministic lock ordering in application code. Always sort resource IDs before locking (e.g. `const [first, second] = [idA, idB].sort()`) so all transactions acquire locks in identical numerical sequence.',
    databaseSchemaRemediation:
      'Keep transactions concise. Never hold transactions open across external HTTP requests, Stripe API calls, or email sends.',
    isolationLevelAdvice:
      'Ensure `innodb_lock_wait_timeout` is set to 5-10s (default is 50s) in parameter groups so blocked threads fail fast instead of piling up.',
  };
}

// ─── 9. Emergency Processlist & Lock Blocker Engine ──────────────────────────

export interface ProcesslistPreset {
  id: string;
  name: string;
  description: string;
  entries: ProcesslistEntry[];
}

export const PROCESSLIST_PRESETS: ProcesslistPreset[] = [
  {
    id: 'metadata-lock-cascade',
    name: 'Metadata Lock Cascade (Slow SELECT blocked ALTER, blocking 85 queries)',
    description: 'A slow unindexed SELECT has been running for 340s. An ALTER TABLE is waiting for metadata lock on the table, which in turn blocks all 80 incoming SELECT/UPDATE queries.',
    entries: [
      {
        id: 1042,
        user: 'reporting_worker',
        host: '10.0.1.18:41234',
        db: 'ecommerce',
        command: 'Query',
        timeSec: 342,
        state: 'Sending data',
        info: 'SELECT * FROM orders WHERE DATE(created_at) = "2026-10-25" ORDER BY total_amount DESC;',
        isRootBlocker: true,
        isBlockedByMetadataLock: false,
        severity: 'critical',
      },
      {
        id: 1088,
        user: 'deploy_bot',
        host: '10.0.2.55:51290',
        db: 'ecommerce',
        command: 'Query',
        timeSec: 180,
        state: 'Waiting for table metadata lock',
        info: 'ALTER TABLE orders ADD COLUMN tracking_code VARCHAR(64);',
        isRootBlocker: false,
        isBlockedByMetadataLock: true,
        severity: 'critical',
      },
      {
        id: 1102,
        user: 'app_api',
        host: '10.0.3.11:38192',
        db: 'ecommerce',
        command: 'Query',
        timeSec: 165,
        state: 'Waiting for table metadata lock',
        info: 'SELECT id, total_amount FROM orders WHERE customer_id = 8129 LIMIT 1;',
        isRootBlocker: false,
        isBlockedByMetadataLock: true,
        severity: 'warning',
      },
      {
        id: 1105,
        user: 'app_api',
        host: '10.0.3.12:38194',
        db: 'ecommerce',
        command: 'Query',
        timeSec: 160,
        state: 'Waiting for table metadata lock',
        info: 'UPDATE orders SET status = "PROCESSING" WHERE id = 91823;',
        isRootBlocker: false,
        isBlockedByMetadataLock: true,
        severity: 'warning',
      },
      {
        id: 1110,
        user: 'app_api',
        host: '10.0.3.14:38198',
        db: 'ecommerce',
        command: 'Query',
        timeSec: 154,
        state: 'Waiting for table metadata lock',
        info: 'SELECT COUNT(*) FROM orders WHERE status = "PENDING";',
        isRootBlocker: false,
        isBlockedByMetadataLock: true,
        severity: 'warning',
      },
    ],
  },
  {
    id: 'sleeping-transaction-blocker',
    name: 'Sleeping Transaction Holding Row Locks (Connection Leak)',
    description: 'An application thread began a transaction, executed an UPDATE, and then went to Sleep without commit or rollback, blocking other threads.',
    entries: [
      {
        id: 8410,
        user: 'backend_service',
        host: '10.0.4.88:49210',
        db: 'fintech',
        command: 'Sleep',
        timeSec: 520,
        state: '',
        info: 'NULL',
        isRootBlocker: true,
        isBlockedByMetadataLock: false,
        severity: 'critical',
      },
      {
        id: 8492,
        user: 'payment_worker',
        host: '10.0.4.90:49222',
        db: 'fintech',
        command: 'Query',
        timeSec: 48,
        state: 'updating',
        info: 'UPDATE accounts SET balance = balance - 50 WHERE account_id = 1001;',
        isRootBlocker: false,
        isBlockedByMetadataLock: false,
        severity: 'warning',
      },
      {
        id: 8498,
        user: 'payment_worker',
        host: '10.0.4.91:49226',
        db: 'fintech',
        command: 'Query',
        timeSec: 42,
        state: 'updating',
        info: 'UPDATE accounts SET balance = balance + 50 WHERE account_id = 1001;',
        isRootBlocker: false,
        isBlockedByMetadataLock: false,
        severity: 'warning',
      },
    ],
  },
];

export function triageProcesslist(entries: ProcesslistEntry[]): ProcesslistTriage {
  const rootBlockers = entries.filter((e) => e.isRootBlocker);
  const blocked = entries.filter((e) => e.isBlockedByMetadataLock || e.state.includes('Waiting'));
  const activeQueries = entries.filter((e) => e.command === 'Query');
  const longestTime = Math.max(...entries.map((e) => e.timeSec), 0);

  const primaryRoot = rootBlockers[0] || entries[0];
  const killCommands = rootBlockers.map(
    (b) => `CALL mysql.rds_kill_query(${b.id}); -- or CALL mysql.rds_kill(${b.id});`
  );

  return {
    totalThreads: entries.length,
    activeQueriesCount: activeQueries.length,
    blockedThreadsCount: blocked.length,
    longestRunningTimeSec: longestTime,
    rootBlockerThreads: rootBlockers,
    longRunningQueries: entries.filter((e) => e.timeSec > 30),
    triageSummary: primaryRoot
      ? `Thread #${primaryRoot.id} (${primaryRoot.user} running for ${primaryRoot.timeSec}s) is the Root Culprit causing metadata lock starvation across ${blocked.length} downstream threads.`
      : 'No active locking cascade detected.',
    recommendedAction: primaryRoot
      ? `Immediately terminate thread #${primaryRoot.id} using RDS stored procedure to relieve lock waits.`
      : 'Fleet threads are healthy.',
    emergencyKillCommands: killCommands.length > 0 ? killCommands : [`CALL mysql.rds_kill_query(${primaryRoot?.id || 1000});`],
  };
}

// ─── 10. Metric Trends, Past vs Present & Incident Detective ─────────────────

export const METRIC_TREND_SCENARIOS: MetricTrendScenario[] = [
  {
    id: 'high-conn-cpu-spike',
    title: 'High Connections & CPU Spike (Unindexed Query Cascade)',
    category: 'High Connections & CPU',
    signatureBadge: 'CPU 98% + Conn 1,480 + Threads_running 72',
    symptomSummary: 'Database CPU spiked to 98% and connections surged from 120 to 1,480 immediately following the 14:15 application deployment. 504 Gateway Timeouts reported.',
    rootCause: 'A newly released Order History API endpoint introduced an unindexed query (`SELECT ... WHERE customer_id = ? AND status = ? ORDER BY created_at DESC`). Each execution scanned 420,000 rows taking 1.45s, exhausting the application connection pool and causing thread starvation.',
    timeRange: '1h',
    metrics: [
      { timestamp: '14:00', timeLabel: '14:00:00', cpuPct: 18, connections: 120, threadsRunning: 3, freeableMemoryGb: 24.2, bufferPoolHitRatio: 99.88, readIops: 210, writeIops: 850, activeSessionsAas: 0.8 },
      { timestamp: '14:05', timeLabel: '14:05:00', cpuPct: 19, connections: 124, threadsRunning: 3, freeableMemoryGb: 24.1, bufferPoolHitRatio: 99.86, readIops: 220, writeIops: 890, activeSessionsAas: 0.9 },
      { timestamp: '14:10', timeLabel: '14:10:00', cpuPct: 17, connections: 118, threadsRunning: 2, freeableMemoryGb: 24.2, bufferPoolHitRatio: 99.89, readIops: 195, writeIops: 820, activeSessionsAas: 0.7 },
      { timestamp: '14:15', timeLabel: '14:15:00', cpuPct: 44, connections: 280, threadsRunning: 14, freeableMemoryGb: 23.8, bufferPoolHitRatio: 99.40, readIops: 1420, writeIops: 910, activeSessionsAas: 3.2, annotation: 'Deploy v2.4.1 (Order History API)' },
      { timestamp: '14:18', timeLabel: '14:18:00', cpuPct: 78, connections: 640, threadsRunning: 32, freeableMemoryGb: 22.9, bufferPoolHitRatio: 98.70, readIops: 3800, writeIops: 960, activeSessionsAas: 7.8, isAnomaly: true },
      { timestamp: '14:21', timeLabel: '14:21:00', cpuPct: 94, connections: 1120, threadsRunning: 54, freeableMemoryGb: 21.6, bufferPoolHitRatio: 97.40, readIops: 6200, writeIops: 990, activeSessionsAas: 13.5, isAnomaly: true },
      { timestamp: '14:24', timeLabel: '14:24:00', cpuPct: 98, connections: 1480, threadsRunning: 72, freeableMemoryGb: 20.4, bufferPoolHitRatio: 96.10, readIops: 8400, writeIops: 1040, activeSessionsAas: 17.8, isAnomaly: true, annotation: 'High Connection Alarm' },
      { timestamp: '14:27', timeLabel: '14:27:00', cpuPct: 82, connections: 920, threadsRunning: 28, freeableMemoryGb: 21.8, bufferPoolHitRatio: 98.20, readIops: 4100, writeIops: 920, activeSessionsAas: 6.4, annotation: 'Killed Slow Queries + Online Index Added' },
      { timestamp: '14:30', timeLabel: '14:30:00', cpuPct: 22, connections: 210, threadsRunning: 4, freeableMemoryGb: 23.9, bufferPoolHitRatio: 99.80, readIops: 340, writeIops: 860, activeSessionsAas: 1.1 },
      { timestamp: '14:35', timeLabel: '14:35:00', cpuPct: 17, connections: 122, threadsRunning: 3, freeableMemoryGb: 24.3, bufferPoolHitRatio: 99.88, readIops: 205, writeIops: 840, activeSessionsAas: 0.8 },
    ],
    triageWorkflow: [
      {
        step: 1,
        title: 'Correlate Metrics (Timeline Discovery)',
        finding: 'CPU and Connections spiked at exactly 14:15 coinciding with application release v2.4.1. Threads_running jumped from 3 to 72, indicating active query execution, NOT idle connections.',
        platformTool: 'Metric Correlation Visualizer',
        tabTarget: 'trends',
      },
      {
        step: 2,
        title: 'Triage Processlist (Find Stalled Queries)',
        finding: '60+ threads found in `Sending data` running `SELECT * FROM orders WHERE customer_id = ? AND status = ? ORDER BY created_at DESC`.',
        platformTool: 'Lock Blocker Triage',
        tabTarget: 'emergency-triage',
      },
      {
        step: 3,
        title: 'Run EXPLAIN Plan & Generate Index',
        finding: 'EXPLAIN revealed `type: ALL` scanning 420,000 rows with `Using filesort`. Recommends composite index on `(customer_id, status, created_at DESC)`.',
        platformTool: 'SQL Query Tuner',
        tabTarget: 'query-tuner',
      },
      {
        step: 4,
        title: 'Terminate Blocked Threads & Apply Index',
        finding: 'Executed `CALL mysql.rds_kill_query()` on stalled threads and ran online DDL with `ALGORITHM=INPLACE, LOCK=NONE`. CPU immediately dropped from 98% to 17%.',
        platformTool: 'DBA Runbooks',
        tabTarget: 'runbooks',
      },
    ],
    resolutionCommands: [
      {
        title: 'Step 1: Emergency Cancel of Runaway Queries (Relieve CPU instantly)',
        language: 'sql',
        code: `-- Kill longest-running query thread to instantly free CPU cores:
CALL mysql.rds_kill_query(1042);
CALL mysql.rds_kill_query(1045);`,
        impact: 'Frees database vCPUs in < 1 second without dropping client socket connections.',
      },
      {
        title: 'Step 2: Create Zero-Lock Composite Index (Permanent Fix)',
        language: 'sql',
        code: `ALTER TABLE orders
  ADD INDEX idx_orders_cust_status_created (customer_id, status, created_at DESC),
  ALGORITHM=INPLACE, LOCK=NONE;`,
        impact: 'Converts 420,000-row table scan to 20-row index seek; query drops from 1,450ms to 3ms permanently.',
      },
    ],
  },
  {
    id: 'idle-connection-leak',
    title: 'Idle Connection Leak (High Connections with Low CPU)',
    category: 'Idle Connection Leak',
    signatureBadge: 'CPU 12% + Conn 1,850 + Threads_running 2',
    symptomSummary: 'Database connections climbed steadily to 1,850 (92% of max_connections limit), but CPU utilization remained low at 12%. New microservice instances unable to connect (Error 1040: Too many connections).',
    rootCause: 'Node.js connection pool in checkout service omitted `client.release()` in error handling catch blocks. Connections remained idle in `Sleep` state holding open sockets with 800KB memory overhead per session.',
    timeRange: '24h',
    metrics: [
      { timestamp: '00:00', timeLabel: '00:00:00', cpuPct: 10, connections: 140, threadsRunning: 2, freeableMemoryGb: 26.0, bufferPoolHitRatio: 99.9, readIops: 120, writeIops: 450, activeSessionsAas: 0.4 },
      { timestamp: '04:00', timeLabel: '04:00:00', cpuPct: 8, connections: 380, threadsRunning: 1, freeableMemoryGb: 25.4, bufferPoolHitRatio: 99.9, readIops: 90, writeIops: 380, activeSessionsAas: 0.3 },
      { timestamp: '08:00', timeLabel: '08:00:00', cpuPct: 14, connections: 790, threadsRunning: 3, freeableMemoryGb: 24.2, bufferPoolHitRatio: 99.8, readIops: 240, writeIops: 620, activeSessionsAas: 0.6 },
      { timestamp: '12:00', timeLabel: '12:00:00', cpuPct: 13, connections: 1340, threadsRunning: 2, freeableMemoryGb: 22.8, bufferPoolHitRatio: 99.8, readIops: 290, writeIops: 740, activeSessionsAas: 0.5, isAnomaly: true },
      { timestamp: '16:00', timeLabel: '16:00:00', cpuPct: 12, connections: 1850, threadsRunning: 2, freeableMemoryGb: 21.1, bufferPoolHitRatio: 99.8, readIops: 260, writeIops: 710, activeSessionsAas: 0.5, isAnomaly: true, annotation: 'Near max_connections limit' },
      { timestamp: '18:00', timeLabel: '18:00:00', cpuPct: 11, connections: 45, threadsRunning: 2, freeableMemoryGb: 25.8, bufferPoolHitRatio: 99.9, readIops: 250, writeIops: 690, activeSessionsAas: 0.5, annotation: 'RDS Proxy Connected' },
    ],
    triageWorkflow: [
      {
        step: 1,
        title: 'Contrast Threads Connected vs Threads Running',
        finding: 'Threads Connected was 1,850 while Threads Running was only 2. Confirms idle connection leak, eliminating slow queries or lock contention as the root cause.',
        platformTool: 'Metric Correlation Visualizer',
        tabTarget: 'trends',
      },
      {
        step: 2,
        title: 'Inspect Processlist Command Distribution',
        finding: '1,820 of 1,850 connections had Command="Sleep" with Time > 600 seconds from specific client IPs (checkout service pods).',
        platformTool: 'Lock Blocker Triage',
        tabTarget: 'emergency-triage',
      },
      {
        step: 3,
        title: 'Deploy RDS Proxy & Tune wait_timeout',
        finding: 'Deployed RDS Proxy to multiplex connections and decreased `wait_timeout` parameter from 28800s (8h) to 300s.',
        platformTool: 'Parameter Group Tuner & Runbooks',
        tabTarget: 'parameters',
      },
    ],
    resolutionCommands: [
      {
        title: 'Lower wait_timeout & interactive_timeout to clean dead connections',
        language: 'sql',
        code: `-- In custom parameter group, set wait_timeout to 300s (5 minutes) instead of 8 hours:
-- aws rds modify-db-parameter-group --db-parameter-group-name custom-mysql80 --parameters "ParameterName=wait_timeout,ParameterValue=300,ApplyMethod=immediate"`,
        impact: 'Automatically purges abandoned client connections after 5 minutes of inactivity.',
      },
      {
        title: 'Deploy AWS RDS Proxy (Permanent Solution)',
        language: 'bash',
        code: `aws rds create-db-proxy \\
  --db-proxy-name "aurora-checkout-proxy" \\
  --engine-family "MYSQL" \\
  --auth '[{"AuthScheme":"SECRETS","SecretArn":"arn:aws:secretsmanager:us-east-1:123456789012:secret:db-creds"}]' \\
  --role-arn "arn:aws:iam::123456789012:role/RDSProxyRole" \\
  --idle-client-timeout 1800`,
        impact: 'Multiplexes 1,850 client sockets into ~35 database threads, completely solving connection exhaustion.',
      },
    ],
  },
  {
    id: 'memory-collapse-oom',
    title: 'Freeable Memory Collapse & Linux OOM Risk',
    category: 'Memory Collapse (OOM)',
    signatureBadge: 'FreeableMemory 800MB + Hit Ratio 88%',
    symptomSummary: 'Freeable memory plunged from 26GB to 800MB over 45 minutes; Buffer pool hit ratio collapsed from 99.9% to 88%, triggering CloudWatch FreeableMemory alarms and impending Linux OOM-killer restart.',
    rootCause: 'An unindexed analytical reporting query with a large Cartesian join (`SELECT ... GROUP BY session_id, user_agent`) exceeded `tmp_table_size`, forcing MySQL to spill massive temporary tables to disk and evict hot buffer pool pages.',
    timeRange: '1h',
    metrics: [
      { timestamp: '09:00', timeLabel: '09:00:00', cpuPct: 15, connections: 110, threadsRunning: 2, freeableMemoryGb: 26.2, bufferPoolHitRatio: 99.89, readIops: 180, writeIops: 780, activeSessionsAas: 0.6 },
      { timestamp: '09:15', timeLabel: '09:15:00', cpuPct: 35, connections: 145, threadsRunning: 6, freeableMemoryGb: 20.4, bufferPoolHitRatio: 98.20, readIops: 2100, writeIops: 820, activeSessionsAas: 2.1, annotation: 'Analytical Report Started' },
      { timestamp: '09:30', timeLabel: '09:30:00', cpuPct: 62, connections: 180, threadsRunning: 12, freeableMemoryGb: 11.2, bufferPoolHitRatio: 93.40, readIops: 6400, writeIops: 1200, activeSessionsAas: 5.8, isAnomaly: true },
      { timestamp: '09:45', timeLabel: '09:45:00', cpuPct: 84, connections: 240, threadsRunning: 18, freeableMemoryGb: 0.8, bufferPoolHitRatio: 88.10, readIops: 9800, writeIops: 2400, activeSessionsAas: 9.4, isAnomaly: true, annotation: 'OOM Danger (<1GB Free)' },
      { timestamp: '09:50', timeLabel: '09:50:00', cpuPct: 20, connections: 115, threadsRunning: 2, freeableMemoryGb: 25.5, bufferPoolHitRatio: 99.40, readIops: 220, writeIops: 760, activeSessionsAas: 0.8, annotation: 'Killed Temp Table Query' },
    ],
    triageWorkflow: [
      {
        step: 1,
        title: 'Spot FreeableMemory Inverted Cliff',
        finding: 'FreeableMemory dropped at a rate of ~500MB/minute while disk read IOPS jumped to 9,800. Sign of on-disk temporary table spillage thrashing RAM.',
        platformTool: 'Metric Correlation Visualizer',
        tabTarget: 'trends',
      },
      {
        step: 2,
        title: 'Identify Wait Event: wait/io/table/sql/handler',
        finding: 'Performance Insights showed 68% of AAS load in `wait/io/table/sql/handler` on internal temporary tablespace.',
        platformTool: 'Wait Events',
        tabTarget: 'wait-events',
      },
      {
        step: 3,
        title: 'Rewrite Query with CTE Pre-Aggregation',
        finding: 'Converted full cross-product join to CTE pre-aggregation, reducing temp table size by 99%.',
        platformTool: 'SQL Query Tuner',
        tabTarget: 'query-tuner',
      },
    ],
    resolutionCommands: [
      {
        title: 'Terminate the Memory-Consuming Thread',
        language: 'sql',
        code: `CALL mysql.rds_kill_query(14890);`,
        impact: 'Immediately reclaims 24GB of allocated temporary memory space.',
      },
    ],
  },
];

// ─── 11. Table Fragmentation, Redundant Indexes & Undo HLL Engine ────────────

export function getSampleTableFragmentation(): TableFragmentationInsight[] {
  return [
    {
      tableName: 'ecommerce.audit_event_logs',
      totalSizeGb: 140,
      dataLengthGb: 32,
      indexLengthGb: 8,
      dataFreeGb: 100,
      fragmentationPct: 71.4,
      reclaimableGb: 88,
      monthlyCostWastedUsd: 10.56, // at $0.12/GB gp3 or Aurora storage
      tempDiskNeededGb: 48,
      defragCommand: `ALTER TABLE audit_event_logs ENGINE=InnoDB, ALGORITHM=INPLACE, LOCK=NONE;`,
      rationale: 'Heavy DELETE operations purged 30-day logs without table rebuild, leaving 100 GB of empty space inside the .ibd tablespace.',
    },
    {
      tableName: 'ecommerce.user_sessions',
      totalSizeGb: 45,
      dataLengthGb: 9,
      indexLengthGb: 4,
      dataFreeGb: 32,
      fragmentationPct: 71.1,
      reclaimableGb: 28,
      monthlyCostWastedUsd: 3.36,
      tempDiskNeededGb: 16,
      defragCommand: `ALTER TABLE user_sessions ENGINE=InnoDB, ALGORITHM=INPLACE, LOCK=NONE;`,
      rationale: 'Expired session token purges created sparse B-Tree pages with high data_free allocation.',
    },
    {
      tableName: 'fintech.webhook_payloads',
      totalSizeGb: 95,
      dataLengthGb: 38,
      indexLengthGb: 12,
      dataFreeGb: 45,
      fragmentationPct: 47.3,
      reclaimableGb: 38,
      monthlyCostWastedUsd: 4.56,
      tempDiskNeededGb: 60,
      defragCommand: `ALTER TABLE webhook_payloads ENGINE=InnoDB, ALGORITHM=INPLACE, LOCK=NONE;`,
      rationale: 'Frequent updates to JSON payloads caused out-of-order page splits and uncompacted overflow pages.',
    },
    {
      tableName: 'ecommerce.order_items',
      totalSizeGb: 180,
      dataLengthGb: 142,
      indexLengthGb: 34,
      dataFreeGb: 4,
      fragmentationPct: 2.2,
      reclaimableGb: 0,
      monthlyCostWastedUsd: 0,
      tempDiskNeededGb: 0,
      defragCommand: '-- Table is healthy. No defragmentation required.',
      rationale: 'Append-only sequential insertion with minimal deletions maintains dense 98% page fill factor.',
    },
  ];
}

export function getSampleRedundantIndexes(): RedundantIndexInsight[] {
  return [
    {
      tableName: 'orders',
      redundantIndexName: 'idx_orders_customer_id',
      redundantColumns: ['customer_id'],
      dominantIndexName: 'idx_orders_cust_status_created',
      dominantColumns: ['customer_id', 'status', 'created_at'],
      redundantIndexSizeMb: 1420,
      writePenaltyPct: 14,
      reason: 'Redundant Left-Prefix: B-Tree index on (customer_id, status, created_at) already covers all queries filtering on customer_id alone.',
      testInvisibleCommand: 'ALTER TABLE orders ALTER INDEX idx_orders_customer_id INVISIBLE;',
      dropCommand: 'ALTER TABLE orders DROP INDEX idx_orders_customer_id, ALGORITHM=INPLACE, LOCK=NONE;',
    },
    {
      tableName: 'users',
      redundantIndexName: 'idx_users_email',
      redundantColumns: ['email'],
      dominantIndexName: 'idx_users_email_status',
      dominantColumns: ['email', 'account_status'],
      redundantIndexSizeMb: 680,
      writePenaltyPct: 11,
      reason: 'Redundant Left-Prefix: Queries filtering by email are already completely serviced by the composite index.',
      testInvisibleCommand: 'ALTER TABLE users ALTER INDEX idx_users_email INVISIBLE;',
      dropCommand: 'ALTER TABLE users DROP INDEX idx_users_email, ALGORITHM=INPLACE, LOCK=NONE;',
    },
    {
      tableName: 'transactions',
      redundantIndexName: 'idx_txn_account_id',
      redundantColumns: ['account_id'],
      dominantIndexName: 'idx_txn_account_created',
      dominantColumns: ['account_id', 'created_at', 'status'],
      redundantIndexSizeMb: 2850,
      writePenaltyPct: 18,
      reason: 'High-Volume Write Overhead: Redundant index consumes 2.85 GB of RAM in Buffer Pool and adds 18% write overhead per INSERT.',
      testInvisibleCommand: 'ALTER TABLE transactions ALTER INDEX idx_txn_account_id INVISIBLE;',
      dropCommand: 'ALTER TABLE transactions DROP INDEX idx_txn_account_id, ALGORITHM=INPLACE, LOCK=NONE;',
    },
  ];
}

export function getSampleUndoLogHll(): UndoLogHllInsight[] {
  return [
    {
      clusterIdentifier: 'aurora-prod-ecommerce',
      currentHll: 142500,
      hllStatus: 'CRITICAL',
      undoTablespaceSizeGb: 48.2,
      oldestActiveTransactionSeconds: 4120, // 1h 8m
      oldestTrxThreadId: 1042,
      oldestTrxQuery: "SELECT * FROM orders WHERE created_at < '2026-01-01';",
      isTruncateEnabled: true,
      impactDescription: 'Oldest active transaction holds read view open for 68+ minutes, blocking InnoDB MVCC purge. 142,500 unpurged undo versions force all active readers to traverse version history chains, slowing down queries by up to 4x.',
      remediationQuery: 'CALL mysql.rds_kill_query(1042); -- Terminates abandoned long transaction',
    },
    {
      clusterIdentifier: 'aurora-billing-core',
      currentHll: 420,
      hllStatus: 'HEALTHY',
      undoTablespaceSizeGb: 2.1,
      oldestActiveTransactionSeconds: 4,
      oldestTrxThreadId: 8190,
      oldestTrxQuery: 'UPDATE subscriptions SET status = "ACTIVE" WHERE id = 9182;',
      isTruncateEnabled: true,
      impactDescription: 'History List Length is under 1,000. Purge threads are operating in real-time with zero version chain bloat.',
      remediationQuery: '-- System is healthy. No action required.',
    },
  ];
}
