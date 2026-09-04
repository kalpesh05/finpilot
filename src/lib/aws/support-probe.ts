import { SupportClient, DescribeServicesCommand } from '@aws-sdk/client-support';
import { AssumedCredentials } from './sts-client';
import { db } from '../db';

/**
 * Probes the customer's AWS Support Tier.
 * Returns 'business_enterprise' if AWS Support API is accessible,
 * or 'basic_developer' if AWS rejects with SubscriptionRequiredException.
 */
export async function detectSupportTier(
  tenantId: string,
  creds: AssumedCredentials
): Promise<'basic_developer' | 'business_enterprise'> {
  const credentials: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    credentials.sessionToken = creds.sessionToken;
  }
  const client = new SupportClient({
    region: 'us-east-1', // AWS Support API endpoint is us-east-1
    credentials,
    maxAttempts: 1,
  });

  try {
    const command = new DescribeServicesCommand({
      serviceCodeList: ['amazon-ec2'],
    });

    await client.send(command);

    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'support_tier_probe',
        status: 'success',
        apiEndpoint: 'support:DescribeServices',
        errorDetails: 'Business/Enterprise Support Confirmed',
        initiatedBy: 'system_probe',
      },
    });

    return 'business_enterprise';
  } catch (error: any) {
    const errorMsg = error.message || String(error);
    const isSubscriptionError =
      error.name === 'SubscriptionRequiredException' ||
      errorMsg.includes('AWS Support plan') ||
      errorMsg.includes('subscription') ||
      error.name === 'AccessDeniedException';

    await db.platformAuditLog.create({
      data: {
        tenantId,
        action: 'support_tier_probe',
        status: 'degraded',
        apiEndpoint: 'support:DescribeServices',
        errorDetails: `Basic/Developer Support Plan detected: ${errorMsg}`,
        initiatedBy: 'system_probe',
      },
    });

    // Gracefully degrades to basic_developer
    return 'basic_developer';
  }
}
