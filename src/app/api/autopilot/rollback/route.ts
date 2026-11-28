import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import {
  listTenantRollbackRecords,
  executeAutopilotRollback,
  runCanaryHealthProbe,
} from '@/lib/autopilot/rollback-engine';

export async function GET(request: NextRequest) {
  try {
    const tenant = await db.tenant.findFirst();
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const records = await listTenantRollbackRecords(tenant.id);
    return NextResponse.json({
      success: true,
      guaranteePolicy: 'FinPilot 30-Day Zero-Risk Rollback Guarantee',
      activeRecordsCount: records.filter((r) => r.canRollback).length,
      records,
    });
  } catch (err: any) {
    console.error('Failed to list rollback records:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenant = await db.tenant.findFirst();
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const { recordId, reason, action = 'rollback' } = body;

    if (!recordId) {
      return NextResponse.json({ error: 'recordId is required' }, { status: 400 });
    }

    const auth = await getTenantAwsAuth(tenant.id);

    if (action === 'canary_check') {
      const probeResult = await runCanaryHealthProbe({
        tenantId: tenant.id,
        recordId,
        auth,
      });
      return NextResponse.json(probeResult);
    }

    const rollbackResult = await executeAutopilotRollback({
      tenantId: tenant.id,
      recordId,
      reason: reason || 'Manual 1-click user rollback from FinPilot console',
      auth,
    });

    return NextResponse.json(rollbackResult);
  } catch (err: any) {
    console.error('Rollback request failed:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
