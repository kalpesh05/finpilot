import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    let channels = await db.webhookConfig.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    });

    // Seed defaults if empty
    if (channels.length === 0) {
      await db.webhookConfig.createMany({
        data: [
          {
            tenantId: tenant.id,
            name: 'DevOps Primary Slack',
            type: 'slack',
            webhookUrl: 'https://hooks.slack.com/services/MOCK/DEV/ALERTS',
            notifyOnBudgetAlert: true,
            notifyOnSpike: true,
            notifyOnQuickWin: true,
            notifyOnSpof: true,
            notifyOnDrift: true,
          },
          {
            tenantId: tenant.id,
            name: 'SRE On-Call PagerDuty',
            type: 'pagerduty',
            webhookUrl: 'https://events.pagerduty.com/v2/enqueue',
            routingKey: 'pd-key-prod-sre-service',
            notifyOnBudgetAlert: true,
            notifyOnSpike: true,
            notifyOnQuickWin: false,
            notifyOnSpof: true,
            notifyOnDrift: false,
          },
          {
            tenantId: tenant.id,
            name: 'FinOps Discord Room',
            type: 'discord',
            webhookUrl: 'https://discord.com/api/webhooks/MOCK/FINOPS',
            notifyOnBudgetAlert: true,
            notifyOnSpike: true,
            notifyOnQuickWin: true,
            notifyOnSpof: false,
            notifyOnDrift: true,
          },
        ],
      });

      channels = await db.webhookConfig.findMany({
        where: { tenantId: tenant.id },
        orderBy: { createdAt: 'desc' },
      });
    }

    return NextResponse.json({ success: true, channels });
  } catch (error: any) {
    console.error('Error in GET /api/alerts/config:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const {
      name,
      type = 'slack',
      webhookUrl,
      routingKey,
      secretKey,
      notifyOnBudgetAlert = true,
      notifyOnSpike = true,
      notifyOnQuickWin = true,
      notifyOnSpof = true,
      notifyOnDrift = true,
    } = body;

    if (!name || !webhookUrl) {
      return NextResponse.json({ success: false, error: 'Name and Webhook URL are required.' }, { status: 400 });
    }

    const channel = await db.webhookConfig.create({
      data: {
        tenantId: tenant.id,
        name,
        type,
        webhookUrl,
        routingKey,
        secretKey,
        notifyOnBudgetAlert,
        notifyOnSpike,
        notifyOnQuickWin,
        notifyOnSpof,
        notifyOnDrift,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, channel });
  } catch (error: any) {
    console.error('Error in POST /api/alerts/config:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Channel ID is required.' }, { status: 400 });
    }

    await db.webhookConfig.deleteMany({
      where: { id, tenantId: tenant.id },
    });

    return NextResponse.json({ success: true, message: 'Channel integration deleted.' });
  } catch (error: any) {
    console.error('Error in DELETE /api/alerts/config:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
