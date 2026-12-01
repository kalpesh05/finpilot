import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession, hasPermission } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({
        success: true,
        branding: {
          companyName: 'FinPilot',
          primaryColor: '#3b82f6',
          reportDisclaimer:
            'Free Cloud Savings & Architecture Audit Report — Fix it with your own team, or let FinPilot fix it for you.',
        },
      });
    }

    let branding = await db.brandingConfig.findUnique({
      where: { tenantId: session.tenantId },
    });

    if (!branding) {
      branding = await db.brandingConfig.create({
        data: {
          tenantId: session.tenantId,
          companyName: 'FinPilot',
          primaryColor: '#3b82f6',
          reportDisclaimer: 'Confidential FinOps & DevOps Audit Report prepared for client infrastructure.',
        },
      });
    }

    return NextResponse.json({
      success: true,
      branding,
    });
  } catch (error: any) {
    console.error('Branding GET error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({
        success: true,
        branding: {
          companyName: 'FinPilot',
          primaryColor: '#3b82f6',
          reportDisclaimer:
            'Free Cloud Savings & Architecture Audit Report — Fix it with your own team, or let FinPilot fix it for you.',
        },
      });
    }

    if (!hasPermission(session.role, 'manage_users')) {
      return NextResponse.json(
        { error: 'Forbidden: Only Admins can modify agency branding and white-label settings.' },
        { status: 403 }
      );
    }

    const { companyName, logoUrl, primaryColor, supportEmail, reportDisclaimer } = await req.json();

    const branding = await db.brandingConfig.upsert({
      where: { tenantId: session.tenantId },
      update: {
        companyName: companyName || 'FinPilot',
        logoUrl: logoUrl || null,
        primaryColor: primaryColor || '#3b82f6',
        supportEmail: supportEmail || null,
        reportDisclaimer: reportDisclaimer || 'Confidential FinOps & DevOps Audit Report prepared for client infrastructure.',
      },
      create: {
        tenantId: session.tenantId,
        companyName: companyName || 'FinPilot',
        logoUrl: logoUrl || null,
        primaryColor: primaryColor || '#3b82f6',
        supportEmail: supportEmail || null,
        reportDisclaimer: reportDisclaimer || 'Confidential FinOps & DevOps Audit Report prepared for client infrastructure.',
      },
    });

    // Also update tenant name if provided
    if (companyName) {
      await db.tenant.update({
        where: { id: session.tenantId },
        data: { name: companyName },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Branding and White-Label configuration updated successfully',
      branding,
    });
  } catch (error: any) {
    console.error('Branding POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
