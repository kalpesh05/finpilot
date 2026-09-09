import {
  lookupRouteDataSource,
  computeOverallStatus,
  ROUTE_DATA_REGISTRY,
} from '../src/lib/data-source/registry';
import { withDataSourceMeta } from '../src/lib/data-source/server-helper';
import { DataSourceMetadata } from '../src/lib/data-source/types';
import { NextResponse } from 'next/server';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runDataSourceRegistryTests() {
  console.log('  🧪 Running Project-Wide Data Source Observability & Provenance Tests...');

  // 1. Verify Route Registry Completeness
  const routeCount = Object.keys(ROUTE_DATA_REGISTRY).length;
  assert(routeCount >= 30, `Expected at least 30 registered endpoints, found ${routeCount}`);
  console.log(`    ✓ Registered ${routeCount} core endpoints in centralized data taxonomy registry`);

  // 2. Test Specific Critical Endpoint Classifications
  const unitEconomics = lookupRouteDataSource('/api/unit-economics');
  assert(
    unitEconomics.dataType === 'HARDCODED',
    `Expected /api/unit-economics to be HARDCODED, got ${unitEconomics.dataType}`
  );
  assert(
    unitEconomics.source.includes('cogs-engine.ts'),
    `Expected cogs-engine.ts source, got ${unitEconomics.source}`
  );
  console.log('    ✓ /api/unit-economics correctly identified as HARDCODED (cogs-engine.ts)');

  const accounts = lookupRouteDataSource('/api/accounts');
  assert(
    accounts.dataType === 'REAL',
    `Expected /api/accounts to be REAL, got ${accounts.dataType}`
  );
  console.log('    ✓ /api/accounts correctly identified as REAL');

  const anomalies = lookupRouteDataSource('/api/anomalies');
  assert(
    anomalies.dataType === 'MIXED',
    `Expected /api/anomalies to be MIXED, got ${anomalies.dataType}`
  );
  console.log('    ✓ /api/anomalies correctly identified as MIXED (Real DB + Algorithmic Hunter)');

  const tuner = lookupRouteDataSource('/api/database-tuner');
  assert(
    tuner.dataType === 'GENERATED',
    `Expected /api/database-tuner to be GENERATED, got ${tuner.dataType}`
  );
  console.log('    ✓ /api/database-tuner correctly identified as GENERATED');

  // 3. Test Unknown & Heuristic Route Lookup
  const unknownRoute = lookupRouteDataSource('/api/some-custom-random-service');
  assert(unknownRoute.dataType === 'UNKNOWN', 'Unregistered API routes must default to UNKNOWN');
  console.log('    ✓ Unregistered endpoints fail-safe to UNKNOWN without false claims');

  // 4. Test Multi-Source Page Status Aggregation
  // Test pure real
  const pureReal: DataSourceMetadata[] = [
    {
      id: '1',
      name: 'Accounts',
      dataType: 'REAL',
      environment: 'DEVELOPMENT',
      source: 'AWS STS',
      delivery: 'LIVE',
    },
    {
      id: '2',
      name: 'Cost Explorer',
      dataType: 'REAL',
      environment: 'DEVELOPMENT',
      source: 'AWS CE',
      delivery: 'LIVE',
    },
  ];
  const realRes = computeOverallStatus(pureReal);
  assert(realRes.overallStatus === 'REAL', 'All REAL sources must result in REAL page status');
  assert(realRes.primaryEnvironment === 'DEVELOPMENT', 'Environment should resolve to DEVELOPMENT');

  // Test pure mock
  const pureMock: DataSourceMetadata[] = [
    {
      id: '1',
      name: 'Demo Cost',
      dataType: 'MOCK',
      environment: 'LOCAL',
      source: 'mock-provider.ts',
      delivery: 'IN_MEMORY',
    },
  ];
  const mockRes = computeOverallStatus(pureMock);
  assert(mockRes.overallStatus === 'MOCK', 'Pure mock sources must result in MOCK page status');

  // Test mixed real + mock
  const mixedSources: DataSourceMetadata[] = [
    ...pureReal,
    {
      id: '3',
      name: 'Simulated Recs',
      dataType: 'MOCK',
      environment: 'LOCAL',
      source: 'mock-engine.ts',
      delivery: 'IN_MEMORY',
    },
  ];
  const mixedRes = computeOverallStatus(mixedSources);
  assert(mixedRes.overallStatus === 'MIXED', 'Combination of REAL and MOCK must result in MIXED');
  console.log('    ✓ Page status aggregation rules (PURE REAL, PURE MOCK, MIXED) validated');

  // 5. Test Server Metadata Header Attachment
  const testRes = NextResponse.json({ ok: true });
  const taggedRes = withDataSourceMeta(testRes, {
    id: 'test-1',
    name: 'Test Endpoint',
    dataType: 'HARDCODED',
    environment: 'LOCAL',
    source: 'test-fixture.ts',
    delivery: 'STATIC_BUNDLE',
  });

  assert(
    taggedRes.headers.get('x-finpilot-data-type') === 'HARDCODED',
    'x-finpilot-data-type header must be HARDCODED'
  );
  assert(
    taggedRes.headers.get('x-finpilot-env') === 'LOCAL',
    'x-finpilot-env header must be LOCAL'
  );
  const metaHeader = taggedRes.headers.get('x-finpilot-meta');
  assert(!!metaHeader, 'x-finpilot-meta base64 payload header must be present');
  const decoded = JSON.parse(Buffer.from(metaHeader!, 'base64').toString());
  assert(decoded.dataType === 'HARDCODED', 'Decoded metadata payload must preserve dataType');
  assert(decoded.source === 'test-fixture.ts', 'Decoded metadata payload must preserve source');
  console.log('    ✓ Server response header transmission & base64 encoding validated');

  console.log('  ✅ Data Source Identification & Observability tests passed successfully!\n');
}

if (require.main === module) {
  runDataSourceRegistryTests().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
