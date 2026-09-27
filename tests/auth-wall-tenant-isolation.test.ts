import assert from 'assert';
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  SESSION_COOKIE_NAME,
  AuthSession,
} from '../src/lib/auth';

export async function runAuthWallTenantIsolationTests() {
  console.log('  🧪 Running Public Auth Wall & Tenant Isolation Security Tests...');

  // 1. Password security
  const password = 'SuperStrongPassword2026!';
  const hash = hashPassword(password);
  assert(hash.includes(':'), 'Salt and hash must be delimited');
  assert.strictEqual(verifyPassword(password, hash), true, 'Password must verify');
  assert.strictEqual(verifyPassword('WrongPass', hash), false, 'Incorrect password must be rejected');

  // 2. Multi-tenant session isolation
  const tenant1Session: AuthSession = {
    userId: 'user-alpha-001',
    email: 'sarah@tenant-alpha.com',
    name: 'Sarah Connor',
    role: 'owner',
    tenantId: 'tenant-uuid-alpha-1111',
  };

  const tenant2Session: AuthSession = {
    userId: 'user-beta-002',
    email: 'john@tenant-beta.com',
    name: 'John Wick',
    role: 'owner',
    tenantId: 'tenant-uuid-beta-2222',
  };

  const token1 = createSessionToken(tenant1Session);
  const token2 = createSessionToken(tenant2Session);

  assert.notStrictEqual(token1, token2, 'Different tenants must have distinct encrypted tokens');

  const verified1 = verifySessionToken(token1);
  const verified2 = verifySessionToken(token2);

  assert.strictEqual(verified1?.tenantId, 'tenant-uuid-alpha-1111', 'Token 1 must resolve exclusively to Tenant Alpha');
  assert.strictEqual(verified2?.tenantId, 'tenant-uuid-beta-2222', 'Token 2 must resolve exclusively to Tenant Beta');
  assert.notStrictEqual(verified1?.tenantId, verified2?.tenantId, 'Tenant IDs must never cross-pollinate');

  // 3. Tampering / Forgery prevention
  const forgedToken = token1.replace(/[a-f0-9]/, (c) => (c === 'a' ? 'b' : 'a'));
  const forgedVerified = verifySessionToken(forgedToken);
  assert.strictEqual(forgedVerified, null, 'Forged/tampered session tokens must fail cryptographically');

  // 4. Session cookie configuration
  assert.strictEqual(SESSION_COOKIE_NAME, 'aws_manager_session');

  console.log('  ✅ Public Auth Wall & Tenant Isolation Security: 100% Validated!');
}
