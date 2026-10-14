import { NextRequest, NextResponse } from 'next/server';
import {
  recordServerTelemetry,
  getFleetWasteSummary,
  ServerTelemetryPayload,
} from '@/lib/agent/analyzer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const summary = getFleetWasteSummary();
    return NextResponse.json({
      success: true,
      summary,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: ServerTelemetryPayload = await req.json();

    if (!body.hostname || !body.cpu || !body.memory) {
      return NextResponse.json(
        { success: false, error: 'Invalid telemetry payload: hostname, cpu, and memory are required' },
        { status: 400 }
      );
    }

    if (body.token && !/^[a-zA-Z0-9_-]{4,128}$/.test(body.token)) {
      return NextResponse.json(
        { success: false, error: 'Invalid agent token format' },
        { status: 401 }
      );
    }

    recordServerTelemetry(body);

    return NextResponse.json({
      success: true,
      message: `Telemetry recorded for host ${body.hostname}`,
      receivedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
