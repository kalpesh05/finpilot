import assert from 'assert';
import {
  buildArchitectureTopology,
  generateTopologyMermaid,
  TopologyResourceContext,
} from '../src/lib/aws/topology-engine';

export async function runArchitectureAndReportsTests() {
  console.log('\n--- Running Architecture Topology & Reports Engine Tests ---');

  // 1. Test Demo / Baseline Architecture Topology
  console.log('  Testing baseline architecture topology generation...');
  const baseServiceCostMap = {
    'EC2': 450.0,
    'EBS': 50.0,
    'RDS': 280.0,
    'S3': 40.0,
    'CloudFront': 35.0,
    'Route 53': 2.5,
    'VPC': 65.0,
    'Lambda': 15.0,
  };

  const baselineTopology = buildArchitectureTopology(baseServiceCostMap);
  assert(baselineTopology, 'Topology must be returned');
  assert.strictEqual(baselineTopology.layers.length, 5, 'Must have exactly 5 architecture layers');
  assert(baselineTopology.nodes.length >= 8, 'Must have at least 8 architecture nodes');
  assert(baselineTopology.edges.length >= 8, 'Must have connected topological edges');

  // Verify default region is us-east-1 (never ap-southeast-1 unless requested)
  const nonGlobalNodes = baselineTopology.nodes.filter(
    (n) => n.details.region !== 'Global' && !n.details.region.includes('Global')
  );
  assert(
    nonGlobalNodes.every((n) => n.details.region.includes('us-east-1')),
    'Default region must be us-east-1 across all regional nodes'
  );

  // Verify absence of outdated dummy mock names
  const labelsAndIds = baselineTopology.nodes.map((n) => `${n.id} ${n.label} ${n.details.resourceId}`).join(' ');
  assert(!labelsAndIds.includes('prodrds-db-restored-cluster'), 'Old dummy RDS cluster must not exist');
  assert(!labelsAndIds.includes('Z019283748291'), 'Old dummy Route53 zone must not exist');

  // Verify edge referential integrity (every edge connects existing nodes)
  const nodeIds = new Set(baselineTopology.nodes.map((n) => n.id));
  for (const edge of baselineTopology.edges) {
    assert(nodeIds.has(edge.from), `Edge from '${edge.from}' must reference a valid node`);
    assert(nodeIds.has(edge.to), `Edge to '${edge.to}' must reference a valid node`);
  }

  // 2. Test Multi-Resource Dynamic Live Fleet Ingestion
  console.log('  Testing multi-resource dynamic live fleet mapping...');
  const dynamicContext: TopologyResourceContext = {
    region: 'us-west-2',
    isLiveAws: true,
    ec2FleetCount: 6,
    ec2Fleet: [
      { id: 'i-01111111111111111', name: 'api-server-01', type: 'c6i.2xlarge', cpuAvg: 8.2, monthlyCost: 140 },
      { id: 'i-02222222222222222', name: 'api-server-02', type: 'c6i.2xlarge', cpuAvg: 11.4, monthlyCost: 140 },
      { id: 'i-03333333333333333', name: 'worker-node-01', type: 't4g.xlarge', cpuAvg: 42.0, monthlyCost: 75 },
      { id: 'i-04444444444444444', name: 'worker-node-02', type: 't4g.xlarge', cpuAvg: 38.5, monthlyCost: 75 },
      { id: 'i-05555555555555555', name: 'batch-runner-01', type: 'm5.large', cpuAvg: 19.0, monthlyCost: 65 },
      { id: 'i-06666666666666666', name: 'batch-runner-02', type: 'm5.large', cpuAvg: 22.0, monthlyCost: 65 },
    ],
    auroraClusters: [
      { id: 'aurora-cluster-main', engine: 'aurora-postgresql', engineVersion: '15.4', status: 'available', monthlyCost: 320 },
    ],
    rdsInstances: [
      {
        id: 'rds-analytics-replica',
        engine: 'postgres',
        instanceClass: 'db.m5.xlarge',
        monthlySavingsUsd: 48.0,
        primaryOptimizationAction: 'Upgrade to Graviton3 (db.m7g.xlarge)',
        remediationReason: 'Upgrade x86 db.m5 to Graviton3 for 18% lower cost',
        monthlyCost: 180,
      },
    ],
    s3Buckets: [
      { name: 'prod-media-vault', region: 'us-west-2', currentMonthlySpendUsd: 95.0, objectCount: 450000 },
      { name: 'prod-app-logs', region: 'us-west-2', currentMonthlySpendUsd: 35.0, objectCount: 120000 },
    ],
    lambdaFunctions: [
      { name: 'order-webhook-processor', runtime: 'nodejs20.x', monthlyCostUsd: 18.5 },
      { name: 'image-thumbnail-resizer', runtime: 'python3.11', monthlyCostUsd: 12.0 },
    ],
  };

  const dynamicTopology = buildArchitectureTopology(
    {
      'EC2': 560.0,
      'RDS': 500.0,
      'S3': 130.0,
      'Lambda': 30.5,
      'CloudFront': 45.0,
      'Route 53': 3.0,
      'VPC': 80.0,
      'EBS': 60.0,
    },
    dynamicContext
  );

  assert(dynamicTopology, 'Dynamic topology must be generated');
  assert(dynamicTopology.clusterName.includes('us-west-2'), 'Cluster name must reflect custom region');

  // Verify top EC2 instances are present
  const dynamicNodeIds = new Set(dynamicTopology.nodes.map((n) => n.id));
  assert(dynamicNodeIds.has('ec2-i-01111111111111111'), 'Real EC2 instance 1 must be mapped');
  assert(dynamicNodeIds.has('ec2-i-02222222222222222'), 'Real EC2 instance 2 must be mapped');
  assert(dynamicNodeIds.has('ec2-fleet-remainder'), 'Fleet remainder node must be generated for instances > 4');

  // Verify database nodes
  assert(dynamicNodeIds.has('aurora-aurora-cluster-main'), 'Real Aurora cluster must be mapped');
  assert(dynamicNodeIds.has('rds-rds-analytics-replica'), 'Real RDS instance must be mapped');

  // Verify S3 bucket nodes
  assert(dynamicNodeIds.has('s3-prod-media-vault'), 'Real S3 bucket must be mapped');

  // Verify all dynamic edges have valid source and destination nodes
  for (const edge of dynamicTopology.edges) {
    assert(dynamicNodeIds.has(edge.from), `Dynamic edge from '${edge.from}' must be valid`);
    assert(dynamicNodeIds.has(edge.to), `Dynamic edge to '${edge.to}' must be valid`);
  }

  // 3. Test Mermaid Serialization
  console.log('  Testing Mermaid markdown diagram generation...');
  const mermaid = generateTopologyMermaid(dynamicTopology);
  assert(mermaid.startsWith('```mermaid\nflowchart TD'), 'Mermaid header must be valid flowchart');
  assert(mermaid.includes('subgraph edge'), 'Mermaid must contain edge layer subgraph');
  assert(mermaid.includes('subgraph compute'), 'Mermaid must contain compute layer subgraph');
  assert(mermaid.includes('subgraph database'), 'Mermaid must contain database layer subgraph');
  assert(mermaid.endsWith('```'), 'Mermaid must close code fence');

  // 4. Test Layer Cost Math
  console.log('  Testing layer sum cost math integrity...');
  const computedTotal = dynamicTopology.layers.reduce((sum, l) => sum + l.totalCostUsd, 0);
  const roundedDiff = Math.abs(computedTotal - dynamicTopology.totalMonthlyArchitectureCost);
  assert(roundedDiff < 0.05, `Layer sum ($${computedTotal}) must equal total architecture cost ($${dynamicTopology.totalMonthlyArchitectureCost})`);

  console.log('✅ Architecture Topology & Reports Engine: All tests passed successfully!');
}
