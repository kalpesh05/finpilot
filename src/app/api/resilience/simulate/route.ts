import { NextResponse } from 'next/server';
import { simulateChaosOutage } from '@/lib/devops/resilience-engine';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { failureType = 'az_loss', targetAz = 'ap-southeast-1a', hourlyRevenueLossUsd = 4000 } = body;

    const result = simulateChaosOutage({
      failureType,
      targetAz,
      hourlyRevenueLossUsd,
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error('Error simulating chaos outage:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
