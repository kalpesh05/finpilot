import { NextResponse } from 'next/server';
import {
  analyzeDdlSafety,
  analyzeDeadlockLog,
  triageProcesslist,
  DDL_PRESETS,
  DEADLOCK_PRESETS,
  PROCESSLIST_PRESETS,
} from '@/lib/rds-mysql/mysql-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    ddlPresets: DDL_PRESETS,
    deadlockPresets: DEADLOCK_PRESETS,
    processlistPresets: PROCESSLIST_PRESETS,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'analyze_ddl') {
      const sql = body.sql || DDL_PRESETS[0].sql;
      const sizeGb = Number(body.tableSizeGb) || 50;
      const assessment = analyzeDdlSafety(sql, sizeGb);
      return NextResponse.json({ success: true, assessment });
    }

    if (action === 'analyze_deadlock') {
      const rawLog = body.log || DEADLOCK_PRESETS[0].logText;
      const analysis = analyzeDeadlockLog(rawLog);
      return NextResponse.json({ success: true, analysis });
    }

    if (action === 'analyze_processlist') {
      const presetId = body.presetId || 'metadata-lock-cascade';
      const preset = PROCESSLIST_PRESETS.find((p) => p.id === presetId) || PROCESSLIST_PRESETS[0];
      const triage = triageProcesslist(preset.entries);
      return NextResponse.json({ success: true, triage, entries: preset.entries });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    console.error('Error in /api/rds-mysql/tools:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
