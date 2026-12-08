import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { createSessionToken, SESSION_COOKIE_NAME, UserRole } from '@/lib/auth';
import { createEmailVerificationChallenge, sendVerificationOtpEmail, verifyEmailVerificationChallenge } from '@/lib/email';
import { trackUsageEvent } from '@/lib/telemetry';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    if (body?.action === 'resend') {
      const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
      if (!email) {
        return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
      }
      const user = await db.user.findUnique({ where: { email } });
      if (!user) {
        return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
      }
      if (user.emailVerified) {
        return NextResponse.json({ error: 'Email is already verified.' }, { status: 400 });
      }
      const challenge = createEmailVerificationChallenge(user.id, user.email);
      const delivery = await sendVerificationOtpEmail(user.email, user.name || '', challenge.otp);
      if (!delivery.sent) {
        return NextResponse.json({ error: 'Email delivery is not configured on this server.' }, { status: 503 });
      }
      return NextResponse.json({
        success: true,
        verificationToken: challenge.token,
        message: 'A new 6-digit verification code has been sent.',
      });
    }

    const token = typeof body?.token === 'string' ? body.token : '';
    const otp = typeof body?.otp === 'string' ? body.otp : '';

    const check = verifyEmailVerificationChallenge(token, otp);
    if (!check.valid || !check.userId) {
      return NextResponse.json({ error: check.reason || 'Invalid code.' }, { status: 400 });
    }

    const user = await db.user.update({
      where: { id: check.userId },
      data: {
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
      include: { tenant: true },
    });

    const sessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.name || user.email.split('@')[0],
      role: (user.role as UserRole) || 'owner',
      tenantId: user.tenantId,
    };

    const sessionToken = createSessionToken(sessionPayload);
    cookies().set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 3600,
    });

    void trackUsageEvent({
      userId: user.id,
      tenantId: user.tenantId,
      userEmail: user.email,
      route: '/register',
      feature: 'auth',
      action: 'email_verified',
    });

    return NextResponse.json({
      success: true,
      user: sessionPayload,
      tenant: { id: user.tenantId, name: user.tenant?.name || 'Organization' },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Verification failed.' },
      { status: 500 }
    );
  }
}
