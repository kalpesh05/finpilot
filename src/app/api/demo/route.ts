import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { seedDemoDataset } from '@/lib/aws/mock-provider';

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    await seedDemoDataset(tenant.id);

    // If submitted via standard HTML form POST, redirect back to home
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/x-www-form-urlencoded')) {
      return NextResponse.redirect(new URL('/', req.url));
    }

    return NextResponse.json({
      success: true,
      message: 'Demo dataset successfully loaded for instant preview.',
    });
  } catch (error: any) {
    console.error('Error in /api/demo:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
