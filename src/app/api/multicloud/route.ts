import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { getCrossCloudSummary } from '@/lib/providers/multicloud-manager';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }
    const summary = await getCrossCloudSummary(session.tenantId);

    return NextResponse.json({
      success: true,
      summary,
    });
  } catch (error: any) {
    console.error('MultiCloud API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
