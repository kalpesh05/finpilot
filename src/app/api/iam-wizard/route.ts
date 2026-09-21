import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  IAM_TIER_DEFINITIONS,
  PermissionTier,
  generateExternalId,
  generateCloudFormationConsoleUrl,
  generateCloudFormationTemplate,
  generateTerraformRoleConfig,
  verifyPermissionForAction,
  FINPILOT_AWS_ACCOUNT_ID,
  DEFAULT_ROLE_NAME,
} from '@/lib/aws/iam-wizard';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const externalId = generateExternalId(tenant.id);

    const activeConn = await db.awsConnection.findFirst({
      where: { tenantId: tenant.id, isDefault: true },
    });

    const fallbackConn = activeConn || (await db.awsConnection.findFirst({
      where: { tenantId: tenant.id },
    }));

    // In demo mode or initial setup, default to SAFE_QUICK_WINS tier
    const currentTier: PermissionTier = 'SAFE_QUICK_WINS';

    const cfnTemplate = generateCloudFormationTemplate(externalId, currentTier);
    const cfnConsoleUrl = generateCloudFormationConsoleUrl(externalId, currentTier);
    const terraformConfig = generateTerraformRoleConfig(externalId, currentTier);

    return NextResponse.json({
      connectedAccount: {
        id: fallbackConn?.id || 'demo-conn',
        accountName: fallbackConn?.accountName || 'Production AWS Hub',
        awsAccountId: fallbackConn?.awsAccountId || '123456789012',
        roleArn: fallbackConn?.roleArn || `arn:aws:iam::123456789012:role/${DEFAULT_ROLE_NAME}`,
        connectionStatus: fallbackConn?.connectionStatus || 'active',
        isDemoMode: fallbackConn?.isDemoMode ?? true,
      },
      security: {
        externalId,
        finpilotAwsAccountId: FINPILOT_AWS_ACCOUNT_ID,
        defaultRoleName: DEFAULT_ROLE_NAME,
        currentTier,
      },
      tierDefinitions: Object.values(IAM_TIER_DEFINITIONS),
      onboarding: {
        cfnConsoleUrl,
        cfnTemplate,
        terraformConfig,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, actionType, tier, resourceArn, externalId } = body;

    if (action === 'verify_permission') {
      const activeTier: PermissionTier = tier || 'SAFE_QUICK_WINS';
      const check = verifyPermissionForAction(actionType || 'ec2_amd_switch', activeTier, resourceArn);
      return NextResponse.json({ success: true, ...check });
    }

    if (action === 'generate_template') {
      const targetTier: PermissionTier = tier || 'SAFE_QUICK_WINS';
      const targetExternalId = externalId || generateExternalId();
      const template = generateCloudFormationTemplate(targetExternalId, targetTier);
      const url = generateCloudFormationConsoleUrl(targetExternalId, targetTier);
      const terraform = generateTerraformRoleConfig(targetExternalId, targetTier);

      return NextResponse.json({
        success: true,
        template,
        consoleUrl: url,
        terraform,
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
