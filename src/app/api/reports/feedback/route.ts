import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOptionalSession } from '@/lib/auth';
import { trackUsageEvent } from '@/lib/telemetry';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getOptionalSession();
    const body = await req.json().catch(() => ({}));

    const rating = body?.rating === 'not_useful' ? 'not_useful' : body?.rating === 'useful' ? 'useful' : null;
    if (!rating) {
      return NextResponse.json({ error: 'Invalid rating. Must be useful or not_useful.' }, { status: 400 });
    }

    const comment = typeof body?.comment === 'string' ? body.comment.trim().slice(0, 1000) : null;
    const contactEmail =
      typeof body?.contactEmail === 'string' && body.contactEmail.includes('@')
        ? body.contactEmail.toLowerCase().trim().slice(0, 200)
        : null;
    const billingSourceStatus =
      typeof body?.billingSourceStatus === 'string' ? body.billingSourceStatus.slice(0, 50) : null;

    const feedback = await db.reportFeedback.create({
      data: {
        userId: session?.userId || null,
        tenantId: session?.tenantId || null,
        userEmail: session?.email || null,
        contactEmail: contactEmail || session?.email || null,
        rating,
        comment: comment || null,
        billingSourceStatus,
      },
    });

    void trackUsageEvent({
      userId: session?.userId,
      tenantId: session?.tenantId,
      userEmail: session?.email || contactEmail,
      route: '/reports',
      feature: 'reports_feedback',
      action: rating,
      metadata: {
        hasComment: Boolean(comment),
        hasContactEmail: Boolean(contactEmail || session?.email),
        billingSourceStatus,
      },
    });

    return NextResponse.json({ success: true, id: feedback.id });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save feedback.' },
      { status: 500 }
    );
  }
}
