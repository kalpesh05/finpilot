import { NextResponse } from 'next/server';
import {
  getSampleElastiCacheFleet,
  evaluateClusterOptimizations,
  calculateElastiCacheSummary,
} from '@/lib/elasticache/elasticache-engine';

export async function GET() {
  try {
    const fleet = getSampleElastiCacheFleet();
    const clustersWithOptimizations = fleet.map((c) => ({
      ...c,
      optimization: evaluateClusterOptimizations(c),
    }));
    const summary = calculateElastiCacheSummary(fleet);

    return NextResponse.json({
      success: true,
      clusters: clustersWithOptimizations,
      summary,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
