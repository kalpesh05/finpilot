import { NextResponse } from 'next/server';
import {
  getUserDirectoryAndMetrics,
  toggleAdminUserStatus,
  updateAdminUserRole,
} from '@/lib/admin/admin-engine';
import { getCurrentSession, hasPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!hasPermission(session.role, 'manage_users')) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const data = await getUserDirectoryAndMetrics();
    return NextResponse.json({
      success: true,
      users: data.users,
      metrics: data.metrics,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!hasPermission(session.role, 'manage_users')) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { action, userId, isActive, role } = await req.json();

    if (action === 'toggle_status') {
      if (!userId || typeof isActive !== 'boolean') {
        return NextResponse.json({ error: 'userId and isActive boolean are required' }, { status: 400 });
      }
      await toggleAdminUserStatus(userId, isActive);
      return NextResponse.json({ success: true, message: `User status changed to ${isActive ? 'active' : 'suspended'}` });
    }

    if (action === 'update_role') {
      if (!userId || !['admin', 'finops_lead', 'viewer'].includes(role)) {
        return NextResponse.json({ error: 'Valid userId and role (admin, finops_lead, viewer) are required' }, { status: 400 });
      }
      await updateAdminUserRole(userId, role);
      return NextResponse.json({ success: true, message: `User role updated to ${role}` });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
