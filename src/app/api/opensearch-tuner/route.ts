import { NextResponse } from 'next/server';
import {
  getSampleOpenSearchFleet,
  evaluateOpenSearchOptimizations,
  calculateOpenSearchSummary,
} from '@/lib/opensearch/opensearch-engine';

export async function GET() {
  try {
    const fleet = getSampleOpenSearchFleet();
    const domainsWithOptimizations = fleet.map((d) => ({
      ...d,
      optimization: evaluateOpenSearchOptimizations(d),
    }));
    const summary = calculateOpenSearchSummary(fleet);

    return NextResponse.json({
      success: true,
      domains: domainsWithOptimizations,
      summary,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
