import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  getHealthEventsSummary,
  getEventByArn,
  filterEvents,
} from '@/lib/health-events/health-engine';
import { SupportTier } from '@/lib/health-events/types';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveEc2Fleet } from '@/lib/aws/live-discovery';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);

    const arn = url.searchParams.get('arn');
    if (arn) {
      const event = getEventByArn(arn);
      if (!event) {
        return NextResponse.json({ success: false, error: 'Event not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, tenantId: tenant.id, event });
    }

    const tierParam = (url.searchParams.get('tier') || 'business_enterprise') as SupportTier;
    const urgency = url.searchParams.get('urgency') || undefined;
    const category = url.searchParams.get('category') || undefined;
    const service = url.searchParams.get('service') || undefined;

    let liveFleet: any[] = [];
    if (auth?.creds) {
      try {
        liveFleet = await fetchLiveEc2Fleet(auth.creds, auth.region);
      } catch (fleetErr) {
        console.warn('Health events live fleet fetch error:', fleetErr);
      }
    }

    const isLiveAws = Boolean(auth && !auth.isDemoMode);
    const customEvents = isLiveAws ? [] : undefined;

    const summary = getHealthEventsSummary(
      tierParam,
      isLiveAws ? [] : liveFleet,
      {
        accountId: auth?.accountId,
        accountName: auth?.accountName,
      },
      customEvents
    );

    let events = summary.events;
    if (urgency || category || service) {
      events = filterEvents({ urgency, category, service });
    }

    return NextResponse.json({
      success: true,
      tenantId: tenant.id,
      ...summary,
      events,
    });
  } catch (error: any) {
    console.error('Error in GET /api/health-events:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
