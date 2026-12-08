import { NextResponse } from 'next/server';
import { getOptionalSession } from '@/lib/auth';
import { trackUsageEvent, logError } from '@/lib/telemetry';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await getOptionalSession();
    const body = await req.json().catch(() => ({}));
    const type = body?.type === 'error' ? 'error' : 'usage';

    if (type === 'error') {
      void logError({
        userId: session?.userId,
        tenantId: session?.tenantId,
        userEmail: session?.email,
        route: String(body?.route || '/unknown'),
        method: 'CLIENT',
        statusCode: Number(body?.statusCode || 500),
        message: String(body?.message || 'Client error'),
        stack: body?.stack ? String(body.stack) : undefined,
      });
    } else if (body?.route) {
      void trackUsageEvent({
        userId: session?.userId,
        tenantId: session?.tenantId,
        userEmail: session?.email,
        route: String(body.route),
        feature: String(body.feature || body.route),
        action: String(body.action || 'page_view'),
        metadata: body?.metadata && typeof body.metadata === 'object' ? body.metadata : undefined,
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
