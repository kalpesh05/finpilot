import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getAdminConsoleSummary } from '@/lib/admin/admin-engine';
import { getCurrentSession, hasPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Session required' }, { status: 401 });
    }

    if (!hasPermission(session.role, 'manage_users')) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Superadmin privileges required to view admin telemetry and user activity.' },
        { status: 403 }
      );
    }

    const tenant = await getOrCreateDefaultTenant();
    const summary = await getAdminConsoleSummary();

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
    });
  } catch (error: any) {
    console.error('Error in GET /api/admin:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
