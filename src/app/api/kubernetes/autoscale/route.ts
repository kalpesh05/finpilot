import { NextResponse } from 'next/server';
import {
  getClusterAutoscaleReport,
  simulateAutoscaling,
  getProductionWorkloadProfiles,
  AutoscaleSimulationParams,
} from '@/lib/kubernetes/autoscale-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const report = getClusterAutoscaleReport();
    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error: any) {
    console.error('Error in GET /api/kubernetes/autoscale:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const params: AutoscaleSimulationParams = {
      trafficMultiplier: Number(body.trafficMultiplier) || 1.0,
      spotPercentage: Math.max(0, Math.min(100, Number(body.spotPercentage) ?? 70)),
      enableOffPeakScaleDown: Boolean(body.enableOffPeakScaleDown),
      targetCpuUtilization: Math.max(40, Math.min(95, Number(body.targetCpuUtilization) || 75)),
    };

    const workloads = getProductionWorkloadProfiles();
    const simulation = simulateAutoscaling(params, workloads);

    return NextResponse.json({
      success: true,
      simulation,
    });
  } catch (error: any) {
    console.error('Error in POST /api/kubernetes/autoscale:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
