import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { createSessionToken, verifyPassword, getOptionalSession, SESSION_COOKIE_NAME, UserRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }

    const tenant = await db.tenant.findUnique({
      where: { id: session.tenantId },
      select: { id: true, name: true },
    });

    return NextResponse.json({
      authenticated: true,
      user: {
        ...session,
        organizationName: tenant?.name || 'My Organization',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { email, password, switchUserId, demoMode } = await req.json();

    if (demoMode) {
      let demoTenant = await db.tenant
        .findFirst({
          where: { name: 'Demo Organization' },
        })
        .catch(() => null);

      if (!demoTenant) {
        demoTenant = (await db.tenant
          .create({
            data: { name: 'Demo Organization' },
          })
          .catch(() => null)) || ({ id: 'demo-tenant-id', name: 'Demo Organization' } as any);
      }

      const demoTenantId = demoTenant?.id || 'demo-tenant-id';

      let demoUser = await db.user
        .findFirst({
          where: { email: 'demo@finpilot.io' },
        })
        .catch(() => null);

      if (!demoUser) {
        demoUser = (await db.user
          .create({
            data: {
              email: 'demo@finpilot.io',
              name: 'Demo Architect',
              role: 'owner',
              tenantId: demoTenantId,
              isActive: true,
            },
          })
          .catch(() => null)) || ({
          id: 'demo-user-id',
          email: 'demo@finpilot.io',
          name: 'Demo Architect',
          role: 'owner',
          tenantId: demoTenantId,
          isActive: true,
        } as any);
      }

      const demoUserId = demoUser?.id || 'demo-user-id';
      const demoUserEmail = demoUser?.email || 'demo@finpilot.io';
      const demoUserName = demoUser?.name || 'Demo Architect';
      const demoUserRole: UserRole = (demoUser?.role as UserRole) || 'owner';

      const sessionPayload = {
        userId: demoUserId,
        email: demoUserEmail,
        name: demoUserName,
        role: demoUserRole,
        tenantId: demoTenantId,
      };

      const token = createSessionToken(sessionPayload);

      cookies().set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 30 * 24 * 3600,
      });

      return NextResponse.json({
        success: true,
        user: sessionPayload,
      });
    }

    let targetUser;

    // Fast switch ONLY permitted in local development mode
    if (switchUserId && process.env.NODE_ENV !== 'production') {
      targetUser = await db.user.findUnique({
        where: { id: switchUserId },
      });
    } else if (email) {
      const normalizedEmail = email.toLowerCase().trim();
      targetUser = await db.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (!targetUser) {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }

      if (!password || typeof password !== 'string') {
        return NextResponse.json({ error: 'Password is required to authenticate.' }, { status: 400 });
      }

      // If user has a password hash, strictly verify it
      if (targetUser.passwordHash) {
        const isValid = verifyPassword(password, targetUser.passwordHash);
        if (!isValid) {
          return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
        }
      } else {
        // Legacy user without password hash cannot authenticate without setting one
        return NextResponse.json({ error: 'Account requires password reset. Please contact support.' }, { status: 401 });
      }
    } else {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    if (!targetUser || !targetUser.isActive) {
      return NextResponse.json({ error: 'User not found or account is deactivated.' }, { status: 403 });
    }

    const sessionPayload = {
      userId: targetUser.id,
      email: targetUser.email,
      name: targetUser.name || targetUser.email.split('@')[0],
      role: (targetUser.role as UserRole) || 'viewer',
      tenantId: targetUser.tenantId,
    };

    const token = createSessionToken(sessionPayload);

    cookies().set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 3600, // 30 days
    });

    return NextResponse.json({
      success: true,
      user: sessionPayload,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE() {
  cookies().delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ success: true, message: 'Logged out successfully' });
}
