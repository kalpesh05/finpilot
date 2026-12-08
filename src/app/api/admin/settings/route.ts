import { NextResponse } from 'next/server';
import { getCurrentSession, isPlatformSuperadmin } from '@/lib/auth';
import { getPlatformConfig, setPlatformSetting } from '@/lib/platform-settings';
import { recordAdminUserActivity } from '@/lib/admin/admin-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isPlatformSuperadmin(session)) {
    return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
  }

  const config = await getPlatformConfig();
  return NextResponse.json({ success: true, ...config });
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

    const body = await req.json().catch(() => ({}));

    if (typeof body?.pricingEnabled === 'boolean') {
      await setPlatformSetting('pricing_enabled', body.pricingEnabled ? 'true' : 'false', {
        description: 'Controls whether paid pricing tiers are shown on /landing and assigned on signup.',
        updatedBy: session.email,
      });

      recordAdminUserActivity({
        actorEmail: session.email,
        actorName: session.name || session.email,
        action: body.pricingEnabled ? 'PRICING_ENABLED' : 'PRICING_DISABLED_FREE_BETA',
        actionCategory: 'settings',
        resource: 'PlatformSetting: pricing_enabled',
        status: 'SUCCESS',
        ipAddress: 'Admin Console',
        details: `Pricing mode switched to ${body.pricingEnabled ? 'PAID_TIERS' : 'FREE_OPEN_BETA'}`,
      });
    }

    if (typeof body?.freeBetaMessage === 'string' && body.freeBetaMessage.trim()) {
      await setPlatformSetting('free_beta_message', body.freeBetaMessage.trim().slice(0, 200), {
        description: 'Headline shown on /landing when pricing_enabled is false.',
        updatedBy: session.email,
      });
    }

    const updated = await getPlatformConfig();
    return NextResponse.json({ success: true, ...updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update platform settings.' },
      { status: 500 }
    );
  }
}
