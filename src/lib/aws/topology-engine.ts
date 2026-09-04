export interface TopologyNode {
  id: string;
  label: string;
  serviceType: string;
  layer: 'edge' | 'network' | 'compute' | 'database' | 'storage';
  monthlyCostUsd: number;
  status: 'optimized' | 'needs_attention' | 'idle';
  recommendation?: {
    title: string;
    description: string;
    monthlySavingsUsd: number;
    actionableCmd?: string;
  };
  details: {
    resourceId: string;
    tierOrType: string;
    region: string;
    extra?: string;
  };
}

export interface TopologyEdge {
  from: string;
  to: string;
  label?: string;
  isHighTraffic?: boolean;
}

export interface ArchitectureTopology {
  clusterName: string;
  totalMonthlyArchitectureCost: number;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  layers: {
    id: string;
    name: string;
    description: string;
    totalCostUsd: number;
  }[];
}

/**
 * Builds the interactive cloud architecture topology map with cost overlays.
 */
export function buildArchitectureTopology(serviceCostMap: Record<string, number>): ArchitectureTopology {
  // Service costs with sensible defaults if DB has partial ingest
  const ec2Cost = serviceCostMap['EC2'] || 480.0;
  const ebsCost = serviceCostMap['EBS'] || 38.4;
  const rdsCost = serviceCostMap['RDS'] || 240.0;
  const s3Cost = serviceCostMap['S3'] || 34.8;
  const cfCost = serviceCostMap['CloudFront'] || 45.2;
  const r53Cost = serviceCostMap['Route 53'] || 1.5;
  const vpcCost = serviceCostMap['VPC'] || 68.4; // NAT Gateway
  const lambdaCost = serviceCostMap['Lambda'] || 12.6;
  const albCost = 28.5;

  const nodes: TopologyNode[] = [
    // 1. Edge Layer
    {
      id: 'r53-main',
      label: 'Route 53 DNS',
      serviceType: 'Amazon Route 53',
      layer: 'edge',
      monthlyCostUsd: r53Cost,
      status: 'optimized',
      recommendation: {
        title: 'DNS Query Logging Pruning',
        description: 'Ensure CloudWatch query log retention is set to 14 days to prevent log storage growth.',
        monthlySavingsUsd: 1.2,
      },
      details: {
        resourceId: 'Z019283748291',
        tierOrType: 'Public Hosted Zone',
        region: 'Global',
        extra: '12 active DNS records',
      },
    },
    {
      id: 'cf-cdn',
      label: 'CloudFront CDN',
      serviceType: 'Amazon CloudFront',
      layer: 'edge',
      monthlyCostUsd: cfCost,
      status: 'needs_attention',
      recommendation: {
        title: 'Switch to PriceClass_100',
        description: 'Restricting edge distribution to US, Canada & Europe eliminates higher regional egress rates in South America & Asia.',
        monthlySavingsUsd: 14.5,
        actionableCmd: 'aws cloudfront update-distribution --id E2XXXXXXXX --price-class PriceClass_100',
      },
      details: {
        resourceId: 'E2AB3C4D5E6F7G',
        tierOrType: 'PriceClass_All',
        region: 'Global (Edge)',
        extra: 'Cache Hit Ratio: 78.4%',
      },
    },

    // 2. Network Layer
    {
      id: 'alb-external',
      label: 'Application Load Balancer',
      serviceType: 'Elastic Load Balancing',
      layer: 'network',
      monthlyCostUsd: albCost,
      status: 'optimized',
      details: {
        resourceId: 'app/prod-alb/91823719',
        tierOrType: 'Dual-AZ Application LB',
        region: 'ap-southeast-1',
        extra: '1.2M monthly HTTP requests',
      },
    },
    {
      id: 'nat-gw',
      label: 'VPC NAT Gateway',
      serviceType: 'Amazon VPC',
      layer: 'network',
      monthlyCostUsd: vpcCost,
      status: 'needs_attention',
      recommendation: {
        title: 'Add S3 & DynamoDB Gateway Endpoints',
        description: 'Direct intra-VPC traffic to AWS services over free VPC Gateway Endpoints instead of paying $0.045/GB NAT data processing.',
        monthlySavingsUsd: 32.0,
        actionableCmd: 'aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d --service-name com.amazonaws.ap-southeast-1.s3 --route-table-ids rtb-12345',
      },
      details: {
        resourceId: 'nat-018273645192837',
        tierOrType: 'Managed NAT Gateway',
        region: 'ap-southeast-1a',
        extra: 'Processed 740 GB this month',
      },
    },

    // 3. Compute Layer
    {
      id: 'ec2-asg',
      label: 'Production EC2 Cluster',
      serviceType: 'Amazon EC2',
      layer: 'compute',
      monthlyCostUsd: ec2Cost,
      status: 'needs_attention',
      recommendation: {
        title: 'Upgrade to Graviton (c6g / t4g)',
        description: 'Migrate x86 instances to ARM64 Graviton for 20% lower cost and 40% better throughput.',
        monthlySavingsUsd: 96.0,
      },
      details: {
        resourceId: 'asg-production-api',
        tierOrType: 'c5.xlarge (x86_64)',
        region: 'ap-southeast-1',
        extra: '4 running instances (Avg CPU: 24%)',
      },
    },
    {
      id: 'ebs-vols',
      label: 'EBS Storage Volumes',
      serviceType: 'Amazon EBS',
      layer: 'compute',
      monthlyCostUsd: ebsCost,
      status: 'needs_attention',
      recommendation: {
        title: '1-Click Modernize gp2 to gp3',
        description: 'Upgrade 4 attached volumes from gp2 to gp3 to save 20% storage cost with baseline 3,000 IOPS.',
        monthlySavingsUsd: 20.0,
        actionableCmd: 'aws ec2 modify-volume --volume-id vol-079ca09b078ec7bb5 --volume-type gp3',
      },
      details: {
        resourceId: '4 attached volumes',
        tierOrType: 'General Purpose SSD (gp2)',
        region: 'ap-southeast-1',
        extra: '400 GB allocated capacity',
      },
    },
    {
      id: 'lambda-workers',
      label: 'Serverless Functions',
      serviceType: 'AWS Lambda',
      layer: 'compute',
      monthlyCostUsd: lambdaCost,
      status: 'optimized',
      details: {
        resourceId: '6 microservice functions',
        tierOrType: 'ARM64 (Graviton)',
        region: 'ap-southeast-1',
        extra: '4.2M invocations/mo',
      },
    },

    // 4. Database Layer
    {
      id: 'rds-db',
      label: 'Aurora PostgreSQL DB',
      serviceType: 'Amazon RDS',
      layer: 'database',
      monthlyCostUsd: rdsCost,
      status: 'needs_attention',
      recommendation: {
        title: '1-Year Database Reserved Instance',
        description: 'Steady-state database running 24/7 qualifies for 1-year RI commitment to cut spend by 38%.',
        monthlySavingsUsd: 91.2,
      },
      details: {
        resourceId: 'prod-db-cluster',
        tierOrType: 'db.r6g.large (Multi-AZ)',
        region: 'ap-southeast-1',
        extra: 'Connections: 45 | Storage: 250 GB',
      },
    },

    // 5. Storage Layer
    {
      id: 's3-data',
      label: 'S3 Object Storage',
      serviceType: 'Amazon S3',
      layer: 'storage',
      monthlyCostUsd: s3Cost,
      status: 'needs_attention',
      recommendation: {
        title: 'Lifecycle Rule to Intelligent-Tiering',
        description: 'Auto-transition objects unaccessed after 30 days to save up to 68% on archive storage.',
        monthlySavingsUsd: 11.5,
      },
      details: {
        resourceId: 'prod-media-assets-2026',
        tierOrType: 'S3 Standard',
        region: 'ap-southeast-1',
        extra: '1.4 TB total objects',
      },
    },
  ];

  const edges: TopologyEdge[] = [
    { from: 'r53-main', to: 'cf-cdn', label: 'DNS Alias' },
    { from: 'cf-cdn', to: 'alb-external', label: 'Origin Egress', isHighTraffic: true },
    { from: 'cf-cdn', to: 's3-data', label: 'Static Origin' },
    { from: 'alb-external', to: 'ec2-asg', label: 'Target Group HTTP', isHighTraffic: true },
    { from: 'ec2-asg', to: 'ebs-vols', label: 'Block Storage Attach' },
    { from: 'ec2-asg', to: 'nat-gw', label: 'Outbound Egress' },
    { from: 'ec2-asg', to: 'rds-db', label: 'TCP 5432 Data Layer', isHighTraffic: true },
    { from: 'lambda-workers', to: 'rds-db', label: 'DB Proxy Pool' },
    { from: 'lambda-workers', to: 's3-data', label: 'Read/Write Assets' },
  ];

  const totalCost = nodes.reduce((sum, n) => sum + n.monthlyCostUsd, 0);

  const layers = [
    {
      id: 'edge',
      name: 'Edge & DNS Layer',
      description: 'Route 53 DNS routing and CloudFront Global Edge Caching',
      totalCostUsd: r53Cost + cfCost,
    },
    {
      id: 'network',
      name: 'VPC & Networking Layer',
      description: 'Application Load Balancer and NAT Gateway routing',
      totalCostUsd: albCost + vpcCost,
    },
    {
      id: 'compute',
      name: 'Compute & Containers Layer',
      description: 'Auto Scaling EC2 instances, EBS volumes, and Lambda functions',
      totalCostUsd: ec2Cost + ebsCost + lambdaCost,
    },
    {
      id: 'database',
      name: 'Database Layer',
      description: 'Multi-AZ Aurora PostgreSQL cluster',
      totalCostUsd: rdsCost,
    },
    {
      id: 'storage',
      name: 'Object Storage Layer',
      description: 'Amazon S3 buckets and asset archives',
      totalCostUsd: s3Cost,
    },
  ];

  return {
    clusterName: 'Production AWS Architecture',
    totalMonthlyArchitectureCost: Math.round(totalCost * 100) / 100,
    nodes,
    edges,
    layers,
  };
}

/**
 * Serializes the architecture topology into a production-ready Mermaid diagram
 * complete with tier subgraphs, dollar costs, and connection flows.
 */
export function generateTopologyMermaid(topology: ArchitectureTopology): string {
  let md = '```mermaid\nflowchart TD\n';

  const layerNames: Record<string, string> = {
    edge: 'Edge & DNS Layer',
    network: 'VPC & Networking Layer',
    compute: 'Compute & Containers Layer',
    database: 'Databases & In-Memory Layer',
    storage: 'Object Storage & Backups',
  };

  topology.layers.forEach((layer) => {
    const layerNodes = topology.nodes.filter((n) => n.layer === layer.id);
    if (layerNodes.length > 0) {
      md += `    subgraph ${layer.id}["${layerNames[layer.id] || layer.name} ($${layer.totalCostUsd.toFixed(2)}/mo)"]\n`;
      layerNodes.forEach((n) => {
        const safeId = n.id.replace(/-/g, '_');
        const statusBadge = n.status === 'optimized' ? '🟢' : n.status === 'needs_attention' ? '⚠️' : '💤';
        md += `        ${safeId}["${statusBadge} ${n.label}<br/><b>$${n.monthlyCostUsd.toFixed(2)}/mo</b>"]\n`;
      });
      md += '    end\n\n';
    }
  });

  topology.edges.forEach((edge) => {
    const safeFrom = edge.from.replace(/-/g, '_');
    const safeTo = edge.to.replace(/-/g, '_');
    if (edge.label) {
      md += `    ${safeFrom} -->|"${edge.label}"| ${safeTo}\n`;
    } else {
      md += `    ${safeFrom} --> ${safeTo}\n`;
    }
  });

  md += '```';
  return md;
}
