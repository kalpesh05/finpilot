import crypto from 'crypto';

const DISPOSABLE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'localhost',
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.info',
  'tempmail.com',
  'temp-mail.org',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'throwawaymail.com',
  'fakeinbox.com',
  'dispostable.com',
  'getnada.com',
  'maildrop.cc',
]);

const OTP_SECRET = process.env.APP_ENCRYPTION_KEY || 'default-secret-encryption-key-32-chars';

export function isDisposableEmail(email: string): boolean {
  const domain = email.toLowerCase().trim().split('@')[1] || '';
  if (!domain || !domain.includes('.')) return true;
  return DISPOSABLE_DOMAINS.has(domain);
}

export function createEmailVerificationChallenge(
  userId: string,
  email: string,
  ttlMs = 15 * 60 * 1000
): { otp: string; token: string } {
  const otp = String(crypto.randomInt(100000, 999999));
  const expMs = Date.now() + ttlMs;
  const payload = `${userId}|${email.toLowerCase().trim()}|${expMs}|${otp}`;
  const sig = crypto.createHmac('sha256', OTP_SECRET).update(payload).digest('hex');
  const token = Buffer.from(`${userId}|${email.toLowerCase().trim()}|${expMs}|${sig}`, 'utf8').toString('base64url');
  return { otp, token };
}

export function verifyEmailVerificationChallenge(
  token: string,
  otp: string
): { valid: boolean; userId?: string; email?: string; reason?: string } {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const parts = decoded.split('|');
    if (parts.length !== 4) return { valid: false, reason: 'Invalid verification token.' };

    const [userId, email, expStr, sigHex] = parts;
    const expMs = Number(expStr);
    if (!Number.isFinite(expMs) || Date.now() > expMs) {
      return { valid: false, reason: 'Verification code expired. Please request a new code.' };
    }

    const cleanOtp = String(otp || '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      return { valid: false, reason: 'Please enter the 6-digit verification code.' };
    }

    const expectedSig = crypto
      .createHmac('sha256', OTP_SECRET)
      .update(`${userId}|${email}|${expStr}|${cleanOtp}`)
      .digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(sigHex, 'hex'), Buffer.from(expectedSig, 'hex'))) {
      return { valid: false, reason: 'Incorrect verification code.' };
    }

    return { valid: true, userId, email };
  } catch {
    return { valid: false, reason: 'Invalid verification token.' };
  }
}

export async function sendVerificationOtpEmail(
  email: string,
  name: string,
  otp: string
): Promise<{ sent: boolean; mode: 'resend_api' | 'webhook' | 'none' }> {
  const subject = `Your FinPilot verification code: ${otp}`;
  const text = `Hi ${name || 'there'},\n\nYour FinPilot email verification code is: ${otp}\n\nThis code expires in 15 minutes.\n\nIf you did not request this, you can safely ignore this email.`;

  if (process.env.RESEND_API_KEY) {
    try {
      const fromAddress = process.env.EMAIL_FROM || 'FinPilot <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [email],
          subject,
          text,
        }),
      });
      if (res.ok) {
        return { sent: true, mode: 'resend_api' };
      }
    } catch (err) {
      console.warn('[EmailVerify] Resend dispatch failed:', err);
    }
  }

  if (process.env.EMAIL_WEBHOOK_URL) {
    try {
      const res = await fetch(process.env.EMAIL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail: email, name, subject, bodyText: text, type: 'email_verification' }),
      });
      if (res.ok) {
        return { sent: true, mode: 'webhook' };
      }
    } catch (err) {
      console.warn('[EmailVerify] Webhook dispatch failed:', err);
    }
  }

  return { sent: false, mode: 'none' };
}
