import assert from 'assert';
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  hasPermission,
  AuthSession,
} from '../src/lib/auth';

export async function runAuthTests() {
  console.log('  🧪 Running Auth & Cryptography Tests...');

  // 1. Password Hashing & Verification
  const password = 'SuperSecretDevOpsPassword2026!';
  const hash = hashPassword(password);
  assert(hash.includes(':'), 'Hash must contain salt delimiter :');

  const isValid = verifyPassword(password, hash);
  assert.strictEqual(isValid, true, 'Valid password must verify to true');

  const isInvalid = verifyPassword('WrongPassword123', hash);
  assert.strictEqual(isInvalid, false, 'Invalid password must return false');

  // 2. Encrypted Session Token
  const testSession: AuthSession = {
    userId: 'user-12345',
    email: 'devops@company.internal',
    name: 'Senior DevOps Lead',
    role: 'admin',
    tenantId: 'tenant-999',
  };

  const token = createSessionToken(testSession);
  assert.strictEqual(token.split(':').length, 3, 'Token must have iv:tag:encrypted');

  const decrypted = verifySessionToken(token);
  assert(decrypted !== null, 'Session token must decrypt cleanly');
  assert.strictEqual(decrypted.userId, testSession.userId);
  assert.strictEqual(decrypted.email, testSession.email);
  assert.strictEqual(decrypted.role, 'admin');

  // Tampered token test
  const tamperedToken = token.slice(0, -4) + 'abcd';
  const tamperedResult = verifySessionToken(tamperedToken);
  assert.strictEqual(tamperedResult, null, 'Tampered token must fail safely without crashing');

  // 3. RBAC Matrix Verification
  // Admin permissions
  assert.strictEqual(hasPermission('admin', 'remediate'), true);
  assert.strictEqual(hasPermission('admin', 'manage_users'), true);
  assert.strictEqual(hasPermission('admin', 'export_reports'), true);

  // FinOps Lead permissions
  assert.strictEqual(hasPermission('finops_lead', 'remediate'), false);
  assert.strictEqual(hasPermission('finops_lead', 'manage_users'), false);
  assert.strictEqual(hasPermission('finops_lead', 'export_reports'), true);
  assert.strictEqual(hasPermission('finops_lead', 'trigger_cron'), true);

  // Viewer permissions
  assert.strictEqual(hasPermission('viewer', 'remediate'), false);
  assert.strictEqual(hasPermission('viewer', 'export_reports'), false);
  assert.strictEqual(hasPermission('viewer', 'view_dashboards'), true);

  console.log('  ✅ Auth & Cryptography Tests Passed!');
}
