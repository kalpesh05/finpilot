import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  compileExecutiveDigestData,
  generateSlackDigestPayload,
  generateHtmlEmailDigest,
  generateMarkdownDigest,
  dispatchExecutiveDigest,
} from '@/lib/reports/digest-generator';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const data = await compileExecutiveDigestData(tenant.id);

    const slackPayload = generateSlackDigestPayload(data);
    const htmlEmail = generateHtmlEmailDigest(data);
    const markdownReport = generateMarkdownDigest(data);

    return NextResponse.json({
      success: true,
      data,
      formats: {
        slack: slackPayload,
        htmlEmail,
        markdown: markdownReport,
      },
    });
  } catch (error: any) {
    console.error('Error in GET /api/digest:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json().catch(() => ({}));

    const result = await dispatchExecutiveDigest(tenant.id, {
      channelType: body.channelType,
      recipients: body.recipients,
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error('Error in POST /api/digest:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
