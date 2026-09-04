import { NextResponse } from 'next/server';
import { diagnoseCiLog } from '@/lib/devops/ci-troubleshooter';
import { generatePipeline } from '@/lib/devops/pipeline-generator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'diagnose') {
      const { logContent } = body;
      if (!logContent) {
        return NextResponse.json({ error: 'logContent is required for diagnosis' }, { status: 400 });
      }

      const issues = diagnoseCiLog(logContent);
      return NextResponse.json({
        success: true,
        issues,
      });
    }

    if (action === 'generate') {
      const { platform = 'jenkins', appStack = 'node', targetAws = 'ecs_fargate', includeFinOpsGuardrail = true, includeSlackAlerts = true } = body;

      const pipeline = generatePipeline({
        platform,
        appStack,
        targetAws,
        includeFinOpsGuardrail,
        includeSlackAlerts,
      });

      return NextResponse.json({
        success: true,
        pipeline,
      });
    }

    return NextResponse.json({ error: 'Invalid action. Supported: diagnose, generate' }, { status: 400 });
  } catch (error: any) {
    console.error('CI/CD API error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
