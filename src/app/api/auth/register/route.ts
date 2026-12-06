import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { trackUsageEvent, logError } from '@/lib/telemetry';
import { hashPassword, createSessionToken, SESSION_COOKIE_NAME, UserRole } from '@/lib/auth';
import { generateExternalId, encryptString, hashExternalId } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, password, organizationName } = body;

    // 1. Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Full name must be at least 2 characters.' }, { status: 400 });
    }
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json({ error: 'Please provide a valid business email address.' }, { status: 400 });
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters long.' }, { status: 400 });
    }
    const orgName = (organizationName && typeof organizationName === 'string' && organizationName.trim().length > 0)
      ? organizationName.trim()
      : `${name.trim()}'s Organization`;

    const normalizedEmail = email.toLowerCase().trim();

    // 2. Check for duplicate account
    const existingUser = await db.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email address already exists. Please log in instead.' },
        { status: 409 }
      );
    }

    // 3. Cryptographic Password Hashing (scrypt + random salt)
    const passwordHash = hashPassword(password);

    // 4. Generate unique, cryptographically random External ID for cross-account AWS security
    const plaintextExternalId = generateExternalId();
    const externalIdEncrypted = encryptString(plaintextExternalId);
    const externalIdHash = hashExternalId(plaintextExternalId);

    // 5. Create Tenant, Owner User, and Pending AWS Connection atomically
    const tenant = await db.tenant.create({
      data: {
        name: orgName,
        users: {
          create: {
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
            role: 'owner',
            isActive: true,
          },
        },
        awsConnections: {
          create: {
            accountName: 'Primary AWS Account',
            roleArn: '',
            externalIdEncrypted,
            externalIdHash,
            connectionStatus: 'pending',
            isDefault: true,
          },
        },
        subscription: {
          create: {
            planId: 'starter',
            status: 'active',
            priceMonthlyUsd: 99.0,
            maxConnectedAccounts: 3,
            maxSpendMonitoredUsd: 25000.0,
            maxSeats: 3,
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 3600 * 1000), // 30-day active period
          },
        },
        branding: {
          create: {
            companyName: orgName,
            primaryColor: '#3b82f6',
          },
        },
      },
      include: {
        users: true,
        awsConnections: true,
      },
    });

    const user = tenant.users[0];

    // 6. Create Encrypted AES-256-GCM Session Token
    const sessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.name || name.trim(),
      role: (user.role as UserRole) || 'owner',
      tenantId: tenant.id,
    };

    const sessionToken = createSessionToken(sessionPayload);

    // 7. Store session in secure, HTTP-only cookie
    cookies().set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 3600, // 30 days
    });

    void trackUsageEvent({
      userId: user.id,
      tenantId: tenant.id,
      userEmail: user.email,
      route: '/register',
      feature: 'auth',
      action: 'register',
    });

    return NextResponse.json({
      success: true,
      message: 'Account successfully registered and authenticated.',
      user: sessionPayload,
      tenant: {
        id: tenant.id,
        name: tenant.name,
      },
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    void logError({
      route: '/api/auth/register',
      method: 'POST',
      statusCode: 500,
      message: error?.message || 'Registration error',
      stack: error?.stack,
    });
    return NextResponse.json(
      { error: error.message || 'An error occurred during account registration.' },
      { status: 500 }
    );
  }
}
