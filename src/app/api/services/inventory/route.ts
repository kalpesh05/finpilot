import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getAwsServiceOriginInventory } from '@/lib/aws/service-inventory';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const tenantId = tenant?.id || 'default-tenant';
    const inventory = await getAwsServiceOriginInventory(tenantId);
    return NextResponse.json({ success: true, inventory });
  } catch (error: any) {
    console.error('Error fetching AWS service inventory:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
