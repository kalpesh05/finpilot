import { NextResponse } from 'next/server';
import {
  getSampleEcsFleet,
  evaluateEcsOptimizations,
  calculateEcsSummary,
} from '@/lib/ecs/ecs-engine';

export async function GET() {
  try {
    const fleet = getSampleEcsFleet();
    const servicesWithOptimizations = fleet.map((s) => ({
      ...s,
      optimization: evaluateEcsOptimizations(s),
    }));
    const summary = calculateEcsSummary(fleet);

    return NextResponse.json({
      success: true,
      services: servicesWithOptimizations,
      summary,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
