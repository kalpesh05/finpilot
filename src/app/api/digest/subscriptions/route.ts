import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();

    let schedule = await db.digestSchedule.findFirst({
      where: { tenantId: tenant.id },
    });

    if (!schedule) {
      schedule = await db.digestSchedule.create({
        data: {
          tenantId: tenant.id,
          frequency: 'weekly',
          dayOfWeek: 'monday',
          timeOfDay: '09:00',
          recipients: 'cto@company.internal,devops-lead@company.internal',
          channelType: 'slack_and_email',
          includeK8s: true,
          includeDrift: true,
          includeResilience: true,
          isActive: true,
        },
      });
    }

    const deliveryLogs = await db.digestDeliveryLog.findMany({
      where: { tenantId: tenant.id },
      orderBy: { dispatchedAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({
      success: true,
      schedule,
      deliveryLogs,
    });
  } catch (error: any) {
    console.error('Error in GET /api/digest/subscriptions:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();

    let schedule = await db.digestSchedule.findFirst({
      where: { tenantId: tenant.id },
    });

    if (schedule) {
      schedule = await db.digestSchedule.update({
        where: { id: schedule.id },
        data: {
          frequency: body.frequency || schedule.frequency,
          dayOfWeek: body.dayOfWeek || schedule.dayOfWeek,
          timeOfDay: body.timeOfDay || schedule.timeOfDay,
          recipients: body.recipients !== undefined ? body.recipients : schedule.recipients,
          channelType: body.channelType || schedule.channelType,
          includeK8s: body.includeK8s !== undefined ? Boolean(body.includeK8s) : schedule.includeK8s,
          includeDrift: body.includeDrift !== undefined ? Boolean(body.includeDrift) : schedule.includeDrift,
          includeResilience: body.includeResilience !== undefined ? Boolean(body.includeResilience) : schedule.includeResilience,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : schedule.isActive,
        },
      });
    } else {
      schedule = await db.digestSchedule.create({
        data: {
          tenantId: tenant.id,
          frequency: body.frequency || 'weekly',
          dayOfWeek: body.dayOfWeek || 'monday',
          timeOfDay: body.timeOfDay || '09:00',
          recipients: body.recipients || 'cto@company.internal',
          channelType: body.channelType || 'slack_and_email',
          includeK8s: body.includeK8s !== undefined ? Boolean(body.includeK8s) : true,
          includeDrift: body.includeDrift !== undefined ? Boolean(body.includeDrift) : true,
          includeResilience: body.includeResilience !== undefined ? Boolean(body.includeResilience) : true,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      schedule,
    });
  } catch (error: any) {
    console.error('Error in POST /api/digest/subscriptions:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
