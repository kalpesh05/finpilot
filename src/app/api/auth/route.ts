import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { createSessionToken, verifyPassword, UserRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { email, password, switchUserId } = await req.json();

    let targetUser;

    // Fast switch in dev/local team environment
    if (switchUserId) {
      targetUser = await db.user.findUnique({
        where: { id: switchUserId },
      });
    } else if (email) {
      targetUser = await db.user.findUnique({
        where: { email },
      });

      if (targetUser?.passwordHash && password) {
        const isValid = verifyPassword(password, targetUser.passwordHash);
        if (!isValid) {
          return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
        }
      }
    }

    if (!targetUser || !targetUser.isActive) {
      return NextResponse.json({ error: 'User not found or inactive' }, { status: 404 });
    }

    const sessionPayload = {
      userId: targetUser.id,
      email: targetUser.email,
      name: targetUser.name || targetUser.email.split('@')[0],
      role: (targetUser.role as UserRole) || 'viewer',
      tenantId: targetUser.tenantId,
    };

    const token = createSessionToken(sessionPayload);

    cookies().set('aws_manager_session', token, {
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
  cookies().delete('aws_manager_session');
  return NextResponse.json({ success: true, message: 'Logged out successfully' });
}
