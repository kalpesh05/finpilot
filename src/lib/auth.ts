import crypto from 'crypto';
import { cookies } from 'next/headers';
import { db } from './db';

export type UserRole = 'admin' | 'finops_lead' | 'viewer';

export interface AuthSession {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string;
}

export const SESSION_COOKIE_NAME = 'aws_manager_session';
const SECRET = process.env.APP_ENCRYPTION_KEY || 'default-secret-encryption-key-32-chars';

/**
 * Hashes a plaintext password using crypto.scryptSync with a salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verifies a plaintext password against a stored salt:hash string.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derivedKey, 'hex'));
}

/**
 * Encrypts session payload into a signed cookie token.
 */
export function createSessionToken(session: AuthSession): string {
  const payload = JSON.stringify(session);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(SECRET.slice(0, 32), 'utf-8'), iv);
  let encrypted = cipher.update(payload, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts and verifies a session token.
 */
export function verifySessionToken(token: string): AuthSession | null {
  try {
    const parts = token.split(':');
    if (parts.length !== 3) return null;
    const [ivHex, tagHex, encryptedHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(SECRET.slice(0, 32), 'utf-8'), iv);
    decipher.setAuthTag(tag);
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return JSON.parse(decrypted) as AuthSession;
  } catch (err) {
    return null;
  }
}

/**
 * Returns the session if validly authenticated, or null if no session.
 */
export async function getOptionalSession(): Promise<AuthSession | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      const session = verifySessionToken(token);
      if (session) return session;
    }
  } catch {
    // cookies() might not be available in non-request contexts
  }
  return null;
}

/**
 * Resolves the currently authenticated session or returns default admin session in local development/test mode.
 */
export async function getCurrentSession(): Promise<AuthSession | null> {
  const session = await getOptionalSession();
  if (session) {
    try {
      const dbUser = await db.user.findUnique({
        where: { id: session.userId },
        select: { isActive: true },
      });
      if (dbUser && !dbUser.isActive) {
        return null;
      }
    } catch {
      // Ignore transient DB lookup errors
    }
    return session;
  }

  // In production, never impersonate or leak default admin
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  // Development/Test fallback for single-tenant local experience
  const defaultUser = await db.user.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: 'asc' },
  });

  if (defaultUser) {
    return {
      userId: defaultUser.id,
      email: defaultUser.email,
      name: defaultUser.name || 'Cloud Administrator',
      role: (defaultUser.role as UserRole) || 'admin',
      tenantId: defaultUser.tenantId,
    };
  }

  return {
    userId: 'admin-default-id',
    email: 'admin@company.internal',
    name: 'Cloud Administrator',
    role: 'admin',
    tenantId: 'default-tenant-id',
  };
}

/**
 * RBAC Permission Matrix checking.
 */
export function hasPermission(
  role: string,
  action: 'remediate' | 'connect_accounts' | 'manage_users' | 'export_reports' | 'trigger_cron' | 'view_dashboards'
): boolean {
  if (role === 'admin' || role === 'owner') {
    return true; // Admin and Owner have full privileges
  }
  switch (role) {
    case 'finops_lead':
      return action !== 'remediate' && action !== 'connect_accounts' && action !== 'manage_users';
    case 'viewer':
      return action === 'view_dashboards';
    default:
      return false;
  }
}

/**
 * Platform-level superadmin check for global /api/admin/* endpoints.
 * Fail-closed in production unless PLATFORM_ADMIN_EMAILS explicitly includes session.email.
 */
export function isPlatformSuperadmin(session: AuthSession | null | undefined): boolean {
  if (!session || !session.email) return false;
  const allowlistRaw = process.env.PLATFORM_ADMIN_EMAILS || '';
  const allowlist = allowlistRaw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (allowlist.length > 0) {
    return allowlist.includes(session.email.toLowerCase());
  }

  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  return hasPermission(session.role, 'manage_users');
}
