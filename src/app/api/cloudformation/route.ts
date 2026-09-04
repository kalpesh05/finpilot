import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(req: Request) {
  try {
    const templatePath = path.join(
      process.cwd(),
      'public',
      'cloudformation',
      'aws-cost-analyzer-role.template.yaml'
    );

    if (!fs.existsSync(templatePath)) {
      return NextResponse.json({ error: 'Template file not found' }, { status: 404 });
    }

    const content = fs.readFileSync(templatePath, 'utf8');

    const url = new URL(req.url);
    const isDownload = url.searchParams.get('download') === 'true';

    const headers: Record<string, string> = {
      'Content-Type': 'text/yaml; charset=utf-8',
    };

    if (isDownload) {
      headers['Content-Disposition'] = 'attachment; filename="aws-cost-analyzer-role.template.yaml"';
    }

    return new NextResponse(content, { status: 200, headers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
