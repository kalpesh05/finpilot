import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getActiveAccountFootprint } from '@/lib/aws/active-footprint';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (!tenant) {
      return NextResponse.json({ success: false, error: 'Tenant not found' }, { status: 404 });
    }

    const footprint = await getActiveAccountFootprint(tenant.id);
    return NextResponse.json(footprint);
  } catch (error: any) {
    console.error('Error getting active footprint:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
