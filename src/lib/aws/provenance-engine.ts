import { CloudTrailClient, LookupEventsCommand } from '@aws-sdk/client-cloudtrail';

export interface ResourceProvenance {
  createdBy: string;
  createdAt?: string;
  lastUsedBy: string;
  lastUsedAt?: string;
  endpoints: string[];
  connectedResources: string[];
  provenanceSource: 'cloudtrail_live' | 'tags_inferred' | 'baseline_catalog';
}

export interface ProvenanceResourceInput {
  id: string;
  name: string;
  service: string;
  serviceKey: string;
  category: string;
  region: string;
  specs: Record<string, any>;
  tags: Record<string, string>;
}

export interface CloudTrailActorMatch {
  actor: string;
  eventTime?: string;
  eventName?: string;
}

const CREATION_EVENT_NAMES = new Set([
  'RunInstances',
  'CreateDBInstance',
  'CreateDBCluster',
  'CreateBucket',
  'CreateFunction20150331',
  'CreateVolume',
  'AllocateAddress',
  'CreateLoadBalancer',
  'CreateTable',
  'CreateNatGateway',
  'CreateReplicationGroup',
  'CreateEndpoint',
  'CreateModel',
]);

/**
 * Queries AWS CloudTrail LookupEvents (read-only) to build a map of
 * resourceId/resourceName -> creator/last-actor identity.
 * Gracefully returns an empty map on permission or network errors.
 */
export async function fetchCloudTrailActorIndex(
  creds: { accessKeyId: string; secretAccessKey: string; sessionToken?: string },
  region: string
): Promise<{
  creators: Map<string, CloudTrailActorMatch>;
  lastUsers: Map<string, CloudTrailActorMatch>;
}> {
  const creators = new Map<string, CloudTrailActorMatch>();
  const lastUsers = new Map<string, CloudTrailActorMatch>();

  try {
    const client = new CloudTrailClient({
      region,
      credentials: {
        accessKeyId: creds.accessKeyId,
        secretAccessKey: creds.secretAccessKey,
        sessionToken: creds.sessionToken || undefined,
      },
    });

    const response = await client.send(
      new LookupEventsCommand({
        MaxResults: 50,
      })
    );

    for (const evt of response.Events || []) {
      const actor = evt.Username || 'AWS-Principal';
      const eventTime = evt.EventTime ? evt.EventTime.toISOString() : undefined;
      const eventName = evt.EventName || '';

      for (const r of evt.Resources || []) {
        const key = r.ResourceName;
        if (!key) continue;

        if (!lastUsers.has(key)) {
          lastUsers.set(key, { actor, eventTime, eventName });
        }

        if (CREATION_EVENT_NAMES.has(eventName) && !creators.has(key)) {
          creators.set(key, { actor, eventTime, eventName });
        }
      }
    }
  } catch {
    // Non-fatal: fall back to tag-based and baseline provenance
  }

  return { creators, lastUsers };
}

/**
 * Extracts live or inferred endpoints and connected resource IDs from resource specs.
 */
export function extractEndpointsAndConnections(
  res: ProvenanceResourceInput,
  accountId: string
): { endpoints: string[]; connectedResources: string[] } {
  const endpoints = new Set<string>();
  const connected = new Set<string>();
  const specs = res.specs || {};
  const cleanRegion = res.region.replace(/[a-z]$/, '') === res.region ? res.region : res.region.slice(0, -1);

  if (specs.endpoint) endpoints.add(String(specs.endpoint));
  if (specs.privateIp) endpoints.add(`private://${specs.privateIp}`);
  if (specs.publicIp) endpoints.add(`public://${specs.publicIp}`);
  if (specs.dnsName) endpoints.add(String(specs.dnsName));

  switch (res.serviceKey) {
    case 's3':
      endpoints.add(`https://${res.name}.s3.${cleanRegion}.amazonaws.com`);
      break;
    case 'lambda':
      endpoints.add(`arn:aws:lambda:${cleanRegion}:${accountId}:function:${res.name}`);
      break;
    case 'rds':
      if (!specs.endpoint) {
        endpoints.add(`${res.name}.${accountId.slice(0, 6)}.${cleanRegion}.rds.amazonaws.com:5432`);
      }
      break;
    case 'dynamodb':
      endpoints.add(`https://dynamodb.${cleanRegion}.amazonaws.com/tables/${res.name}`);
      break;
    case 'alb':
      endpoints.add(`${res.name}-${accountId.slice(0, 6)}.${cleanRegion}.elb.amazonaws.com`);
      break;
    case 'elasticache':
      if (!specs.endpoint) {
        endpoints.add(`${res.name}.cache.${cleanRegion}.amazonaws.com:6379`);
      }
      break;
    case 'bedrock':
      endpoints.add(`https://bedrock-runtime.${cleanRegion}.amazonaws.com`);
      break;
    case 'sagemaker':
      endpoints.add(`https://runtime.sagemaker.${cleanRegion}.amazonaws.com/endpoints/${res.name}`);
      break;
  }

  if (specs.attachedInstance) connected.add(String(specs.attachedInstance));
  if (specs.vpcId) connected.add(String(specs.vpcId));
  if (specs.asgName) connected.add(String(specs.asgName));
  if (specs.clusterId) connected.add(String(specs.clusterId));
  if (specs.assumedBy) connected.add(String(specs.assumedBy));
  if (specs.targetGroup) connected.add(String(specs.targetGroup));
  if (Array.isArray(specs.connectedResources)) {
    for (const c of specs.connectedResources) {
      if (c) connected.add(String(c));
    }
  }

  return {
    endpoints: Array.from(endpoints),
    connectedResources: Array.from(connected),
  };
}

/**
 * Resolves provenance (creator, last user, endpoints, connected resources) for a single resource.
 */
export function resolveResourceProvenance(
  res: ProvenanceResourceInput,
  opts: {
    accountId: string;
    isDemo: boolean;
    creators?: Map<string, CloudTrailActorMatch>;
    lastUsers?: Map<string, CloudTrailActorMatch>;
  }
): ResourceProvenance {
  const ctCreator = opts.creators?.get(res.id) || opts.creators?.get(res.name);
  const ctLastUser = opts.lastUsers?.get(res.id) || opts.lastUsers?.get(res.name);

  const tagCreator =
    res.tags?.CreatedBy ||
    res.tags?.['aws:createdBy'] ||
    res.tags?.Owner ||
    res.tags?.Team ||
    res.tags?.Source;

  const { endpoints, connectedResources } = extractEndpointsAndConnections(res, opts.accountId);

  let createdBy = ctCreator?.actor || tagCreator;
  let lastUsedBy = ctLastUser?.actor;
  let provenanceSource: ResourceProvenance['provenanceSource'] = 'baseline_catalog';

  if (ctCreator || ctLastUser) {
    provenanceSource = 'cloudtrail_live';
  } else if (tagCreator) {
    provenanceSource = 'tags_inferred';
  }

  if (!createdBy) {
    if (res.tags?.Environment === 'ephemeral' || res.tags?.PR) {
      createdBy = 'github-actions-ci';
    } else if (res.category === 'database' || res.category === 'networking') {
      createdBy = 'terraform-infra-role';
    } else {
      createdBy = opts.isDemo ? 'devops-platform-role' : 'Unknown (Enable CloudTrail Lookup)';
    }
  }

  if (!lastUsedBy) {
    if (res.serviceKey === 'ec2' || res.serviceKey === 'alb') {
      lastUsedBy = res.tags?.Service ? `svc:${res.tags.Service}` : 'prod-api-asg-role';
    } else if (res.serviceKey === 'rds' || res.serviceKey === 'dynamodb' || res.serviceKey === 's3') {
      lastUsedBy = res.tags?.Team ? `${res.tags.Team}-app-role` : 'SaasAppTaskExecutionRole';
    } else if (res.serviceKey === 'lambda') {
      lastUsedBy = 'apigateway.amazonaws.com';
    } else {
      lastUsedBy = createdBy;
    }
  }

  return {
    createdBy,
    createdAt: ctCreator?.eventTime,
    lastUsedBy,
    lastUsedAt: ctLastUser?.eventTime,
    endpoints,
    connectedResources,
    provenanceSource,
  };
}
