import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { buildArchitectureTopology } from '@/lib/aws/topology-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized: Session required' }, { status: 401 });
    }

    // Query cost snapshots to compute actual service costs
    const records = await db.costDailySnapshot.findMany({
      where: { tenantId: session.tenantId },
      select: {
        serviceName: true,
        amountUsd: true,
      },
    });

    const serviceCostMap: Record<string, number> = {};

    records.forEach((r) => {
      let key = 'Other';
      const name = r.serviceName.toLowerCase();
      if (name.includes('ec2') || name.includes('elastic compute')) key = 'EC2';
      else if (name.includes('rds') || name.includes('relational database')) key = 'RDS';
      else if (name.includes('s3') || name.includes('simple storage')) key = 'S3';
      else if (name.includes('cloudfront')) key = 'CloudFront';
      else if (name.includes('route 53') || name.includes('route53')) key = 'Route 53';
      else if (name.includes('vpc') || name.includes('nat gateway')) key = 'VPC';
      else if (name.includes('lambda')) key = 'Lambda';
      else if (name.includes('ebs')) key = 'EBS';

      serviceCostMap[key] = (serviceCostMap[key] || 0) + r.amountUsd;
    });

    // Round values
    Object.keys(serviceCostMap).forEach((k) => {
      serviceCostMap[k] = Math.round(serviceCostMap[k] * 100) / 100;
    });

    const topology = buildArchitectureTopology(serviceCostMap);

    return NextResponse.json({
      success: true,
      topology,
    });
  } catch (error: any) {
    console.error('Topology API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
