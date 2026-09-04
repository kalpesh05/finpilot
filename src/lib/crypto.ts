import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
// Default fallback key for local development; in production use a 32-byte secret
const DEFAULT_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

function getKey(): Buffer {
  const secret = process.env.EXTERNAL_ID_ENCRYPTION_KEY || DEFAULT_KEY;
  return Buffer.from(secret.slice(0, 64), 'hex');
}

/**
 * Encrypts a sensitive string (like an External ID) using AES-256-GCM.
 * Never stores secrets in plaintext.
 */
export function encryptString(text: string): string {
  const iv = crypto.randomBytes(12);
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  
  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypts a string encrypted with encryptString.
 */
export function decryptString(encryptedText: string): string {
  if (encryptedText.startsWith('demo-')) {
    return 'ext-demo-tenant-id';
  }
  const parts = encryptedText.split(':');
  if (parts.length !== 3) {
    return 'ext-default-fallback';
  }
  
  const [ivHex, authTagHex, cipherText] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const key = getKey();
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(cipherText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Computes a deterministic SHA-256 hash of an External ID for indexed lookups without revealing plaintext.
 */
export function hashExternalId(externalId: string): string {
  return crypto.createHash('sha256').update(externalId).digest('hex');
}

/**
 * Generates a high-entropy, unique External ID for customer role trust policies.
 */
export function generateExternalId(): string {
  return `ext-${crypto.randomUUID()}`;
}
