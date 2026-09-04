import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { AssumedCredentials } from './sts-client';

/**
 * Validates direct AWS credentials and returns caller identity (Account ID, ARN).
 * Uses regional STS endpoint with automated fallback to the global us-east-1 STS endpoint.
 */
export async function validateDirectCredentials(credentials: {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
}) {
  const trySts = async (regionName: string) => {
    const sts = new STSClient({
      region: regionName,
      credentials: {
        accessKeyId: credentials.accessKeyId.trim(),
        secretAccessKey: credentials.secretAccessKey.trim(),
      },
      maxAttempts: 2,
    });
    const command = new GetCallerIdentityCommand({});
    return await sts.send(command);
  };

  let response;
  try {
    // Try user selected region first
    response = await trySts(credentials.region || 'us-east-1');
  } catch (err: any) {
    // If regional STS fails or is unresolvable, fallback to global us-east-1
    if (credentials.region && credentials.region !== 'us-east-1') {
      try {
        response = await trySts('us-east-1');
      } catch (fallbackErr) {
        throw err; // throw original error if fallback also fails
      }
    } else {
      throw err;
    }
  }

  return {
    accountId: response.Account || '',
    arn: response.Arn || '',
    userId: response.UserId || '',
  };
}

/**
 * Converts direct credentials into standard AssumedCredentials format
 * for compatibility with Cost Explorer, Compute Optimizer, and Budgets clients.
 */
export function wrapDirectCredentials(credentials: {
  accessKeyId: string;
  secretAccessKey: string;
  region?: string;
}): AssumedCredentials {
  return {
    accessKeyId: credentials.accessKeyId.trim(),
    secretAccessKey: credentials.secretAccessKey.trim(),
    sessionToken: '', // No session token needed for long-lived IAM user keys
    expiration: new Date(Date.now() + 365 * 24 * 3600 * 1000),
  };
}
