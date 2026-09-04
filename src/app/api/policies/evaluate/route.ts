import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { evaluateTenantPolicies, evaluateCustomRego } from '@/lib/governance/policy-engine';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const body = await req.json().catch(() => ({}));

    // Sandbox mode: evaluate arbitrary Rego against input JSON
    if (body.sandboxMode) {
      const { regoCode, inputJson } = body;
      if (!regoCode || !inputJson) {
        return NextResponse.json({ success: false, error: 'regoCode and inputJson are required for sandbox' }, { status: 400 });
      }

      const result = evaluateCustomRego(regoCode, inputJson);
      return NextResponse.json({
        success: true,
        result,
      });
    }

    // Full tenant infrastructure evaluation
    const summary = await evaluateTenantPolicies(tenant.id);
    return NextResponse.json({
      success: true,
      summary,
    });
  } catch (error: any) {
    console.error('Error in POST /api/policies/evaluate:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
