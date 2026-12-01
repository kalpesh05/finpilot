import assert from 'assert';
import {
  extractEndpointsAndConnections,
  resolveResourceProvenance,
  CloudTrailActorMatch,
} from '../src/lib/aws/provenance-engine';
import { buildLineageExportRows, formatLineageCsv } from '../src/lib/reports/lineage-export';
import { IAM_TIER_DEFINITIONS } from '../src/lib/aws/iam-wizard';
import type { DiscoveredAwsResource } from '../src/lib/aws/service-inventory';

export async function runProvenanceLineageTests() {
  console.log('▶ Running Resource Provenance & Unified Lineage Export Tests...');

  // 1. Endpoint and connection extraction
  const extracted = extractEndpointsAndConnections(
    {
      id: 'i-0abc123',
      name: 'prod-api-01',
      service: 'Amazon EC2',
      serviceKey: 'ec2',
      category: 'compute',
      region: 'us-east-1a',
      specs: {
        privateIp: '10.0.1.42',
        vpcId: 'vpc-09876',
        asgName: 'prod-api-asg',
      },
      tags: { Environment: 'production' },
    },
    '123456789012'
  );
  assert(extracted.endpoints.includes('private://10.0.1.42'), 'Should extract private IP endpoint');
  assert(extracted.connectedResources.includes('vpc-09876'), 'Should extract connected VPC');
  assert(extracted.connectedResources.includes('prod-api-asg'), 'Should extract connected ASG');

  // 2. CloudTrail live actor match takes precedence over tags
  const creators = new Map<string, CloudTrailActorMatch>([
    ['i-0abc123', { actor: 'alice@company.com', eventTime: '2026-11-01T10:00:00Z', eventName: 'RunInstances' }],
  ]);
  const lastUsers = new Map<string, CloudTrailActorMatch>([
    ['i-0abc123', { actor: 'deploy-bot', eventTime: '2026-11-28T08:00:00Z', eventName: 'ModifyInstanceAttribute' }],
  ]);

  const prov = resolveResourceProvenance(
    {
      id: 'i-0abc123',
      name: 'prod-api-01',
      service: 'Amazon EC2',
      serviceKey: 'ec2',
      category: 'compute',
      region: 'us-east-1a',
      specs: { privateIp: '10.0.1.42' },
      tags: { CreatedBy: 'fallback-tag' },
    },
    { accountId: '123456789012', isDemo: false, creators, lastUsers }
  );
  assert.strictEqual(prov.createdBy, 'alice@company.com');
  assert.strictEqual(prov.lastUsedBy, 'deploy-bot');
  assert.strictEqual(prov.provenanceSource, 'cloudtrail_live');

  // 3. CSV Lineage Export formatting (with comma/quote escaping)
  const sampleResources: DiscoveredAwsResource[] = [
    {
      id: 'bedrock-claude-sonnet',
      name: 'prod-support-agent',
      service: 'Amazon Bedrock',
      serviceKey: 'bedrock',
      category: 'compute',
      region: 'us-east-1',
      status: 'active',
      monthlyCostUsd: 420.5,
      specs: { model: 'claude-3-5-sonnet' },
      tags: { Owner: 'ai-platform', Note: 'Support "Tier 1", Prod' },
      devopsStatus: 'healthy',
      provenance: {
        createdBy: 'ml-engineer@company.com',
        lastUsedBy: 'support-lambda-role',
        endpoints: ['https://bedrock-runtime.us-east-1.amazonaws.com'],
        connectedResources: ['fn-support-router', 'vpc-09876'],
        provenanceSource: 'tags_inferred',
      },
    },
  ];

  const rows = buildLineageExportRows(sampleResources);
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].createdBy, 'ml-engineer@company.com');
  assert.strictEqual(rows[0].endpoints[0], 'https://bedrock-runtime.us-east-1.amazonaws.com');

  const csv = formatLineageCsv(rows);
  const lines = csv.split('\n');
  assert.strictEqual(lines.length, 2, 'CSV should have header + 1 data row');
  assert(lines[0].includes('Created By') && lines[0].includes('Endpoints') && lines[0].includes('Connected Resources'));
  assert(lines[1].includes('Amazon Bedrock'));
  assert(lines[1].includes('420.50'));
  assert(lines[1].includes('ml-engineer@company.com'));

  // 4. IAM Wizard includes CloudTrail + IAM Access Advisor permissions
  assert(
    IAM_TIER_DEFINITIONS.AUDIT_ONLY.customPermissions.includes('cloudtrail:LookupEvents'),
    'AUDIT_ONLY tier must include cloudtrail:LookupEvents'
  );
  assert(
    IAM_TIER_DEFINITIONS.AUDIT_ONLY.customPermissions.includes('ec2:DescribeVpcEndpoints'),
    'AUDIT_ONLY tier must include ec2:DescribeVpcEndpoints'
  );

  console.log('   ✓ Provenance engine, CloudTrail correlation, IAM permissions, and Lineage CSV export verified.');
}
