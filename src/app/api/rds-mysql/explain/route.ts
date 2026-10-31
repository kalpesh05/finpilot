import { NextResponse } from 'next/server';
import { analyzeMysqlQuery, getRecommendedParameters } from '@/lib/rds-mysql/mysql-engine';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const query = body.query;

    if (!query || typeof query !== 'string' || !query.trim()) {
      return NextResponse.json(
        { success: false, error: 'SQL query string is required' },
        { status: 400 }
      );
    }

    const analysis = analyzeMysqlQuery(query);

    return NextResponse.json({
      success: true,
      analysis,
    });
  } catch (error: any) {
    console.error('Error in POST /api/rds-mysql/explain:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to analyze query' },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const ramGb = parseInt(url.searchParams.get('ramGb') || '32', 10);
    const isAurora = url.searchParams.get('isAurora') !== 'false';

    const parameters = getRecommendedParameters(isNaN(ramGb) ? 32 : ramGb, isAurora);

    return NextResponse.json({
      success: true,
      ramGb,
      isAurora,
      parameters,
    });
  } catch (error: any) {
    console.error('Error in GET /api/rds-mysql/explain:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to calculate parameters' },
      { status: 500 }
    );
  }
}
