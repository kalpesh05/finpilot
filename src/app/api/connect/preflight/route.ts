import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { runLivePreflightProbes } from '@/lib/aws/preflight-probe';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json().catch(() => ({}));

    const {
      roleArn,
      externalId,
      accessKeyId,
      secretAccessKey,
      region = 'ap-southeast-1',
    } = body;

    const report = await runLivePreflightProbes({
      roleArn: roleArn?.trim(),
      externalId: externalId?.trim(),
      accessKeyId: accessKeyId?.trim(),
      secretAccessKey: secretAccessKey?.trim(),
      region: region?.trim(),
      tenantId: tenant.id,
    });

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error('Error in POST /api/connect/preflight:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
