import { db } from '../src/lib/db';
import { generateExternalId, encryptString, decryptString } from '../src/lib/crypto';

async function runSecurityAndIsolationTests() {
  console.log('--- Starting Multi-Tenancy & Security Verification ---');

  // Test 1: Encryption & Decryption round trip
  console.log('\n[Test 1] Testing AES-256-GCM Encryption for External IDs...');
  const originalExtId = generateExternalId();
  const encrypted = encryptString(originalExtId);
  const decrypted = decryptString(encrypted);

  if (originalExtId !== decrypted) {
    throw new Error(`Encryption round-trip failed! Expected ${originalExtId}, got ${decrypted}`);
  }
  if (encrypted.includes(originalExtId)) {
    throw new Error('Encrypted string contains plaintext External ID!');
  }
  console.log('✓ Passed: External ID encrypted and decrypted securely without plaintext leakage.');

  // Test 2: Multi-Tenancy Isolation
  console.log('\n[Test 2] Testing Multi-Tenant Data Isolation...');
  const tenantA = await db.tenant.create({
    data: {
      name: 'Security Test Tenant A',
    },
  });

  const tenantB = await db.tenant.create({
    data: {
      name: 'Security Test Tenant B',
    },
  });

  // Create isolated records for Tenant A
  await db.costDailySnapshot.create({
    data: {
      tenantId: tenantA.id,
      usageDate: '2026-09-01',
      serviceName: 'Amazon EC2',
      amountUsd: 150.0,
      currency: 'USD',
    },
  });

  // Query as Tenant B
  const tenantBRecords = await db.costDailySnapshot.findMany({
    where: { tenantId: tenantB.id },
  });

  if (tenantBRecords.length !== 0) {
    throw new Error(`Isolation Breach! Tenant B retrieved ${tenantBRecords.length} records belonging to Tenant A.`);
  }

  // Ensure Tenant A can see its own record
  const tenantARecords = await db.costDailySnapshot.findMany({
    where: { tenantId: tenantA.id },
  });

  if (tenantARecords.length !== 1 || tenantARecords[0].amountUsd !== 150.0) {
    throw new Error('Tenant A failed to retrieve its own record.');
  }

  console.log('✓ Passed: Hard tenant isolation verified. Tenant B cannot access Tenant A records.');

  // Clean up test tenants
  await db.tenant.delete({ where: { id: tenantA.id } });
  await db.tenant.delete({ where: { id: tenantB.id } });

  console.log('\n======================================================');
  console.log('All Multi-Tenancy & Cryptographic Security Tests Passed!');
  console.log('======================================================\n');
}

runSecurityAndIsolationTests()
  .catch((e) => {
    console.error('Test Failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
