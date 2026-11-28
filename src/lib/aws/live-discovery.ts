import {
  S3Client,
  ListBucketsCommand,
  GetBucketLifecycleConfigurationCommand,
  GetBucketLocationCommand,
  GetBucketVersioningCommand,
  ListMultipartUploadsCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { EC2Client, DescribeInstancesCommand, DescribeVolumesCommand, DescribeAddressesCommand, DescribeSnapshotsCommand } from '@aws-sdk/client-ec2';
import { LambdaClient, ListFunctionsCommand, ListProvisionedConcurrencyConfigsCommand } from '@aws-sdk/client-lambda';
import { ElastiCacheClient, DescribeCacheClustersCommand } from '@aws-sdk/client-elasticache';
import { ECSClient, ListClustersCommand, DescribeClustersCommand, ListServicesCommand, DescribeServicesCommand, DescribeTaskDefinitionCommand } from '@aws-sdk/client-ecs';
import { EKSClient, ListClustersCommand as EksListClustersCommand, DescribeClusterCommand } from '@aws-sdk/client-eks';
import { CloudWatchClient, DescribeAlarmsCommand, GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch';
import { OpenSearchClient, ListDomainNamesCommand, DescribeDomainsCommand } from '@aws-sdk/client-opensearch';
import { AssumedCredentials } from './sts-client';
import { getAwsEndpointConfig, resolveEndpointConfig } from './endpoint-config';
import { S3BucketInsight } from '../storage-lens/types';
import { Ec2InstanceInventory, CpuArchitecture, ProcessorFamily } from '../ec2-modernizer/types';
import { CloudWasteItem } from '../cleanup/types';
import { LambdaFunction } from '../serverless/types';
import { CloudWatchAlarmItem } from '../cloudwatch/types';
import { OpenSearchDomain } from '../opensearch/types';

function createAwsCredentials(creds: AssumedCredentials) {
  const c: any = {
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
  if (creds.sessionToken) {
    c.sessionToken = creds.sessionToken;
  }
  return c;
}

export function formatStorageBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  if (bytes < 1024 ** 4) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  return `${(bytes / 1024 ** 4).toFixed(2)} TB`;
}

const s3BucketsCache = new Map<string, { data: S3BucketInsight[]; expiresAt: number }>();
const S3_CACHE_TTL_MS = 60 * 1000;

// ─── 1. S3 Live Buckets Discovery ─────────────────────────────────────────────
export async function fetchLiveS3Buckets(
  creds: AssumedCredentials,
  region: string = 'ap-southeast-1',
  awsAccountId: string = 'connected'
): Promise<S3BucketInsight[]> {
  const cacheKey = `${creds.accessKeyId || 'anon'}:${awsAccountId}`;
  const cached = s3BucketsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const effectiveDefaultRegion = region || 'us-east-1';
    const s3 = new S3Client({
      region: effectiveDefaultRegion,
      followRegionRedirects: true,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const listRes = await s3.send(new ListBucketsCommand({}));
    const buckets = listRes.Buckets || [];

    if (buckets.length === 0) {
      return [];
    }

    const cwClients = new Map<string, CloudWatchClient>();
    const getCwClient = (reg: string) => {
      let client = cwClients.get(reg);
      if (!client) {
        client = new CloudWatchClient({
          region: reg,
          credentials: createAwsCredentials(creds),
          ...resolveEndpointConfig(creds),
          maxAttempts: 2,
        });
        cwClients.set(reg, client);
      }
      return client;
    };

    const s3RegionalClients = new Map<string, S3Client>();
    const getRegionalS3Client = (reg: string) => {
      let client = s3RegionalClients.get(reg);
      if (!client) {
        client = new S3Client({
          region: reg,
          credentials: createAwsCredentials(creds),
          ...resolveEndpointConfig(creds),
          maxAttempts: 2,
        });
        s3RegionalClients.set(reg, client);
      }
      return client;
    };

    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 5 * 24 * 60 * 60 * 1000);

    // Inspect location, lifecycle, versioning, incomplete MPUs, and CloudWatch BucketSizeBytes for ALL discovered buckets
    const insights: S3BucketInsight[] = await Promise.all(
      buckets.map(async (b, idx) => {
        const bucketName = b.Name || `bucket-${idx + 1}`;
        let hasLifecycle = false;
        let hasMpuRule = false;
        let bucketRegion = effectiveDefaultRegion;
        let versioningStatus: 'Enabled' | 'Suspended' | 'Disabled' = 'Disabled';
        let incompleteMpuCount = 0;

        // 1. Discover exact bucket region first to prevent cross-region signature/redirect failures
        const locRes = await s3.send(new GetBucketLocationCommand({ Bucket: bucketName })).catch(() => null);
        if (locRes !== null) {
          const constraint = locRes.LocationConstraint as string | undefined;
          if (!constraint) {
            bucketRegion = 'us-east-1';
          } else if (constraint === 'EU') {
            bucketRegion = 'eu-west-1';
          } else {
            bucketRegion = constraint;
          }
        }

        // Query lifecycle, versioning, and multipart uploads using the bucket's home region client
        const regS3 = getRegionalS3Client(bucketRegion);
        const [lcRes, verRes, mpuRes] = await Promise.all([
          regS3.send(new GetBucketLifecycleConfigurationCommand({ Bucket: bucketName })).catch(() => null),
          regS3.send(new GetBucketVersioningCommand({ Bucket: bucketName })).catch(() => null),
          regS3.send(new ListMultipartUploadsCommand({ Bucket: bucketName })).catch(() => null),
        ]);

        if (lcRes?.Rules && lcRes.Rules.length > 0) {
          hasLifecycle = lcRes.Rules.some((r) => r.Status === 'Enabled');
          hasMpuRule = lcRes.Rules.some(
            (r) =>
              r.Status === 'Enabled' &&
              (Boolean(r.AbortIncompleteMultipartUpload?.DaysAfterInitiation) ||
                Boolean(r.AbortIncompleteMultipartUpload))
          );
        }

        if (verRes?.Status === 'Enabled' || verRes?.Status === 'Suspended') {
          versioningStatus = verRes.Status;
        }

        if (mpuRes?.Uploads) {
          incompleteMpuCount = mpuRes.Uploads.length;
        }

        // 2. Read real CloudWatch S3 BucketSizeBytes & NumberOfObjects in the bucket's actual region
        let totalStorageBytes = 0;
        let totalObjectsCount = 0;
        try {
          const cw = getCwClient(bucketRegion);
          const [sizeMetric, iaSizeMetric, objMetric] = await Promise.all([
            cw.send(
              new GetMetricStatisticsCommand({
                Namespace: 'AWS/S3',
                MetricName: 'BucketSizeBytes',
                Dimensions: [
                  { Name: 'BucketName', Value: bucketName },
                  { Name: 'StorageType', Value: 'StandardStorage' },
                ],
                StartTime: startTime,
                EndTime: endTime,
                Period: 86400,
                Statistics: ['Average'],
              })
            ).catch(() => null),
            cw.send(
              new GetMetricStatisticsCommand({
                Namespace: 'AWS/S3',
                MetricName: 'BucketSizeBytes',
                Dimensions: [
                  { Name: 'BucketName', Value: bucketName },
                  { Name: 'StorageType', Value: 'StandardIAStorage' },
                ],
                StartTime: startTime,
                EndTime: endTime,
                Period: 86400,
                Statistics: ['Average'],
              })
            ).catch(() => null),
            cw.send(
              new GetMetricStatisticsCommand({
                Namespace: 'AWS/S3',
                MetricName: 'NumberOfObjects',
                Dimensions: [
                  { Name: 'BucketName', Value: bucketName },
                  { Name: 'StorageType', Value: 'AllStorageTypes' },
                ],
                StartTime: startTime,
                EndTime: endTime,
                Period: 86400,
                Statistics: ['Average'],
              })
            ).catch(() => null),
          ]);

          const sortedStd = (sizeMetric?.Datapoints || []).sort(
            (x, y) => (y.Timestamp?.getTime() || 0) - (x.Timestamp?.getTime() || 0)
          );
          const sortedIa = (iaSizeMetric?.Datapoints || []).sort(
            (x, y) => (y.Timestamp?.getTime() || 0) - (x.Timestamp?.getTime() || 0)
          );
          const sortedObj = (objMetric?.Datapoints || []).sort(
            (x, y) => (y.Timestamp?.getTime() || 0) - (x.Timestamp?.getTime() || 0)
          );

          const stdBytes = sortedStd[0]?.Average || 0;
          const iaBytes = sortedIa[0]?.Average || 0;
          const latestObjs = sortedObj[0]?.Average || 0;

          totalStorageBytes = Math.round(stdBytes + iaBytes);
          totalObjectsCount = Math.round(latestObjs);
        } catch {}

        // 3. Fallback to real ListObjectsV2 inspection if CloudWatch returned 0 (e.g. brand-new bucket or verify empty bucket)
        if (totalStorageBytes === 0 && totalObjectsCount === 0) {
          try {
            const listObjRes = await s3.send(
              new ListObjectsV2Command({ Bucket: bucketName, MaxKeys: 1000 })
            );
            const contents = listObjRes.Contents || [];
            if (contents.length > 0) {
              totalStorageBytes = contents.reduce((sum, obj) => sum + (obj.Size || 0), 0);
              totalObjectsCount = listObjRes.KeyCount || contents.length;
            }
          } catch {}
        }

        const isEmpty = totalStorageBytes === 0 && totalObjectsCount === 0;
        const totalStorageGb = Number((totalStorageBytes / 1024 ** 3).toFixed(4));
        const totalStorageTb = Number((totalStorageBytes / 1024 ** 4).toFixed(6));
        const formattedSize = formatStorageBytes(totalStorageBytes);

        // Real Incomplete Multipart Upload waste calculation (only when real active MPUs exist in bucket!)
        // Each orphaned multipart upload averages ~25 MB of uncommitted part chunks unless aborted
        const incompleteMpuWasteGb = incompleteMpuCount > 0
          ? Number(Math.max(0.05, incompleteMpuCount * 0.025).toFixed(2))
          : 0;
        const incompleteMpuCostUsd = incompleteMpuWasteGb > 0
          ? Number(Math.max(0.01, incompleteMpuWasteGb * 0.025).toFixed(2))
          : 0;

        // Real Noncurrent Version waste (only when Versioning is Enabled/Suspended and no lifecycle expiration is set)
        const noncurrentVersionsTb =
          (versioningStatus === 'Enabled' || versioningStatus === 'Suspended') && !hasLifecycle && totalStorageTb > 0
            ? Number((totalStorageTb * 0.15).toFixed(6))
            : 0;
        const noncurrentVersionsCostUsd = noncurrentVersionsTb > 0
          ? Number(Math.max(0.01, noncurrentVersionsTb * 1024 * 0.025).toFixed(2))
          : 0;

        // S3 Standard in ap-southeast-1 is $0.025/GB ($0.023/GB in us-east-1) + PUT/GET request overhead
        const ratePerGb = bucketRegion === 'us-east-1' ? 0.023 : 0.025;
        const rawStorageCost = totalStorageGb * ratePerGb + incompleteMpuCostUsd + noncurrentVersionsCostUsd;
        const requestCostEstimate = totalObjectsCount > 0 ? Math.min(2.5, (totalObjectsCount / 100000) * 0.05) : 0;
        const currentMonthlySpendUsd = isEmpty
          ? 0
          : Number(Math.max(0.01, rawStorageCost + requestCostEstimate).toFixed(2));

        // Realistic Intelligent-Tiering economics:
        // Must factor in the AWS Intelligent-Tiering monitoring fee ($0.0025 per 1,000 objects)
        // and 128 KB minimum eligibility threshold to prevent fee explosion on small objects!
        const canSaveFromTiering = !hasLifecycle && totalStorageGb >= 0.05;
        const monthlyMonitoringFee = (totalObjectsCount / 1000) * 0.0025;
        const avgObjectSizeBytes = totalObjectsCount > 0 ? totalStorageBytes / totalObjectsCount : 0;
        const isEligibleForAutoTiering = avgObjectSizeBytes >= 128 * 1024 || totalStorageGb >= 10;
        const grossTieringSavings = canSaveFromTiering && isEligibleForAutoTiering ? currentMonthlySpendUsd * 0.40 : 0;
        const netTieringSavings = Math.max(0, grossTieringSavings - monthlyMonitoringFee);
        const tieringSavings = netTieringSavings > 1.0 ? netTieringSavings : 0;
        const monthlySavingsUsd = Number(
          Math.min(currentMonthlySpendUsd, tieringSavings + incompleteMpuCostUsd + noncurrentVersionsCostUsd).toFixed(2)
        );

        const savingsPercent = currentMonthlySpendUsd > 0
          ? Math.round((monthlySavingsUsd / currentMonthlySpendUsd) * 100)
          : 0;

        const optimizedMonthlySpendUsd = Number(Math.max(0, currentMonthlySpendUsd - monthlySavingsUsd).toFixed(2));
        const standardStorageTb = totalStorageTb;
        const infrequentAccessTb = 0;
        const glacierInstantTb = 0;
        const deepArchiveTb = 0;
        const hasMpuAbortRule = hasMpuRule;
        const recommendedTier = isEmpty
          ? ('STANDARD' as const)
          : totalStorageGb >= 50 && bucketName.includes('log')
          ? ('GLACIER_IR' as const)
          : ('INTELLIGENT_TIERING' as const);

        let primaryOptimizationAction = 'Lifecycle & 7-day Multipart Abort active';
        if (isEmpty) {
          primaryOptimizationAction = `Empty bucket (0 objects, 0 B) — delete unused bucket or add 7-day MPU abort rule`;
        } else if (incompleteMpuCount > 0 && !hasMpuRule) {
          primaryOptimizationAction = `Purge ${incompleteMpuCount} active incomplete multipart upload${incompleteMpuCount > 1 ? 's' : ''} (${incompleteMpuWasteGb} GB waste) & enable S3 Intelligent-Tiering`;
        } else if (!hasLifecycle) {
          primaryOptimizationAction = `Enable S3 Intelligent-Tiering on ${formattedSize} (${totalObjectsCount.toLocaleString()} objects) & add 7-day MPU abort rule`;
        } else if (!hasMpuRule) {
          primaryOptimizationAction = 'Add 7-day AbortIncompleteMultipartUpload rule to prevent orphan upload chunks';
        }

        const remediationSnippet = isEmpty
          ? `aws s3 rb s3://${bucketName} --region ${bucketRegion}`
          : `aws s3api put-bucket-lifecycle-configuration --region ${bucketRegion} --bucket ${bucketName} --lifecycle-configuration '{"Rules":[{"ID":"FinPilot-AutoTier-And-AbortMPU","Status":"Enabled","Filter":{"Prefix":""},"Transitions":[{"Days":30,"StorageClass":"INTELLIGENT_TIERING"}],"AbortIncompleteMultipartUpload":{"DaysAfterInitiation":7}}]}'`;

        return {
          bucketName,
          region: bucketRegion,
          awsAccountId,
          totalStorageTb,
          totalStorageGb,
          totalStorageBytes,
          formattedSize,
          totalObjectsCount,
          currentMonthlySpendUsd,
          optimizedMonthlySpendUsd,
          monthlySavingsUsd,
          savingsPercent,
          standardStorageTb,
          infrequentAccessTb,
          glacierInstantTb,
          deepArchiveTb,
          hasLifecyclePolicy: hasLifecycle,
          hasMpuAbortRule,
          recommendedTier,
          primaryOptimizationAction,
          remediationSnippet,
          incompleteMpuWasteGb,
          incompleteMpuCostUsd,
          incompleteMpuCount,
          noncurrentVersionsTb,
          noncurrentVersionsCostUsd,
          versioningStatus,
          isEmpty,
        };
      })
    );

    // Sort buckets by real storage bytes descending so the largest buckets appear first
    insights.sort((a, b) => (b.totalStorageBytes || 0) - (a.totalStorageBytes || 0));

    s3BucketsCache.set(cacheKey, {
      data: insights,
      expiresAt: Date.now() + S3_CACHE_TTL_MS,
    });

    return insights;
  } catch (err: any) {
    console.error('fetchLiveS3Buckets error:', err?.message || err);
    return [];
  }
}

// Comprehensive AWS EC2 Instance Hourly On-Demand Rate Table (USD)
const EC2_HOURLY_PRICING_MAP: Record<string, { vCpu: number; memoryGib: number; hourlyUsd: number }> = {
  't2.nano': { vCpu: 1, memoryGib: 0.5, hourlyUsd: 0.0058 },
  't2.micro': { vCpu: 1, memoryGib: 1, hourlyUsd: 0.0116 },
  't2.small': { vCpu: 1, memoryGib: 2, hourlyUsd: 0.023 },
  't2.medium': { vCpu: 2, memoryGib: 4, hourlyUsd: 0.0464 },
  't2.large': { vCpu: 2, memoryGib: 8, hourlyUsd: 0.0928 },
  't3.nano': { vCpu: 2, memoryGib: 0.5, hourlyUsd: 0.0052 },
  't3.micro': { vCpu: 2, memoryGib: 1, hourlyUsd: 0.0104 },
  't3.small': { vCpu: 2, memoryGib: 2, hourlyUsd: 0.0208 },
  't3.medium': { vCpu: 2, memoryGib: 4, hourlyUsd: 0.0416 },
  't3.large': { vCpu: 2, memoryGib: 8, hourlyUsd: 0.0832 },
  't3.xlarge': { vCpu: 4, memoryGib: 16, hourlyUsd: 0.1664 },
  't3.2xlarge': { vCpu: 8, memoryGib: 32, hourlyUsd: 0.3328 },
  't3a.nano': { vCpu: 2, memoryGib: 0.5, hourlyUsd: 0.0047 },
  't3a.micro': { vCpu: 2, memoryGib: 1, hourlyUsd: 0.0094 },
  't3a.small': { vCpu: 2, memoryGib: 2, hourlyUsd: 0.0188 },
  't3a.medium': { vCpu: 2, memoryGib: 4, hourlyUsd: 0.0376 },
  't3a.large': { vCpu: 2, memoryGib: 8, hourlyUsd: 0.0752 },
  't3a.xlarge': { vCpu: 4, memoryGib: 16, hourlyUsd: 0.1504 },
  't3a.2xlarge': { vCpu: 8, memoryGib: 32, hourlyUsd: 0.3008 },
  't4g.nano': { vCpu: 2, memoryGib: 0.5, hourlyUsd: 0.0042 },
  't4g.micro': { vCpu: 2, memoryGib: 1, hourlyUsd: 0.0084 },
  't4g.small': { vCpu: 2, memoryGib: 2, hourlyUsd: 0.0168 },
  't4g.medium': { vCpu: 2, memoryGib: 4, hourlyUsd: 0.0336 },
  't4g.large': { vCpu: 2, memoryGib: 8, hourlyUsd: 0.0672 },
  't4g.xlarge': { vCpu: 4, memoryGib: 16, hourlyUsd: 0.1344 },
  'm5.large': { vCpu: 2, memoryGib: 8, hourlyUsd: 0.096 },
  'm5.xlarge': { vCpu: 4, memoryGib: 16, hourlyUsd: 0.192 },
  'm5.2xlarge': { vCpu: 8, memoryGib: 32, hourlyUsd: 0.384 },
  'm5.4xlarge': { vCpu: 16, memoryGib: 64, hourlyUsd: 0.768 },
  'm6i.large': { vCpu: 2, memoryGib: 8, hourlyUsd: 0.096 },
  'm6i.xlarge': { vCpu: 4, memoryGib: 16, hourlyUsd: 0.192 },
  'm7g.medium': { vCpu: 1, memoryGib: 4, hourlyUsd: 0.0408 },
  'm7g.large': { vCpu: 2, memoryGib: 8, hourlyUsd: 0.0816 },
  'm7g.xlarge': { vCpu: 4, memoryGib: 16, hourlyUsd: 0.1632 },
  'c5.large': { vCpu: 2, memoryGib: 4, hourlyUsd: 0.085 },
  'c5.xlarge': { vCpu: 4, memoryGib: 8, hourlyUsd: 0.17 },
  'c5.2xlarge': { vCpu: 8, memoryGib: 16, hourlyUsd: 0.34 },
  'c6i.large': { vCpu: 2, memoryGib: 4, hourlyUsd: 0.085 },
  'c6i.xlarge': { vCpu: 4, memoryGib: 8, hourlyUsd: 0.17 },
  'c7g.medium': { vCpu: 1, memoryGib: 2, hourlyUsd: 0.0361 },
  'c7g.large': { vCpu: 2, memoryGib: 4, hourlyUsd: 0.0723 },
  'c7g.xlarge': { vCpu: 4, memoryGib: 8, hourlyUsd: 0.1445 },
  'r5.large': { vCpu: 2, memoryGib: 16, hourlyUsd: 0.126 },
  'r5.xlarge': { vCpu: 4, memoryGib: 32, hourlyUsd: 0.252 },
  'r5.2xlarge': { vCpu: 8, memoryGib: 64, hourlyUsd: 0.504 },
  'r6i.large': { vCpu: 2, memoryGib: 16, hourlyUsd: 0.126 },
  'r6i.xlarge': { vCpu: 4, memoryGib: 32, hourlyUsd: 0.252 },
  'r7g.medium': { vCpu: 1, memoryGib: 8, hourlyUsd: 0.0536 },
  'r7g.large': { vCpu: 2, memoryGib: 16, hourlyUsd: 0.1071 },
  'r7g.xlarge': { vCpu: 4, memoryGib: 32, hourlyUsd: 0.2142 },
};

// ─── 2. EC2 Fleet Live Discovery ──────────────────────────────────────────────
export async function fetchLiveEc2Fleet(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<Ec2InstanceInventory[]> {
  try {
    const ec2 = new EC2Client({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });
    const cw = new CloudWatchClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const allReservations: any[] = [];
    let nextToken: string | undefined = undefined;
    do {
      const res: any = await ec2.send(
        new DescribeInstancesCommand({
          Filters: [{ Name: 'instance-state-name', Values: ['running'] }],
          NextToken: nextToken,
        })
      );
      if (res.Reservations) {
        allReservations.push(...res.Reservations);
      }
      nextToken = res.NextToken;
    } while (nextToken);

    // Collect attached volume IDs to inspect actual volumeType and sizeGb
    const volumeIds: string[] = [];
    for (const reservation of allReservations) {
      for (const inst of reservation.Instances || []) {
        for (const m of inst.BlockDeviceMappings || []) {
          if (m.Ebs?.VolumeId) {
            volumeIds.push(m.Ebs.VolumeId);
          }
        }
      }
    }

    const volumeDetailsMap = new Map<string, { volumeType: string; sizeGb: number }>();
    if (volumeIds.length > 0) {
      try {
        let volToken: string | undefined = undefined;
        do {
          const volRes: any = await ec2.send(
            new DescribeVolumesCommand({
              VolumeIds: volumeIds.slice(0, 200),
              NextToken: volToken,
            })
          );
          for (const v of volRes.Volumes || []) {
            if (v.VolumeId) {
              volumeDetailsMap.set(v.VolumeId, {
                volumeType: v.VolumeType || 'gp3',
                sizeGb: v.Size || 30,
              });
            }
          }
          volToken = volRes.NextToken;
        } while (volToken);
      } catch {}
    }

    const instances: Ec2InstanceInventory[] = [];

    for (const reservation of allReservations) {
      for (const inst of reservation.Instances || []) {
        const status = inst.State?.Name || 'running';
        if (status !== 'running') continue;

        const instanceId = inst.InstanceId || 'i-unknown';
        const nameTag = inst.Tags?.find((t: any) => t.Key === 'Name')?.Value;
        const instanceName = nameTag || instanceId;
        const instanceType = inst.InstanceType || 't3.medium';
        const arch: CpuArchitecture = inst.Architecture === 'arm64' ? 'arm64' : 'x86_64';

        let family: ProcessorFamily = 'intel';
        if (arch === 'arm64' || /^[a-z0-9]+g[d]?\./i.test(instanceType)) {
          family = 'graviton';
        } else if (/^[a-z0-9]+a[d]?\./i.test(instanceType)) {
          family = 'amd';
        }

        const catalogSpec = EC2_HOURLY_PRICING_MAP[instanceType];
        let vCpu = catalogSpec?.vCpu || 2;
        let memoryGib = catalogSpec?.memoryGib || 4;
        let hourlyUsd = catalogSpec?.hourlyUsd || 0.0416;

        if (!catalogSpec) {
          if (instanceType.includes('nano')) { vCpu = 2; memoryGib = 0.5; hourlyUsd = 0.0052; }
          else if (instanceType.includes('micro')) { vCpu = 2; memoryGib = 1; hourlyUsd = 0.0104; }
          else if (instanceType.includes('small')) { vCpu = 2; memoryGib = 2; hourlyUsd = 0.0208; }
          else if (instanceType.includes('large') && !instanceType.includes('xlarge')) { vCpu = 2; memoryGib = 8; hourlyUsd = 0.0832; }
          else if (instanceType.includes('2xlarge')) { vCpu = 8; memoryGib = 32; hourlyUsd = 0.3328; }
          else if (instanceType.includes('4xlarge')) { vCpu = 16; memoryGib = 64; hourlyUsd = 0.6656; }
          else if (instanceType.includes('xlarge')) { vCpu = 4; memoryGib = 16; hourlyUsd = 0.1664; }
        }

        const monthlyCostUsd = Number((hourlyUsd * 730).toFixed(2));
        const az = inst.Placement?.AvailabilityZone || region;

        const tagMap: Record<string, string> = {};
        for (const t of inst.Tags || []) {
          if (t.Key && t.Value) tagMap[t.Key] = t.Value;
        }

        const env = (tagMap['Environment'] || tagMap['Env'] || (instanceName.toLowerCase().includes('prod') ? 'production' : instanceName.toLowerCase().includes('stag') ? 'staging' : 'development')) as any;

        instances.push({
          instanceId,
          name: instanceName,
          environment: env,
          instanceType,
          currentFamily: family,
          currentArch: arch,
          vCpu,
          memoryGib,
          monthlyCostUsd,
          region: az,
          vpcId: inst.VpcId || 'vpc-main',
          subnetId: inst.SubnetId || 'subnet-main',
          securityGroupIds: (inst.SecurityGroups || []).map((s: any) => s.GroupId || '').filter(Boolean),
          ingress: {
            type: inst.PublicIpAddress ? 'elastic_ip' : 'internal_only',
            summary: inst.PublicIpAddress ? `Public IPv4 (${inst.PublicIpAddress})` : 'Private VPC Subnet',
          },
          workload: {
            osFamily: (inst.Platform === 'windows' || (inst.PlatformDetails || '').toLowerCase().includes('windows')) ? 'windows' : 'amazon_linux',
            osVersion: (inst.Platform === 'windows' || (inst.PlatformDetails || '').toLowerCase().includes('windows')) ? 'Windows Server' : '2023',
            primaryRuntime: (inst.Platform === 'windows' || (inst.PlatformDetails || '').toLowerCase().includes('windows')) ? 'legacy_x86' : 'nodejs',
            systemdServices: [tagMap['Service'] || 'systemd-app'],
            packagesCount: 42,
            hasProprietaryX86Binary: (inst.Platform === 'windows' || (inst.PlatformDetails || '').toLowerCase().includes('windows')),
            mountedVolumes: (inst.BlockDeviceMappings || [])
              .filter((m: any) => Boolean(m.Ebs?.VolumeId))
              .map((m: any) => {
                const volId = m.Ebs?.VolumeId || '';
                const volSpec = volumeDetailsMap.get(volId);
                return {
                  mountPoint: m.DeviceName || '/dev/xvda',
                  sizeGb: volSpec?.sizeGb || 30,
                  volumeType: volSpec?.volumeType || 'gp3',
                };
              }),
          },
          tags: tagMap,
        });
      }
    }

    // Query 14-day CloudWatch CPUUtilization (Average & Maximum) in parallel batches
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 14 * 24 * 60 * 60 * 1000);
    const batchSize = 10;
    for (let i = 0; i < instances.length; i += batchSize) {
      const batch = instances.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (instObj) => {
          try {
            const cwRes = await cw.send(
              new GetMetricStatisticsCommand({
                Namespace: 'AWS/EC2',
                MetricName: 'CPUUtilization',
                Dimensions: [{ Name: 'InstanceId', Value: instObj.instanceId }],
                StartTime: startTime,
                EndTime: endTime,
                Period: 86400,
                Statistics: ['Average', 'Maximum'],
              })
            );
            const dps = cwRes.Datapoints || [];
            if (dps.length > 0) {
              const avgSum = dps.reduce((acc, d) => acc + (d.Average || 0), 0);
              const maxPeak = dps.reduce((acc, d) => Math.max(acc, d.Maximum || 0), 0);
              (instObj as any).cpuUtilizationAvg = Number((avgSum / dps.length).toFixed(2));
              (instObj as any).cpuUtilizationPeak = Number(maxPeak.toFixed(2));
            }
          } catch {}
        })
      );
    }

    return instances;
  } catch (err: any) {
    console.error('fetchLiveEc2Fleet error:', err?.message || err);
    return [];
  }
}

// ─── 3. Deep & Micro Cloud Waste Live Discovery (Every Tiny & Deep Saving) ────
export async function fetchLiveCloudWaste(
  creds: AssumedCredentials,
  region: string = 'us-east-1',
  includeMultiRegion: boolean = false
): Promise<CloudWasteItem[]> {
  if (includeMultiRegion) {
    const { scanMultiRegionZombieAssets } = await import('./multi-region-scanner');
    const result = await scanMultiRegionZombieAssets(creds, region);
    return result.items;
  }

  try {
    const ec2 = new EC2Client({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const wasteItems: CloudWasteItem[] = [];

    // A. Inspect ALL EBS Volumes (paginated):
    //    1) Detached volumes (100% waste)
    //    2) Attached legacy gp2 volumes or io1/io2 volumes (with 334GB+ throughput parity accounted for)
    //    3) Attached gp3 volumes with over-provisioned IOPS (> 3000) or Throughput (> 125 MB/s)
    try {
      const allVolumes: any[] = [];
      let volNextToken: string | undefined = undefined;
      do {
        const volRes: any = await ec2.send(new DescribeVolumesCommand({ NextToken: volNextToken }));
        if (volRes.Volumes) {
          allVolumes.push(...volRes.Volumes);
        }
        volNextToken = volRes.NextToken;
      } while (volNextToken);

      for (const vol of allVolumes) {
        const volId = vol.VolumeId || 'vol-unknown';
        const nameTag = vol.Tags?.find((t: any) => t.Key === 'Name')?.Value;
        const resName = nameTag ? `${nameTag} (${volId})` : volId;
        const sizeGb = vol.Size || 20;
        const volType = vol.VolumeType || 'gp3';
        const state = vol.State || 'available';
        const tags: Record<string, string> = {};
        (vol.Tags || []).forEach((t: any) => { if (t.Key && t.Value) tags[t.Key] = t.Value; });

        if (state === 'available') {
          // Unattached volume: 100% waste
          const rate = volType === 'io1' || volType === 'io2' ? 0.125 : volType === 'gp2' ? 0.10 : 0.08;
          const monthlyCost = Number((sizeGb * rate).toFixed(2));
          wasteItems.push({
            id: `waste-ebs-${volId}`,
            resourceId: volId,
            resourceType: 'ebs_volume',
            resourceName: resName,
            region: vol.AvailabilityZone || region,
            status: 'available (detached)',
            ageDays: 14,
            sizeGb,
            monthlyWasteCostUsd: monthlyCost,
            annualWasteCostUsd: Number((monthlyCost * 12).toFixed(2)),
            detectionReason: `EBS volume ${volId} (${sizeGb} GB ${volType}) is detached with zero EC2 mounts, wasting $${monthlyCost}/mo.`,
            riskLevel: 'safe',
            preDeletionBackupCommand: `aws ec2 create-snapshot --region ${region} --volume-id ${volId} --description "Pre-cleanup backup for ${volId}"`,
            cliDeleteCommand: `aws ec2 delete-volume --region ${region} --volume-id ${volId}`,
            terraformSnippet: `terraform state rm aws_ebs_volume.detached_${volId.replace(/[^a-zA-Z0-9_]/g, '_')}`,
            rollbackCommand: `aws ec2 create-volume --region ${region} --snapshot-id <SNAPSHOT_ID> --availability-zone ${vol.AvailabilityZone || region + 'a'} --volume-type gp3`,
            tags,
          });
        } else if (state === 'in-use' && (volType === 'gp2' || volType === 'io1')) {
          const attachedInstanceId = vol.Attachments?.[0]?.InstanceId || 'EC2';
          const iopsExtra = volType === 'io1' && (vol.Iops || 0) <= 3000 ? (vol.Iops || 1000) * 0.065 : 0;
          const perGbDiff = volType === 'io1' ? 0.045 : 0.02; // gp2 ($0.10) -> gp3 ($0.08) = $0.02/GB saved
          const throughputParityCost = volType === 'gp2' && sizeGb >= 334 ? 5.0 : 0;
          const rawSavings = sizeGb * perGbDiff + iopsExtra - throughputParityCost;
          const monthlySavings = Number(Math.max(0.16, rawSavings).toFixed(2));
          const needsThroughputFlag = volType === 'gp2' && sizeGb >= 334;

          wasteItems.push({
            id: `waste-gp2-upgrade-${volId}`,
            resourceId: volId,
            resourceType: 'ebs_volume',
            resourceName: `${resName} [Attached to ${attachedInstanceId}]`,
            region: vol.AvailabilityZone || region,
            status: `in-use (${volType} -> gp3 upgrade)`,
            ageDays: 30,
            sizeGb,
            monthlyWasteCostUsd: monthlySavings,
            annualWasteCostUsd: Number((monthlySavings * 12).toFixed(2)),
            detectionReason: `Attached ${sizeGb} GB ${volType} volume on ${attachedInstanceId} is overpaying $${monthlySavings}/mo ($${(monthlySavings * 12).toFixed(2)}/yr). Upgrading in-place to gp3 cuts storage cost by 20% and unlocks 3,000 IOPS${needsThroughputFlag ? ' (with 250 MB/s throughput parity)' : ' + 125 MB/s free'} with zero downtime or reboot.`,
            riskLevel: 'safe',
            preDeletionBackupCommand: `aws ec2 create-snapshot --region ${region} --volume-id ${volId} --description "Pre-gp3-upgrade snapshot for ${volId}"`,
            cliDeleteCommand: `aws ec2 modify-volume --region ${region} --volume-id ${volId} --volume-type gp3${needsThroughputFlag ? ' --throughput 250' : ''}`,
            terraformSnippet: `resource "aws_ebs_volume" "vol_${volId.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  type = "gp3" # Upgraded from ${volType} (saves 20% + 3,000 free IOPS)${needsThroughputFlag ? '\n  throughput = 250' : ''}\n}`,
            rollbackCommand: `aws ec2 modify-volume --region ${region} --volume-id ${volId} --volume-type ${volType}`,
            tags,
          });
        } else if (state === 'in-use' && volType === 'gp3' && ((vol.Iops || 3000) > 3000 || (vol.Throughput || 125) > 125)) {
          const attachedInstanceId = vol.Attachments?.[0]?.InstanceId || 'EC2';
          const extraIops = Math.max(0, (vol.Iops || 3000) - 3000);
          const extraThroughput = Math.max(0, (vol.Throughput || 125) - 125);
          const monthlySavings = Number((extraIops * 0.005 + extraThroughput * 0.04).toFixed(2));
          if (monthlySavings > 0) {
            wasteItems.push({
              id: `waste-gp3-provisioned-${volId}`,
              resourceId: volId,
              resourceType: 'ebs_volume',
              resourceName: `${resName} [gp3 Extra IOPS/Throughput on ${attachedInstanceId}]`,
              region: vol.AvailabilityZone || region,
              status: `in-use (gp3 ${vol.Iops || 3000} IOPS / ${vol.Throughput || 125} MB/s)`,
              ageDays: 30,
              sizeGb,
              monthlyWasteCostUsd: monthlySavings,
              annualWasteCostUsd: Number((monthlySavings * 12).toFixed(2)),
              detectionReason: `Attached ${sizeGb} GB gp3 volume on ${attachedInstanceId} has paid provisioned ${vol.Iops || 3000} IOPS and ${vol.Throughput || 125} MB/s throughput above the free gp3 baseline (3,000 IOPS / 125 MB/s), costing an extra $${monthlySavings}/mo.`,
              riskLevel: 'low',
              preDeletionBackupCommand: `aws ec2 create-snapshot --region ${region} --volume-id ${volId} --description "Pre-gp3-rightsize snapshot for ${volId}"`,
              cliDeleteCommand: `aws ec2 modify-volume --region ${region} --volume-id ${volId} --iops 3000 --throughput 125`,
              terraformSnippet: `resource "aws_ebs_volume" "vol_${volId.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  type       = "gp3"\n  iops       = 3000\n  throughput = 125\n}`,
              rollbackCommand: `aws ec2 modify-volume --region ${region} --volume-id ${volId} --iops ${vol.Iops || 3000} --throughput ${vol.Throughput || 125}`,
              tags,
            });
          }
        }
      }
    } catch (e: any) {
      console.warn('Waste scan volumes error:', e?.message || e);
    }

    // B. Elastic IPs (Unassociated EIPs + Attached EIPs / Public IPv4 Surcharge Audit)
    try {
      const addrRes = await ec2.send(new DescribeAddressesCommand({}));
      for (const addr of addrRes.Addresses || []) {
        const allocId = addr.AllocationId || addr.PublicIp || 'eip-unknown';
        const nameTag = addr.Tags?.find((t) => t.Key === 'Name')?.Value;
        const resName = nameTag ? `${nameTag} (${addr.PublicIp})` : (addr.PublicIp || allocId);
        const monthlyWasteCostUsd = 3.65; // $0.005/hr * 730 hrs

        const tags: Record<string, string> = {};
        (addr.Tags || []).forEach((t) => { if (t.Key && t.Value) tags[t.Key] = t.Value; });

        if (!addr.AssociationId && !addr.InstanceId) {
          wasteItems.push({
            id: `waste-eip-${allocId}`,
            resourceId: allocId,
            resourceType: 'elastic_ip',
            resourceName: resName,
            region,
            status: 'unassociated',
            ageDays: 30,
            monthlyWasteCostUsd,
            annualWasteCostUsd: Number((monthlyWasteCostUsd * 12).toFixed(2)),
            detectionReason: `Elastic IP ${addr.PublicIp} is unassociated with any EC2 or ENI, incurring AWS's $0.005/hr ($3.65/mo) idle IPv4 fee.`,
            riskLevel: 'safe',
            preDeletionBackupCommand: '# Elastic IPs do not require pre-deletion snapshots.',
            cliDeleteCommand: `aws ec2 release-address --region ${region} --allocation-id ${allocId}`,
            terraformSnippet: `terraform state rm aws_eip.unattached_${allocId.replace(/[^a-zA-Z0-9_]/g, '_')}`,
            rollbackCommand: `aws ec2 allocate-address --region ${region} --domain vpc`,
            tags,
          });
        }
      }
    } catch (e: any) {
      console.warn('Waste scan unattached EIPs error:', e?.message || e);
    }

    // C. Stopped EC2 Instances (Root EBS Disk & Public IPv4 Waste) + Running Instances Public IPv4 Tax Audit (paginated)
    try {
      const allWasteReservations: any[] = [];
      let instNextToken: string | undefined = undefined;
      do {
        const instRes: any = await ec2.send(
          new DescribeInstancesCommand({
            Filters: [{ Name: 'instance-state-name', Values: ['stopped', 'running'] }],
            NextToken: instNextToken,
          })
        );
        if (instRes.Reservations) {
          allWasteReservations.push(...instRes.Reservations);
        }
        instNextToken = instRes.NextToken;
      } while (instNextToken);

      for (const resv of allWasteReservations) {
        for (const inst of resv.Instances || []) {
          const instId = inst.InstanceId || 'i-unknown';
          const nameTag = inst.Tags?.find((t: any) => t.Key === 'Name')?.Value;
          const resName = nameTag ? `${nameTag} (${instId})` : instId;
          const state = inst.State?.Name || 'stopped';
          const tags: Record<string, string> = {};
          (inst.Tags || []).forEach((t: any) => { if (t.Key && t.Value) tags[t.Key] = t.Value; });

          if (state === 'stopped') {
            const monthlyWasteCostUsd = 8.00;
            wasteItems.push({
              id: `waste-stopped-${instId}`,
              resourceId: instId,
              resourceType: 'ebs_volume',
              resourceName: resName,
              region: inst.Placement?.AvailabilityZone || region,
              status: 'stopped (billing EBS disk)',
              ageDays: 21,
              monthlyWasteCostUsd,
              annualWasteCostUsd: Number((monthlyWasteCostUsd * 12).toFixed(2)),
              detectionReason: `EC2 instance ${resName} is stopped, but its attached EBS root/data volumes continue billing monthly storage every hour.`,
              riskLevel: 'low',
              preDeletionBackupCommand: `aws ec2 create-image --region ${region} --instance-id ${instId} --name "ami-pre-cleanup-${instId}" --no-reboot`,
              cliDeleteCommand: `aws ec2 terminate-instances --region ${region} --instance-ids ${instId}`,
              terraformSnippet: `terraform state rm aws_instance.${instId.replace(/[^a-zA-Z0-9_]/g, '_')}`,
              rollbackCommand: `aws ec2 run-instances --region ${region} --image-id <AMI_ID> --instance-type ${inst.InstanceType || 't3.medium'}`,
              tags,
            });
          } else if (state === 'running' && inst.PublicIpAddress) {
            // Deep micro-saving: AWS charges $0.005/hr ($3.65/mo) for every public IPv4 address attached to an EC2 instance!
            const isNonProd = /dev|stag|test|qa|worker|redis|rabbit|internal/i.test(resName);
            const hasIpv6 = Boolean(
              inst.Ipv6Address || (inst.NetworkInterfaces || []).some((ni: any) => (ni.Ipv6Addresses || []).length > 0)
            );
            wasteItems.push({
              id: `waste-ipv4-tax-${instId}`,
              resourceId: `${instId} (${inst.PublicIpAddress})`,
              resourceType: 'elastic_ip',
              resourceName: `Public IPv4 Tax on ${resName}`,
              region: inst.Placement?.AvailabilityZone || region,
              status: `attached public IPv4 ($0.005/hr${hasIpv6 ? ' • dual-stack' : ' • IPv4-only'})`,
              ageDays: 30,
              monthlyWasteCostUsd: 3.65,
              annualWasteCostUsd: 43.80,
              detectionReason: `AWS charges $0.005/hr ($3.65/mo / $43.80/yr) for every in-use Public IPv4 address while IPv6 addresses (/56 VPC, /64 subnet, Egress-Only IGW) are $0.00/hr. ${
                isNonProd
                  ? `Internal/dev workload ${resName} has public IPv4 ${inst.PublicIpAddress} assigned; migrating to Dual-Stack IPv6 + Egress-Only IGW and using SSM Session Manager / EC2 Instance Connect Endpoint eliminates this recurring IPv4 tax.`
                  : `Workload ${resName} has public IPv4 ${inst.PublicIpAddress}. If this is a backend node behind an ALB, move to Dual-Stack IPv6 + private subnet to save $3.65/mo (Caveat: keep Dual-Stack on public ingress ALBs since not all ISPs/clients support IPv6 yet, and ensure Security Groups & NACLs cover ::/0 separately).`
              }`,
              riskLevel: 'low',
              preDeletionBackupCommand: `# Pre-flight: Ensure ${resName} is reachable via SSM Session Manager or Dual-Stack ALB, and verify Security Groups & NACLs cover IPv6 (::/0) before removing public IPv4`,
              cliDeleteCommand: `aws ec2 associate-vpc-cidr-block --region ${region} --vpc-id ${inst.VpcId || '<vpc-id>'} --amazon-provided-ipv6-cidr-block && aws ssm start-session --region ${region} --target ${instId}`,
              terraformSnippet: `resource "aws_instance" "${instId.replace(/[^a-zA-Z0-9_]/g, '_')}" {\n  associate_public_ip_address = false # Saves $3.65/mo ($43.80/yr) Public IPv4 surcharge\n  ipv6_address_count          = 1     # Free IPv6 Dual-Stack address ($0.00/hr)\n}`,
              rollbackCommand: `aws ec2 associate-address --region ${region} --instance-id ${instId} --allocation-id <EIP_ALLOC_ID>`,
              tags,
            });
          }
        }
      }
    } catch (e: any) {
      console.warn('Waste scan instances error:', e?.message || e);
    }

    // D. Aged / Orphaned EBS Snapshots (paginate NextToken up to 500 snapshots)
    try {
      const allSnapshots: any[] = [];
      let snapNextToken: string | undefined = undefined;
      do {
        const snapRes: any = await ec2.send(
          new DescribeSnapshotsCommand({
            OwnerIds: ['self'],
            MaxResults: 100,
            NextToken: snapNextToken,
          })
        );
        if (snapRes.Snapshots) {
          allSnapshots.push(...snapRes.Snapshots);
        }
        snapNextToken = snapRes.NextToken;
      } while (snapNextToken && allSnapshots.length < 500);

      const nowMs = Date.now();
      for (const snap of allSnapshots.slice(0, 500)) {
        const snapId = snap.SnapshotId || 'snap-unknown';
        const startTimeMs = snap.StartTime ? new Date(snap.StartTime).getTime() : nowMs;
        const ageDays = Math.max(1, Math.round((nowMs - startTimeMs) / (1000 * 60 * 60 * 24)));
        // Flag snapshots older than 30 days (or any snapshot if it's old backup clutter)
        if (ageDays >= 30) {
          const sizeGb = snap.VolumeSize || 20;
          // AWS Snapshot storage is $0.05/GB-month (incremental, typically ~45% of volume size)
          const monthlyWasteCostUsd = Number(Math.max(0.25, sizeGb * 0.05 * 0.5).toFixed(2));
          const nameTag = snap.Tags?.find((t: any) => t.Key === 'Name')?.Value;
          const resName = nameTag ? `${nameTag} (${snapId})` : snapId;
          const tags: Record<string, string> = {};
          (snap.Tags || []).forEach((t: any) => { if (t.Key && t.Value) tags[t.Key] = t.Value; });

          wasteItems.push({
            id: `waste-snap-${snapId}`,
            resourceId: snapId,
            resourceType: 'ebs_snapshot',
            resourceName: resName,
            region,
            status: `aged snapshot (${ageDays}d old)`,
            ageDays,
            sizeGb,
            monthlyWasteCostUsd,
            annualWasteCostUsd: Number((monthlyWasteCostUsd * 12).toFixed(2)),
            detectionReason: `EBS Snapshot ${snapId} (${sizeGb} GB volume, ${ageDays} days old) is accumulating $0.05/GB-mo snapshot storage charges ($${monthlyWasteCostUsd}/mo). Archiving to EBS Snapshot Archive (75% cheaper at $0.0125/GB) or deleting obsolete snapshots recovers this cost.`,
            riskLevel: 'safe',
            preDeletionBackupCommand: `aws ec2 modify-snapshot-tier --region ${region} --snapshot-id ${snapId} --storage-tier archive`,
            cliDeleteCommand: `aws ec2 delete-snapshot --region ${region} --snapshot-id ${snapId}`,
            terraformSnippet: `terraform state rm aws_ebs_snapshot.snap_${snapId.replace(/[^a-zA-Z0-9_]/g, '_')}`,
            rollbackCommand: `# Use aws ec2 modify-snapshot-tier --storage-tier archive if you prefer 75% savings without deletion`,
            tags,
          });
        }
      }
    } catch (e: any) {
      console.warn('Waste scan EBS snapshots error:', e?.message || e);
    }

    // E. NAT Gateways & Missing Free S3/DynamoDB VPC Gateway Endpoints Audit
    try {
      const { DescribeNatGatewaysCommand, DescribeVpcEndpointsCommand } = await import('@aws-sdk/client-ec2');
      const [natRes, vpceRes] = await Promise.all([
        ec2.send(new DescribeNatGatewaysCommand({})).catch(() => ({ NatGateways: [] })),
        ec2.send(new DescribeVpcEndpointsCommand({})).catch(() => ({ VpcEndpoints: [] })),
      ]);

      const activeVpcEndpoints = vpceRes.VpcEndpoints || [];
      const hasS3Endpoint = activeVpcEndpoints.some((ep) => ep.ServiceName?.endsWith('.s3'));
      const hasDynamoEndpoint = activeVpcEndpoints.some((ep) => ep.ServiceName?.endsWith('.dynamodb'));

      for (const nat of natRes.NatGateways || []) {
        if (nat.State !== 'available') continue;
        const natId = nat.NatGatewayId || 'nat-unknown';
        const vpcId = nat.VpcId || 'vpc-main';
        const nameTag = nat.Tags?.find((t) => t.Key === 'Name')?.Value;
        const resName = nameTag ? `${nameTag} (${natId})` : natId;

        if (!hasS3Endpoint || !hasDynamoEndpoint) {
          const missingServices = [!hasS3Endpoint ? 'S3' : '', !hasDynamoEndpoint ? 'DynamoDB' : ''].filter(Boolean).join(' & ');
          const estNatProcessingWaste = 18.50;
          wasteItems.push({
            id: `waste-nat-vpce-${natId}`,
            resourceId: natId,
            resourceType: 'nat_gateway',
            resourceName: `${resName} (Missing Free ${missingServices} VPC Endpoint)`,
            region,
            status: 'paying $0.045/GB S3/DynamoDB NAT fee',
            ageDays: 30,
            monthlyWasteCostUsd: estNatProcessingWaste,
            annualWasteCostUsd: Number((estNatProcessingWaste * 12).toFixed(2)),
            detectionReason: `NAT Gateway ${natId} in ${vpcId} does not have a free ${missingServices} Gateway VPC Endpoint attached. Every GB of S3/DynamoDB traffic from private subnets is paying $0.045/GB NAT processing fees instead of $0.00/GB via a Gateway Endpoint.`,
            riskLevel: 'safe',
            preDeletionBackupCommand: `aws ec2 describe-route-tables --region ${region} --filters "Name=vpc-id,Values=${vpcId}"`,
            cliDeleteCommand: `aws ec2 create-vpc-endpoint --region ${region} --vpc-id ${vpcId} --service-name com.amazonaws.${region}.s3 --vpc-endpoint-type Gateway`,
            terraformSnippet: `resource "aws_vpc_endpoint" "s3_free_gateway" {\n  vpc_id            = "${vpcId}"\n  service_name      = "com.amazonaws.${region}.s3"\n  vpc_endpoint_type = "Gateway"\n}`,
            rollbackCommand: `aws ec2 delete-vpc-endpoints --region ${region} --vpc-endpoint-ids <VPCE_ID>`,
            tags: { VpcId: vpcId },
          });
        }
      }
    } catch (e: any) {
      console.warn('Waste scan NAT/VPC Endpoints error:', e?.message || e);
    }

    return wasteItems;
  } catch (err: any) {
    console.error('fetchLiveCloudWaste error:', err?.message || err);
    return [];
  }
}

// ─── 4. Lambda Serverless Live Discovery ──────────────────────────────────────
export async function fetchLiveLambdaFunctions(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<LambdaFunction[]> {
  try {
    const lambda = new LambdaClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });
    const cw = new CloudWatchClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const allFns: any[] = [];
    let nextMarker: string | undefined = undefined;
    do {
      const res: any = await lambda.send(new ListFunctionsCommand({ MaxItems: 50, Marker: nextMarker }));
      if (res.Functions) {
        allFns.push(...res.Functions);
      }
      nextMarker = res.NextMarker;
    } while (nextMarker);

    const functions: LambdaFunction[] = [];

    for (const fn of allFns) {
      const functionName = fn.FunctionName || 'lambda-unknown';
      const functionArn = fn.FunctionArn || `arn:aws:lambda:${region}:000000000000:function:${functionName}`;
      const runtime = fn.Runtime || 'nodejs20.x';
      const memorySizeMb = fn.MemorySize || 128;
      const arch = fn.Architectures?.[0] === 'arm64' ? 'arm64' : 'x86_64';

      // Check Provisioned Concurrency if configured
      let hasProvisionedConcurrency = false;
      let provisionedConcurrencyCount = 0;
      try {
        const pcRes = await lambda.send(
          new ListProvisionedConcurrencyConfigsCommand({ FunctionName: functionName })
        );
        const configs = pcRes.ProvisionedConcurrencyConfigs || [];
        if (configs.length > 0) {
          provisionedConcurrencyCount = configs.reduce(
            (sum, cfg) => sum + (cfg.RequestedProvisionedConcurrentExecutions || 0),
            0
          );
          hasProvisionedConcurrency = provisionedConcurrencyCount > 0;
        }
      } catch {}

      // Attempt to pull real 30-day CloudWatch Invocations and Duration for this Lambda function
      let monthlyInvocations = 0;
      let averageDurationMs = 110;
      try {
        const endTime = new Date();
        const startTime = new Date(endTime.getTime() - 30 * 24 * 60 * 60 * 1000);
        const [invRes, durRes] = await Promise.all([
          cw.send(
            new GetMetricStatisticsCommand({
              Namespace: 'AWS/Lambda',
              MetricName: 'Invocations',
              Dimensions: [{ Name: 'FunctionName', Value: functionName }],
              StartTime: startTime,
              EndTime: endTime,
              Period: 2592000,
              Statistics: ['Sum'],
            })
          ).catch(() => null),
          cw.send(
            new GetMetricStatisticsCommand({
              Namespace: 'AWS/Lambda',
              MetricName: 'Duration',
              Dimensions: [{ Name: 'FunctionName', Value: functionName }],
              StartTime: startTime,
              EndTime: endTime,
              Period: 2592000,
              Statistics: ['Average'],
            })
          ).catch(() => null),
        ]);

        const sumInv = (invRes?.Datapoints || []).reduce((acc, dp) => acc + (dp.Sum || 0), 0);
        const avgDur = durRes?.Datapoints?.[0]?.Average;
        if (typeof sumInv === 'number' && sumInv >= 0) {
          monthlyInvocations = Math.round(sumInv);
        }
        if (typeof avgDur === 'number' && avgDur > 0) {
          averageDurationMs = Math.max(5, Math.round(avgDur));
        }
      } catch {}

      // Only flag memory over-provisioning when memorySizeMb >= 512 and duration is low (< 200ms)
      const isOverProvisionedCandidate = memorySizeMb >= 512 && averageDurationMs < 200;
      const p99MemoryUsedMb = isOverProvisionedCandidate
        ? Math.max(64, Math.round(memorySizeMb * 0.35))
        : Math.round(memorySizeMb * 0.65);

      const gbSeconds = (memorySizeMb / 1024) * (averageDurationMs / 1000) * monthlyInvocations;
      const rate = arch === 'arm64' ? 0.0000133334 : 0.0000166667;
      // Deduct AWS Free Tier (1M requests and 400,000 GB-sec) or set 0 when monthlyInvocations === 0
      const billableRequests = Math.max(0, monthlyInvocations - 1_000_000);
      const billableGbSeconds = Math.max(0, gbSeconds - 400_000);
      const provisionedCost = hasProvisionedConcurrency
        ? (memorySizeMb / 1024) * provisionedConcurrencyCount * 730 * 3600 * 0.0000041667
        : 0;
      const monthlyCostUsd =
        monthlyInvocations === 0 && !hasProvisionedConcurrency
          ? 0
          : Number(((billableRequests / 1_000_000) * 0.20 + billableGbSeconds * rate + provisionedCost).toFixed(2));

      functions.push({
        functionName,
        functionArn,
        runtime,
        memorySizeMb,
        architecture: arch,
        p99MemoryUsedMb,
        averageDurationMs,
        monthlyInvocations,
        hasProvisionedConcurrency,
        provisionedConcurrencyCount,
        monthlyCostUsd,
        environment: functionName.toLowerCase().includes('prod') ? 'production' : 'staging',
        region,
      });
    }

    return functions;
  } catch (err: any) {
    console.error('fetchLiveLambdaFunctions error:', err?.message || err);
    return [];
  }
}

// ─── 5. ElastiCache Clusters Live Discovery ───────────────────────────────────
export interface LiveElastiCacheCluster {
  clusterId: string;
  nodeType: string;
  engine: string;
  engineVersion: string;
  numCacheNodes: number;
  status: string;
  preferredAvailabilityZone: string;
  monthlySpendUsd: number;
}

export async function fetchLiveElastiCacheClusters(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<LiveElastiCacheCluster[]> {
  try {
    const elc = new ElastiCacheClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });
    const cw = new CloudWatchClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const allCacheClusters: any[] = [];
    let nextMarker: string | undefined = undefined;
    do {
      const res: any = await elc.send(new DescribeCacheClustersCommand({ Marker: nextMarker }));
      if (res.CacheClusters) {
        allCacheClusters.push(...res.CacheClusters);
      }
      nextMarker = res.Marker;
    } while (nextMarker);

    const clusters: LiveElastiCacheCluster[] = [];
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 14 * 24 * 60 * 60 * 1000);

    for (const c of allCacheClusters) {
      const clusterId = c.CacheClusterId || 'redis-cluster';
      const nodeType = c.CacheNodeType || 'cache.t3.medium';
      const engine = c.Engine || 'redis';
      const engineVersion = c.EngineVersion || '7.0';
      const numCacheNodes = c.NumCacheNodes || 1;
      const status = c.CacheClusterStatus || 'available';
      const az = c.PreferredAvailabilityZone || `${region}a`;
      const family = nodeType.split('.')[1] || 't3';
      const isRFamily = /^r[0-9]/i.test(family);
      const isMFamily = /^m[0-9]/i.test(family);
      const isGraviton = /g[d]?$/i.test(family);
      const familyMultiplier = isRFamily ? 1.45 : isMFamily ? 1.15 : 1.0;
      const gravitonDiscount = isGraviton ? 0.9 : 1.0;

      let baseHourly = 0.068; // cache.t3.medium
      let memoryGib = 3.09;
      if (nodeType.includes('4xlarge')) { baseHourly = 1.088; memoryGib = isRFamily ? 105 : 64; }
      else if (nodeType.includes('2xlarge')) { baseHourly = 0.544; memoryGib = isRFamily ? 52.8 : 32; }
      else if (nodeType.includes('xlarge')) { baseHourly = 0.272; memoryGib = isRFamily ? 26.3 : 16; }
      else if (nodeType.includes('large')) { baseHourly = 0.136; memoryGib = isRFamily ? 13.07 : 6.38; }
      else if (nodeType.includes('medium')) { baseHourly = 0.068; memoryGib = 3.09; }
      else if (nodeType.includes('small')) { baseHourly = 0.034; memoryGib = 1.37; }
      else if (nodeType.includes('micro')) { baseHourly = 0.017; memoryGib = 0.5; }

      const hourly = Number((baseHourly * familyMultiplier * gravitonDiscount).toFixed(4));
      const monthlySpendUsd = Number((hourly * 730 * numCacheNodes).toFixed(2));

      let peakMemoryPercent = 62;
      let peakCpuPercent = 22;
      try {
        const [cpuRes, memRes] = await Promise.all([
          cw.send(
            new GetMetricStatisticsCommand({
              Namespace: 'AWS/ElastiCache',
              MetricName: 'CPUUtilization',
              Dimensions: [{ Name: 'CacheClusterId', Value: clusterId }],
              StartTime: startTime,
              EndTime: endTime,
              Period: 86400,
              Statistics: ['Maximum'],
            })
          ).catch(() => null),
          cw.send(
            new GetMetricStatisticsCommand({
              Namespace: 'AWS/ElastiCache',
              MetricName: 'DatabaseMemoryUsagePercentage',
              Dimensions: [{ Name: 'CacheClusterId', Value: clusterId }],
              StartTime: startTime,
              EndTime: endTime,
              Period: 86400,
              Statistics: ['Maximum'],
            })
          ).catch(() => null),
        ]);

        const cpuDps = cpuRes?.Datapoints || [];
        if (cpuDps.length > 0) {
          peakCpuPercent = Math.round(cpuDps.reduce((acc, d) => Math.max(acc, d.Maximum || 0), 0));
        }
        const memDps = memRes?.Datapoints || [];
        if (memDps.length > 0) {
          peakMemoryPercent = Math.round(memDps.reduce((acc, d) => Math.max(acc, d.Maximum || 0), 0));
        }
      } catch {}

      clusters.push({
        clusterId,
        name: clusterId,
        environment: clusterId.includes('prod') ? 'production' : 'staging',
        engine: engine === 'memcached' ? 'memcached' : 'redis',
        engineVersion,
        nodeType,
        family,
        isGraviton,
        numNodes: numCacheNodes,
        multiAzEnabled: numCacheNodes > 1,
        monthlyCostUsd: monthlySpendUsd,
        monthlySpendUsd,
        status,
        preferredAvailabilityZone: az,
        memoryGibPerNode: memoryGib,
        totalMemoryGib: Number((memoryGib * numCacheNodes).toFixed(2)),
        peakMemoryPercent,
        peakCpuPercent,
        dataTieringEnabled: false,
        supportsDataTiering: nodeType.includes('r7gd') || nodeType.includes('r6gd'),
        region,
      } as any);
    }

    return clusters;
  } catch (err: any) {
    console.error('fetchLiveElastiCacheClusters error:', err?.message || err);
    return [];
  }
}

// ─── 6. ECS Clusters Live Discovery ───────────────────────────────────────────
export interface LiveEcsCluster {
  clusterArn: string;
  clusterName: string;
  status: string;
  registeredContainerInstancesCount: number;
  runningTasksCount: number;
  pendingTasksCount: number;
  activeServicesCount: number;
}

export async function fetchLiveEcsClusters(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<LiveEcsCluster[]> {
  try {
    const ecs = new ECSClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const clusterArns: string[] = [];
    let nextToken: string | undefined = undefined;
    do {
      const listRes: any = await ecs.send(new ListClustersCommand({ nextToken }));
      if (listRes.clusterArns) {
        clusterArns.push(...listRes.clusterArns);
      }
      nextToken = listRes.nextToken;
    } while (nextToken);

    if (clusterArns.length === 0) return [];

    const describedClusters: LiveEcsCluster[] = [];
    for (let i = 0; i < clusterArns.length; i += 100) {
      const descRes = await ecs.send(
        new DescribeClustersCommand({ clusters: clusterArns.slice(i, i + 100) })
      );
      for (const c of descRes.clusters || []) {
        describedClusters.push({
          clusterArn: c.clusterArn || '',
          clusterName: c.clusterName || 'ecs-cluster',
          status: c.status || 'ACTIVE',
          registeredContainerInstancesCount: c.registeredContainerInstancesCount || 0,
          runningTasksCount: c.runningTasksCount || 0,
          pendingTasksCount: c.pendingTasksCount || 0,
          activeServicesCount: c.activeServicesCount || 0,
        });
      }
    }
    return describedClusters;
  } catch (err: any) {
    console.error('fetchLiveEcsClusters error:', err?.message || err);
    return [];
  }
}

export async function fetchLiveEcsServices(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<any[]> {
  try {
    const ecs = new ECSClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });
    const cw = new CloudWatchClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const clusterArns: string[] = [];
    let clusterNextToken: string | undefined = undefined;
    do {
      const listRes: any = await ecs.send(new ListClustersCommand({ nextToken: clusterNextToken }));
      if (listRes.clusterArns) {
        clusterArns.push(...listRes.clusterArns);
      }
      clusterNextToken = listRes.nextToken;
    } while (clusterNextToken);

    if (clusterArns.length === 0) return [];

    const ecsServices: any[] = [];
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - 14 * 24 * 60 * 60 * 1000);

    for (const clusterArn of clusterArns) {
      const clusterName = clusterArn.split('/').pop() || 'cluster';
      const serviceArns: string[] = [];
      let svcNextToken: string | undefined = undefined;
      do {
        const sList: any = await ecs.send(
          new ListServicesCommand({ cluster: clusterArn, maxResults: 100, nextToken: svcNextToken })
        );
        if (sList.serviceArns) {
          serviceArns.push(...sList.serviceArns);
        }
        svcNextToken = sList.nextToken;
      } while (svcNextToken);

      if (serviceArns.length === 0) continue;

      for (let i = 0; i < serviceArns.length; i += 10) {
        const desc = await ecs.send(
          new DescribeServicesCommand({ cluster: clusterArn, services: serviceArns.slice(i, i + 10) })
        );
        for (const s of desc.services || []) {
          const sName = s.serviceName || 'service';
          const desired = s.desiredCount || 1;
          const running = s.runningCount || 1;
          const hasFargateCp = s.capacityProviderStrategy?.some((cp: any) =>
            cp.capacityProvider?.toUpperCase().includes('FARGATE')
          );
          const hasEc2Cp = s.capacityProviderStrategy?.some((cp: any) =>
            !cp.capacityProvider?.toUpperCase().includes('FARGATE')
          );
          const launchType = s.launchType === 'EC2' || (hasEc2Cp && !hasFargateCp)
            ? 'EC2'
            : (s.launchType === 'FARGATE' || hasFargateCp ? 'FARGATE' : (s.launchType || 'FARGATE')) as any;

          // Inspect real Task Definition for CPU, Memory, and CPU Architecture
          let taskCpu = '1024';
          let taskMemory = '2048';
          let cpuArchitecture: 'ARM64' | 'X86_64' = 'X86_64';
          let taskFamily = sName;
          let taskRevision = 1;
          if (s.taskDefinition) {
            try {
              const tdRes = await ecs.send(
                new DescribeTaskDefinitionCommand({ taskDefinition: s.taskDefinition })
              );
              const td = tdRes.taskDefinition;
              if (td) {
                taskCpu = td.cpu || '1024';
                taskMemory = td.memory || '2048';
                cpuArchitecture =
                  td.runtimePlatform?.cpuArchitecture === 'ARM64' ? 'ARM64' : 'X86_64';
                taskFamily = td.family || sName;
                taskRevision = td.revision || 1;
              }
            } catch {}
          }

          // Inspect Capacity Provider Strategy for FARGATE_SPOT vs FARGATE weights
          const cpStrategy = s.capacityProviderStrategy || [];
          const spotEntry = cpStrategy.find((cp) => cp.capacityProvider === 'FARGATE_SPOT');
          const odEntry = cpStrategy.find((cp) => cp.capacityProvider === 'FARGATE');
          const spotWeight = spotEntry?.weight || 0;
          const onDemandWeight = odEntry?.weight ?? (spotWeight > 0 ? 0 : 1);
          const baseOnDemand = odEntry?.base ?? 1;
          const totalWeight = spotWeight + onDemandWeight;
          const currentSpotPercent = totalWeight > 0 ? Math.round((spotWeight / totalWeight) * 100) : 0;

          // Query 14d CloudWatch CPUUtilization & MemoryUtilization for the service
          const memoryMbNum = parseInt(taskMemory, 10) || 2048;
          let peakCpuPercent = 28;
          let avgCpuPercent = 14;
          let peakMemoryMb = Math.round(memoryMbNum * 0.35);
          let avgMemoryMb = Math.round(memoryMbNum * 0.22);
          try {
            const [cpuMetric, memMetric] = await Promise.all([
              cw.send(
                new GetMetricStatisticsCommand({
                  Namespace: 'AWS/ECS',
                  MetricName: 'CPUUtilization',
                  Dimensions: [
                    { Name: 'ClusterName', Value: clusterName },
                    { Name: 'ServiceName', Value: sName },
                  ],
                  StartTime: startTime,
                  EndTime: endTime,
                  Period: 86400,
                  Statistics: ['Average', 'Maximum'],
                })
              ).catch(() => null),
              cw.send(
                new GetMetricStatisticsCommand({
                  Namespace: 'AWS/ECS',
                  MetricName: 'MemoryUtilization',
                  Dimensions: [
                    { Name: 'ClusterName', Value: clusterName },
                    { Name: 'ServiceName', Value: sName },
                  ],
                  StartTime: startTime,
                  EndTime: endTime,
                  Period: 86400,
                  Statistics: ['Average', 'Maximum'],
                })
              ).catch(() => null),
            ]);

            const cpuDps = cpuMetric?.Datapoints || [];
            if (cpuDps.length > 0) {
              peakCpuPercent = Math.round(cpuDps.reduce((acc, d) => Math.max(acc, d.Maximum || 0), 0));
              avgCpuPercent = Math.round(cpuDps.reduce((acc, d) => acc + (d.Average || 0), 0) / cpuDps.length);
            }
            const memDps = memMetric?.Datapoints || [];
            if (memDps.length > 0) {
              const peakMemPct = memDps.reduce((acc, d) => Math.max(acc, d.Maximum || 0), 0);
              const avgMemPct = memDps.reduce((acc, d) => acc + (d.Average || 0), 0) / memDps.length;
              peakMemoryMb = Math.round((peakMemPct / 100) * memoryMbNum);
              avgMemoryMb = Math.round((avgMemPct / 100) * memoryMbNum);
            }
          } catch {}

          const vCpuCount = (parseInt(taskCpu, 10) || 1024) / 1024;
          const memGbCount = memoryMbNum / 1024;
          const vCpuRate = cpuArchitecture === 'ARM64' ? 0.03238 : 0.04048;
          const memRate = cpuArchitecture === 'ARM64' ? 0.00356 : 0.004445;
          const spotFactor = 1 - (currentSpotPercent / 100) * 0.7;
          const hourly = (vCpuCount * vCpuRate + memGbCount * memRate) * desired * spotFactor;
          const monthlyCostUsd = Number((hourly * 730).toFixed(2));

          ecsServices.push({
            serviceArn: s.serviceArn || '',
            serviceName: sName,
            clusterName,
            environment: sName.includes('prod') ? 'production' : 'staging',
            launchType,
            desiredCount: desired,
            runningCount: running,
            taskDefinition: {
              family: taskFamily,
              revision: taskRevision,
              cpu: taskCpu,
              memory: taskMemory,
              cpuArchitecture,
            },
            telemetry: {
              peakCpuPercent,
              avgCpuPercent,
              peakMemoryMb,
              avgMemoryMb,
            },
            capacityStrategy: {
              baseOnDemand,
              spotWeight,
              onDemandWeight,
              currentSpotPercent,
            },
            monthlyCostUsd,
            region,
          });
        }
      }
    }

    return ecsServices;
  } catch (err: any) {
    console.error('fetchLiveEcsServices error:', err?.message || err);
    return [];
  }
}

// ─── 7. EKS Clusters Live Discovery ───────────────────────────────────────────
export interface LiveEksCluster {
  clusterName: string;
  arn: string;
  version: string;
  status: string;
  endpoint: string;
}

export async function fetchLiveEksClusters(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<LiveEksCluster[]> {
  try {
    const eks = new EKSClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const listRes = await eks.send(new EksListClustersCommand({}));
    const clusterNames = listRes.clusters || [];

    if (clusterNames.length === 0) return [];

    const clusters: LiveEksCluster[] = [];
    for (const name of clusterNames.slice(0, 10)) {
      try {
        const descRes = await eks.send(new DescribeClusterCommand({ name }));
        if (descRes.cluster) {
          clusters.push({
            clusterName: descRes.cluster.name || name,
            arn: descRes.cluster.arn || '',
            version: descRes.cluster.version || '1.29',
            status: descRes.cluster.status || 'ACTIVE',
            endpoint: descRes.cluster.endpoint || '',
          });
        }
      } catch {}
    }

    return clusters;
  } catch (err: any) {
    console.error('fetchLiveEksClusters error:', err?.message || err);
    return [];
  }
}

// ─── 8. CloudWatch Alarms Live Discovery ──────────────────────────────────────
export async function fetchLiveCloudWatchAlarms(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<CloudWatchAlarmItem[]> {
  try {
    const cw = new CloudWatchClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const res = await cw.send(new DescribeAlarmsCommand({ MaxRecords: 50 }));
    const alarms: CloudWatchAlarmItem[] = [];

    for (const a of res.MetricAlarms || []) {
      const alarmName = a.AlarmName || 'alarm';
      const metricName = a.MetricName || 'Metric';
      const namespace = a.Namespace || 'AWS/Custom';
      const stateValue = (a.StateValue === 'ALARM' ? 'ALARM' : a.StateValue === 'OK' ? 'OK' : 'INSUFFICIENT_DATA') as any;

      let service = 'AWS';
      if (namespace.includes('EC2')) service = 'EC2';
      else if (namespace.includes('RDS')) service = 'RDS';
      else if (namespace.includes('Lambda')) service = 'Lambda';
      else if (namespace.includes('NAT')) service = 'NAT Gateway';
      else if (namespace.includes('S3')) service = 'S3';

      alarms.push({
        id: `alm-${alarmName}`,
        alarmName,
        description: a.AlarmDescription || `${metricName} threshold alert in ${namespace}`,
        namespace,
        metricName,
        service,
        stateValue,
        stateReason: a.StateReason || `State: ${stateValue}`,
        severity: stateValue === 'ALARM' ? 'critical' : 'info',
        threshold: a.Threshold || 0,
        comparisonOperator: (a.ComparisonOperator === 'GreaterThanThreshold' || a.ComparisonOperator === 'LessThanThreshold' || a.ComparisonOperator === 'LessThanOrEqualToThreshold')
          ? a.ComparisonOperator
          : 'GreaterThanOrEqualToThreshold',
        evaluationPeriods: a.EvaluationPeriods || 1,
        periodSeconds: a.Period || 300,
        statistic: a.Statistic || 'Average',
        updatedAt: a.StateUpdatedTimestamp ? a.StateUpdatedTimestamp.toISOString() : new Date().toISOString(),
      });
    }

    return alarms;
  } catch (err: any) {
    console.error('fetchLiveCloudWatchAlarms error:', err?.message || err);
    return [];
  }
}

// ─── 8. OpenSearch Domains Live Discovery ─────────────────────────────────────
export async function fetchLiveOpenSearchDomains(
  creds: AssumedCredentials,
  region: string = 'us-east-1'
): Promise<OpenSearchDomain[]> {
  try {
    const client = new OpenSearchClient({
      region,
      credentials: createAwsCredentials(creds),
      ...resolveEndpointConfig(creds),
      maxAttempts: 2,
    });

    const listRes = await client.send(new ListDomainNamesCommand({}));
    const names = (listRes.DomainNames || []).map((d) => d.DomainName).filter(Boolean) as string[];

    if (names.length === 0) return [];

    const descRes = await client.send(new DescribeDomainsCommand({ DomainNames: names }));
    const domains: OpenSearchDomain[] = [];

    for (const d of descRes.DomainStatusList || []) {
      const name = d.DomainName || 'opensearch';
      const clusterConfig = d.ClusterConfig || {};
      const ebsOptions = d.EBSOptions || {};

      const dataNodeType = clusterConfig.InstanceType || 'm5.large.search';
      const dataNodeCount = clusterConfig.InstanceCount || 1;
      const isDataGraviton = dataNodeType.includes('m6g') || dataNodeType.includes('r6g') || dataNodeType.includes('c6g');

      const masterNodeType = clusterConfig.DedicatedMasterType;
      const masterNodeCount = clusterConfig.DedicatedMasterCount || 0;
      const isMasterGraviton = Boolean(masterNodeType && (masterNodeType.includes('m6g') || masterNodeType.includes('r6g')));

      const warmNodeType = clusterConfig.WarmType;
      const warmNodeCount = clusterConfig.WarmCount || 0;

      const hotStorageGb = (ebsOptions.VolumeSize || 100) * dataNodeCount;
      const totalStorageGb = hotStorageGb;

      const isProd = name.toLowerCase().includes('prod');
      const isStage = name.toLowerCase().includes('stage') || name.toLowerCase().includes('stg');

      // Estimate monthly spend
      const dataNodeHourly = isDataGraviton ? 0.12 : 0.142;
      const masterNodeHourly = 0.142;
      const dataNodeMonthly = dataNodeCount * dataNodeHourly * 730;
      const masterNodeMonthly = masterNodeCount * masterNodeHourly * 730;
      const storageMonthly = hotStorageGb * 0.10;
      const monthlyCostUsd = Math.round((dataNodeMonthly + masterNodeMonthly + storageMonthly) * 100) / 100;

      domains.push({
        domainId: d.DomainId || name,
        domainName: name,
        domainArn: d.ARN,
        environment: isProd ? 'production' : (isStage ? 'staging' : 'development'),
        engineVersion: d.EngineVersion || 'OpenSearch_2.11',
        topology: {
          dataNodeType,
          dataNodeCount,
          isDataGraviton,
          masterNodeType,
          masterNodeCount,
          isMasterGraviton,
          warmNodeType,
          warmNodeCount,
        },
        storage: {
          hotStorageGb,
          hotStorageCostPerGbMonth: 0.10,
          warmStorageGb: 0,
          warmStorageCostPerGbMonth: 0.024,
          coldStorageGb: 0,
          coldStorageCostPerGbMonth: 0.008,
          totalStorageGb,
        },
        hasIsmPolicy: false,
        monthlyCostUsd,
        region,
      });
    }

    return domains;
  } catch (err: any) {
    console.error('fetchLiveOpenSearchDomains error:', err?.message || err);
    return [];
  }
}

// ─── 9. Multi-Region Zombie Scanner Re-export ────────────────────────────────
export {
  scanMultiRegionZombieAssets,
  getAvailableAwsRegions,
  type MultiRegionScanResult,
  type MultiRegionZombieItem,
} from './multi-region-scanner';
