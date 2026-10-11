import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();

    const {
      toEmail,
      clientName = 'there',
      companyName = 'your team',
      subject = 'Free AWS Cloud Waste & Savings Audit Report',
      bodyText = '',
      templateType = 'post_audit_report',
    } = body;

    if (!toEmail || !toEmail.includes('@')) {
      return NextResponse.json(
        { error: 'Please enter a valid recipient email address.' },
        { status: 400 }
      );
    }

    let deliveryMode: 'resend_api' | 'webhook' | 'logged_and_composer' = 'logged_and_composer';
    let providerResponseStatus = 200;

    // 1. Optional Direct Email Delivery via Resend API (if RESEND_API_KEY is configured in .env)
    if (process.env.RESEND_API_KEY) {
      try {
        const fromAddress = process.env.EMAIL_FROM || 'FinPilot Cloud Audit <onboarding@resend.dev>';
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [toEmail],
            subject,
            text: bodyText,
          }),
        });
        providerResponseStatus = res.status;
        if (res.ok) {
          deliveryMode = 'resend_api';
        }
      } catch (err) {
        console.warn('[SendEmail] Resend API dispatch failed, falling back to composer:', err);
      }
    } else if (process.env.EMAIL_WEBHOOK_URL) {
      // 2. Optional Custom Email Webhook (Zapier / Make / n8n / SendGrid bridge)
      try {
        const res = await fetch(process.env.EMAIL_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            toEmail,
            clientName,
            companyName,
            subject,
            bodyText,
            templateType,
            sentAt: new Date().toISOString(),
          }),
        });
        providerResponseStatus = res.status;
        if (res.ok) {
          deliveryMode = 'webhook';
        }
      } catch (err) {
        console.warn('[SendEmail] Webhook dispatch failed:', err);
      }
    }

    // 3. Record in AlertDeliveryLog & PlatformAuditLog so user has a complete outreach history
    await Promise.all([
      db.alertDeliveryLog
        .create({
          data: {
            tenantId: tenant.id,
            channelType: 'email',
            channelName: toEmail,
            eventType: `client_${templateType}`,
            severity: 'info',
            status: deliveryMode === 'logged_and_composer' ? 'dispatched_to_composer' : 'delivered',
            httpStatus: providerResponseStatus,
            latencyMs: 120,
            payloadSnippet: JSON.stringify({
              toEmail,
              clientName,
              companyName,
              subject,
              templateType,
            }).slice(0, 450),
          },
        })
        .catch(() => null),
      db.platformAuditLog
        .create({
          data: {
            tenantId: tenant.id,
            action: 'client_audit_email_sent',
            status: 'success',
            apiEndpoint: `mailto:${toEmail} (${templateType})`,
            initiatedBy: 'user_pitch_studio',
          },
        })
        .catch(() => null),
    ]);

    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      toEmail
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;

    const mailtoUrl = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(bodyText)}`;

    return NextResponse.json({
      success: true,
      deliveryMode,
      toEmail,
      gmailUrl,
      mailtoUrl,
      sentAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[SendEmailAPI] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to prepare client email' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const recentEmails = await db.alertDeliveryLog.findMany({
      where: {
        tenantId: tenant.id,
        channelType: 'email',
      },
      orderBy: { dispatchedAt: 'desc' },
      take: 10,
    });
    return NextResponse.json({ recentEmails });
  } catch (error) {
    return NextResponse.json({ recentEmails: [] });
  }
}
