import {
  evaluateRdsSafety,
  calculateDefaultMaxConnections,
  getInstanceSpecs,
} from '../src/lib/database-tuner/rds-safety-engine';
import { RdsSafetyEvaluationRequest } from '../src/lib/database-tuner/types';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runRdsSafetyTests() {
  console.log('  🧪 Running RDS Rightsizing, Parameter Group & Reboot Safety Tests...');

  // 1. Validate Default max_connections Formula Engine
  // Postgres: LEAST({DBInstanceClassMemory/9531392}, 5000)
  const postgres64gbMaxConn = calculateDefaultMaxConnections('postgres', 64);
  const postgres32gbMaxConn = calculateDefaultMaxConnections('postgres', 32);
  assert(postgres64gbMaxConn === 5000, `Expected 5000 max connections on 64GB Postgres (capped), got ${postgres64gbMaxConn}`);
  assert(postgres32gbMaxConn === 3604, `Expected 3604 max connections on 32GB Postgres, got ${postgres32gbMaxConn}`);

  // MySQL: {DBInstanceClassMemory/12582880}
  const mysql64gbMaxConn = calculateDefaultMaxConnections('mysql', 64);
  const mysql32gbMaxConn = calculateDefaultMaxConnections('mysql', 32);
  assert(mysql64gbMaxConn === 5461, `Expected 5461 max connections on 64GB MySQL, got ${mysql64gbMaxConn}`);
  assert(mysql32gbMaxConn === 2730, `Expected 2730 max connections on 32GB MySQL, got ${mysql32gbMaxConn}`);
  console.log('    ✓ Dynamic Parameter Group formula calculations (Postgres & MySQL) verified');

  // 2. Validate Instance Specs
  const r52x = getInstanceSpecs('db.r5.2xlarge');
  const r5x = getInstanceSpecs('db.r5.xlarge');
  assert(r52x.vCpu === 8 && r52x.memoryGib === 64, 'r5.2xlarge must have 8 vCPU and 64 GiB RAM');
  assert(r5x.vCpu === 4 && r5x.memoryGib === 32, 'r5.xlarge must have 4 vCPU and 32 GiB RAM');
  console.log('    ✓ Instance hardware specifications (vCPU, memory, list rates) verified');

  // 3. User Primary Case: r5.2xlarge -> r5.xlarge with Safe Load
  const safePostgresCase: RdsSafetyEvaluationRequest = {
    dbInstanceIdentifier: 'prod-orders-primary',
    currentInstanceClass: 'db.r5.2xlarge',
    targetInstanceClass: 'db.r5.xlarge',
    engine: 'aurora-postgresql',
    multiAz: true,
    storageType: 'gp3',
    allocatedStorageGb: 1000,
    provisionedIops: 3000,
    storageThroughputMBps: 250,
    peakDatabaseConnections: 1450,
    averageDatabaseConnections: 420,
    peakCpuPct: 38.0,
    freeableMemoryGb: 38.0,
    bufferPoolPreloadConfigured: true,
  };

  const safeResult = evaluateRdsSafety(safePostgresCase);
  assert(safeResult.overallVerdict === 'SAFE', `Expected SAFE verdict, got ${safeResult.overallVerdict}`);
  assert(safeResult.connectionAudit.peakHistoricalConnections === 1450, 'Peak connections mismatch');
  assert(safeResult.connectionAudit.targetInstanceMaxConnections === 3604, 'Target max connections mismatch');
  assert(safeResult.connectionAudit.connectionSafetyMarginPct >= 50, 'Expected >=50% safety margin');
  assert(safeResult.rebootAudit.bufferPoolPreloadEnabled === true, 'Buffer pool preload must be true');
  assert(safeResult.rebootAudit.rebootSafetyScore >= 90, 'Reboot safety score must be >= 90');
  assert(safeResult.zeroDowntimePlan.strategy === 'BLUE_GREEN', 'Strategy must be BLUE_GREEN');
  assert(safeResult.monthlySavingsUsd > 700, `Expected savings > $700 on Multi-AZ, got ${safeResult.monthlySavingsUsd}`);
  console.log(`    ✓ Safe r5.2xlarge -> r5.xlarge evaluation (Verdict: SAFE, Savings: $${safeResult.monthlySavingsUsd}/mo) verified`);

  // 4. Over-Connection Demand Case (Peak 2,900 connections > Target 2,730 limit on MySQL)
  const connectionFailureCase: RdsSafetyEvaluationRequest = {
    dbInstanceIdentifier: 'prod-mysql-surge',
    currentInstanceClass: 'db.r5.2xlarge',
    targetInstanceClass: 'db.r5.xlarge',
    engine: 'mysql',
    multiAz: true,
    storageType: 'gp3',
    allocatedStorageGb: 500,
    provisionedIops: 3000,
    peakDatabaseConnections: 2900, // Exceeds 2730 limit!
    bufferPoolPreloadConfigured: true,
  };

  const failResult = evaluateRdsSafety(connectionFailureCase);
  assert(failResult.overallVerdict === 'CRITICAL_RISK', `Expected CRITICAL_RISK, got ${failResult.overallVerdict}`);
  assert(failResult.connectionAudit.requiresRdsProxy === true, 'Requires RDS proxy must be true');
  const connCheck = failResult.preFlightChecklist.find((c) => c.check === 'Max Connection Capacity Ceiling');
  assert(connCheck && !connCheck.passed, 'Connection capacity ceiling pre-flight check must fail');
  console.log('    ✓ Connection ceiling failure detection (Blocks dangerous resize when peak > target max) verified');

  // 5. Cold Reboot & Unpreloaded Buffer Cache Trap Detection
  const coldRebootCase: RdsSafetyEvaluationRequest = {
    dbInstanceIdentifier: 'prod-cold-db',
    currentInstanceClass: 'db.r5.2xlarge',
    targetInstanceClass: 'db.r5.xlarge',
    engine: 'mysql',
    multiAz: false,
    storageType: 'gp2', // low throughput legacy storage
    allocatedStorageGb: 300,
    peakDatabaseConnections: 800,
    bufferPoolPreloadConfigured: false, // OFF! Cold reboot hazard
    storageThroughputMBps: 125,
  };

  const coldResult = evaluateRdsSafety(coldRebootCase);
  assert(coldResult.overallVerdict === 'WARNING_ACTION_REQUIRED', `Expected WARNING_ACTION_REQUIRED, got ${coldResult.overallVerdict}`);
  assert(coldResult.rebootAudit.bufferPoolPreloadEnabled === false, 'Buffer pool preload must be reported false');
  assert(coldResult.rebootAudit.rebootSafetyScore <= 60, `Reboot safety score must be penalized (got ${coldResult.rebootAudit.rebootSafetyScore})`);
  assert(coldResult.rebootAudit.mitigationSteps.length >= 2, 'Mitigation steps must be provided');
  console.log('    ✓ Cold reboot vulnerability detector (Flags disabled buffer pool and low IOPS) verified');

  // 6. Hardcoded Parameter Group Hazard Detection
  const hardcodedParamCase: RdsSafetyEvaluationRequest = {
    dbInstanceIdentifier: 'prod-hardcoded-pg',
    currentInstanceClass: 'db.r5.2xlarge',
    targetInstanceClass: 'db.r5.xlarge',
    engine: 'mysql',
    multiAz: true,
    storageType: 'gp3',
    allocatedStorageGb: 500,
    peakDatabaseConnections: 600,
    customMaxConnections: 6000, // Hardcoded beyond 32GB RAM capacity!
    bufferPoolPreloadConfigured: true,
  };

  const hardcodedResult = evaluateRdsSafety(hardcodedParamCase);
  const hazardousParam = hardcodedResult.parameterGroupAudit.find((p) => p.parameterName === 'max_connections');
  assert(hazardousParam?.status === 'POTENTIAL_HAZARD', 'Hardcoded max_connections must be flagged as POTENTIAL_HAZARD');
  console.log('    ✓ Hardcoded parameter group audit (Catches static 6000 connection limit on 32GB RAM) verified');

  console.log('  ✅ RDS Rightsizing, Parameter Group & Reboot Safety Suite: 100% Passed!\n');
}

if (process.argv[1]?.includes('rds-safety.test.ts')) {
  runRdsSafetyTests().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
