import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { auditCloudDrift } from '@/lib/devops/drift-detector';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const audit = await auditCloudDrift(tenant.id);

    return NextResponse.json({
      success: true,
      audit,
    });
  } catch (error: any) {
    console.error('Error auditing cloud drift:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json();
    const { action, incidentId, status } = body;

    if (action === 'update_status' && incidentId) {
      await db.cloudDrift.updateMany({
        where: { id: incidentId, tenantId: tenant.id },
        data: { status: status || 'resolved' },
      });
      return NextResponse.json({ success: true, message: `Incident ${incidentId} marked as ${status}.` });
    }

    if (action === 'generate_all_imports') {
      const drifts = await db.cloudDrift.findMany({
        where: { tenantId: tenant.id, status: 'detected' },
      });

      const importScript = drifts.map((d) => {
        const cleanName = d.resourceId.replace(/[^a-zA-Z0-9_]/g, '_');
        return `terraform import ${d.resourceType}.${cleanName} ${d.resourceId}`;
      }).join('\n');

      return NextResponse.json({ success: true, importScript, count: drifts.length });
    }

    return NextResponse.json({ success: false, error: 'Invalid action.' }, { status: 400 });
  } catch (error: any) {
    console.error('Error processing drift action:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
