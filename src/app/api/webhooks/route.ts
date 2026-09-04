import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { sendSlackNotification } from '@/lib/slack';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const webhooks = await db.webhookConfig.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ webhooks });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { name, webhookUrl, action = 'save' } = await req.json();

    if (!webhookUrl || !webhookUrl.startsWith('https://hooks.slack.com/')) {
      return NextResponse.json(
        { error: 'Valid Slack Incoming Webhook URL is required (https://hooks.slack.com/...)' },
        { status: 400 }
      );
    }

    const tenant = await getOrCreateDefaultTenant();

    if (action === 'test') {
      await sendSlackNotification(webhookUrl, {
        title: 'Test Notification Received',
        summary: 'Your Slack integration with **AWS Manager** has been successfully verified! You will receive proactive budget alerts, cost spikes, and DevOps recommendations here.',
        severity: 'info',
        fields: [
          { label: 'Environment', value: 'Production' },
          { label: 'Platform Status', value: 'Active & Monitoring' },
        ],
        ctaUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        ctaText: 'View Live Dashboard',
      });

      return NextResponse.json({ success: true, message: 'Test message delivered to Slack successfully!' });
    }

    const webhook = await db.webhookConfig.create({
      data: {
        tenantId: tenant.id,
        name: name || 'FinOps Slack Channel',
        webhookUrl,
        type: 'slack',
      },
    });

    return NextResponse.json({ success: true, webhook });
  } catch (error: any) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process webhook request' }, { status: 500 });
  }
}
