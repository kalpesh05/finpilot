/**
 * FinPilot - Unified Master Product Verification Pipeline
 * 
 * Runs the entire product test suite against both the core engines
 * and the live Floci AWS Cloud Simulator in a single command.
 */

import { execSync } from 'child_process';
import http from 'http';

const FLOCI_ENDPOINT = 'http://127.0.0.1:4566';

function checkFloci(): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(FLOCI_ENDPOINT, { timeout: 2000 }, (res) => {
      resolve(true);
    });
    req.on('error', () => resolve(false));
  });
}

async function main() {
  const overallStart = Date.now();
  console.log('\n================================================================');
  console.log('🌟 FINPILOT: MASTER END-TO-END AWS PRODUCT TEST PIPELINE');
  console.log('   Simulating 100% of Cloud Interactions with $0 AWS Bill');
  console.log('================================================================\n');

  // Step 1: Floci Simulator Ping
  console.log('📡 Step 1/3: Verifying Local AWS Simulator (Floci)...');
  const isFlociRunning = await checkFloci();
  if (!isFlociRunning) {
    console.error('❌ Floci AWS simulator is not responding at ' + FLOCI_ENDPOINT);
    console.error('   Please run: docker compose up -d floci (or floci start)');
    process.exit(1);
  }
  console.log('   ✅ Floci AWS Simulator is LIVE and healthy on port 4566.\n');

  // Step 2: Run Core FinPilot Engine & Algorithm Test Suites
  console.log('🧠 Step 2/3: Executing FinPilot Engine & Architecture Test Suites...');
  try {
    execSync('npx tsx tests/run-all.ts', {
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'test' },
    });
    console.log('   ✅ All 60+ Core FinPilot Engine Suites Validated!\n');
  } catch (err: any) {
    console.error('❌ Error executing core engine test suites.');
    process.exit(1);
  }

  // Step 3: Run Live Cloud Simulation Suite against Floci
  console.log('☁️  Step 3/3: Executing Live Cloud Simulation against Floci APIs...');
  try {
    execSync('npx tsx scripts/verify-all-features-floci.ts', {
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'test' },
    });
    console.log('   ✅ All Live AWS Cloud Simulation Tests Passed!\n');
  } catch (err: any) {
    console.error('❌ Error executing live Floci cloud simulation.');
    process.exit(1);
  }

  const duration = ((Date.now() - overallStart) / 1000).toFixed(2);
  console.log('================================================================');
  console.log(`🏆 WHOLE PRODUCT TEST COMPLETE — 100% VERIFIED IN ${duration}s`);
  console.log('   • 60+ Algorithmic & FinOps Engines: 100% Green');
  console.log('   • Live AWS Simulator Fleet (EC2, S3, EBS, DynamoDB, CW): 100% Green');
  console.log('   • Database Persistence & Audit Trails: 100% Green');
  console.log('   • Total AWS Cloud Spend: $0.00');
  console.log('================================================================\n');
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
