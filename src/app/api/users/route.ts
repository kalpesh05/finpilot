import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession, hasPermission, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    const users = await db.user.findMany({
      where: { tenantId: session.tenantId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      currentUser: session,
      users,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    // Verify Admin permission
    if (!hasPermission(session.role, 'manage_users')) {
      return NextResponse.json(
        { error: 'Forbidden: Only Admins can manage team members and roles.' },
        { status: 403 }
      );
    }

    const { action, email, name, role = 'viewer', userId, isActive } = await req.json();

    if (action === 'invite') {
      if (!email || !email.includes('@')) {
        return NextResponse.json({ error: 'Valid email address is required' }, { status: 400 });
      }

      // Check if user already exists
      const existing = await db.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json({ error: 'User with this email already exists' }, { status: 400 });
      }

      const tempPassword = 'ChangeMe123!';
      const newUser = await db.user.create({
        data: {
          tenantId: session.tenantId,
          email,
          name: name || email.split('@')[0],
          role,
          passwordHash: hashPassword(tempPassword),
          isActive: true,
        },
      });

      return NextResponse.json({
        success: true,
        message: `Team member ${email} added with role: ${role}`,
        user: { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role },
      });
    }

    if (action === 'update_role') {
      if (!userId || !role) {
        return NextResponse.json({ error: 'userId and role are required' }, { status: 400 });
      }

      await db.user.update({
        where: { id: userId },
        data: { role },
      });

      return NextResponse.json({ success: true, message: 'Role updated successfully' });
    }

    if (action === 'toggle_active') {
      if (!userId) {
        return NextResponse.json({ error: 'userId is required' }, { status: 400 });
      }

      await db.user.update({
        where: { id: userId },
        data: { isActive: !!isActive },
      });

      return NextResponse.json({ success: true, message: 'User status updated' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('User management error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
