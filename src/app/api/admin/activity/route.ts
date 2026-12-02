import { NextResponse } from 'next/server';
import { getUserActivities, recordAdminUserActivity } from '@/lib/admin/admin-engine';
import { getCurrentSession, isPlatformSuperadmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isPlatformSuperadmin(session)) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    if (!isPlatformSuperadmin(session)) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userEmail = searchParams.get('userEmail') || undefined;
    const category = searchParams.get('category') || undefined;
    const query = searchParams.get('query') || undefined;
    const format = searchParams.get('format') || 'json';

    const activities = getUserActivities({ userEmail, category, query });

    if (format === 'csv') {
      const headers = ['Timestamp', 'Actor Name', 'Actor Email', 'Action', 'Category', 'Resource', 'Status', 'IP Address', 'Details'];
      const rows = activities.map((a) => [
        `"${a.timestamp}"`,
        `"${a.actorName.replace(/"/g, '""')}"`,
        `"${a.actorEmail}"`,
        `"${a.action}"`,
        `"${a.actionCategory}"`,
        `"${a.resource.replace(/"/g, '""')}"`,
        `"${a.status}"`,
        `"${a.ipAddress.replace(/"/g, '""')}"`,
        `"${(a.details || '').replace(/"/g, '""')}"`,
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="finpilot-user-activity-audit-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      totalCount: activities.length,
      activities,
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

    if (!isPlatformSuperadmin(session)) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const item = recordAdminUserActivity({
      actorEmail: body.actorEmail || session.email,
      actorName: body.actorName || session.name || session.email.split('@')[0],
      action: body.action || 'CUSTOM_USER_ACTION',
      actionCategory: body.actionCategory || 'settings',
      resource: body.resource || 'Generic Resource',
      status: body.status || 'SUCCESS',
      ipAddress: body.ipAddress || '127.0.0.1 (Web-App)',
      details: body.details,
    });

    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
