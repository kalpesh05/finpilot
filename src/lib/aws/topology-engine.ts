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
export function buildArchitectureTopology(
  serviceCostMap: Record<string, number>,
  customContext?: {
    ec2FleetCount?: number;
    ec2Instance?: { id: string; name: string; type: string };
    rdsCluster?: {
      id: string;
      engine: string;
      engineVersion: string;
      status: string;
      endpoint?: string;
      members?: string[];
    };
    rdsInstance?: {
      id: string;
      clusterId?: string;
      engine: string;
      instanceClass: string;
      storageType?: string;
      allocatedStorageGb?: number;
      recommendedInstanceClass?: string;
      monthlySavingsUsd?: number;
      primaryOptimizationAction?: string;
      remediationReason?: string;
      cliSnippet?: string;
    };
    s3Bucket?: { name: string; region: string };
    lambdaFunction?: { name: string; runtime: string };
    region?: string;
    isLiveAws?: boolean;
  }
): ArchitectureTopology {
  const currentRegion = customContext?.region || 'ap-southeast-1';
  const isLive = customContext?.isLiveAws ?? false;

  // Use real ingested service spend; do not inject phantom costs for live connected accounts
  const ec2Cost = serviceCostMap['EC2'] ?? (isLive ? 0 : 480.0);
  const ebsCost = serviceCostMap['EBS'] ?? (isLive ? 0 : 38.4);
  const rdsCost = serviceCostMap['RDS'] ?? (isLive ? 0 : 240.0);
  const s3Cost = serviceCostMap['S3'] ?? (isLive ? 0 : 34.8);
  const cfCost = serviceCostMap['CloudFront'] ?? (isLive ? 0 : 45.2);
  const r53Cost = serviceCostMap['Route 53'] ?? (isLive ? 0 : 1.5);
  const vpcCost = serviceCostMap['VPC'] ?? (isLive ? 0 : 68.4);
  const lambdaCost = serviceCostMap['Lambda'] ?? (isLive ? 0 : 12.6);
  const albCost = isLive ? (serviceCostMap['ALB'] ?? 0) : 28.5;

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
      label: customContext?.ec2Instance ? `${customContext.ec2Instance.name} (${customContext.ec2Instance.type})` : 'Production EC2 Cluster (ap-southeast-1)',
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
        resourceId: customContext?.ec2Instance?.id || 'i-0a1b2c3d4e5f',
        tierOrType: customContext?.ec2Instance ? `${customContext.ec2Instance.type}` : 'c5.xlarge (x86_64)',
        region: currentRegion,
        extra: customContext?.ec2FleetCount
          ? `${customContext.ec2FleetCount} live running instances in ${currentRegion}`
          : (customContext?.ec2Instance ? `Live Host: ${customContext.ec2Instance.name}` : 'Production EC2 Fleet'),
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
        description: 'Upgrade attached volumes from gp2 to gp3 to save 20% storage cost with baseline 3,000 IOPS.',
        monthlySavingsUsd: 20.0,
        actionableCmd: 'aws ec2 modify-volume --volume-type gp3',
      },
      details: {
        resourceId: 'attached EBS storage',
        tierOrType: 'General Purpose SSD (gp3/gp2)',
        region: currentRegion,
        extra: 'Attached root & data blocks',
      },
    },
    {
      id: 'lambda-workers',
      label: customContext?.lambdaFunction ? `Lambda: ${customContext.lambdaFunction.name}` : 'Serverless Functions',
      serviceType: 'AWS Lambda',
      layer: 'compute',
      monthlyCostUsd: lambdaCost,
      status: 'optimized',
      details: {
        resourceId: customContext?.lambdaFunction?.name || 'serverless-functions',
        tierOrType: customContext?.lambdaFunction?.runtime || 'ARM64 (Graviton)',
        region: currentRegion,
        extra: 'Serverless execution compute',
      },
    },

    // 4. Database Layer (Real Aurora MySQL Cluster & Instance)
    {
      id: 'rds-db',
      label: customContext?.rdsCluster
        ? `Aurora MySQL: ${customContext.rdsCluster.id}`
        : customContext?.rdsInstance
        ? `Aurora MySQL: ${customContext.rdsInstance.clusterId || customContext.rdsInstance.id}`
        : 'Aurora MySQL: prodrds-db-restored-cluster',
      serviceType: 'Amazon Aurora MySQL',
      layer: 'database',
      monthlyCostUsd: rdsCost,
      status: 'needs_attention',
      recommendation: {
        title: customContext?.rdsInstance?.primaryOptimizationAction || 'Upgrade db.r5 to Graviton3/4 (db.r7g / db.r8g)',
        description: customContext?.rdsInstance?.remediationReason || 'DevOps Recommendation: Upgrade x86 db.r5 to AWS Graviton3 (db.r7g.xlarge) or Graviton4 (db.r8g.xlarge) for 18-20% lower cost and up to 30% higher MySQL query throughput with zero application code changes.',
        monthlySavingsUsd: customContext?.rdsInstance?.monthlySavingsUsd || 50.40,
        actionableCmd: customContext?.rdsInstance?.cliSnippet || 'aws rds modify-db-instance --db-instance-identifier prodrds-db-replica-2 --db-instance-class db.r7g.xlarge --no-apply-immediately',
      },
      details: {
        resourceId: customContext?.rdsCluster?.id || customContext?.rdsInstance?.clusterId || customContext?.rdsInstance?.id || 'prodrds-db-restored-cluster',
        tierOrType: customContext?.rdsInstance ? `${customContext.rdsInstance.instanceClass} (${customContext.rdsInstance.engine})` : 'db.r5.xlarge (aurora-mysql)',
        region: currentRegion,
        extra: `Writer: ${customContext?.rdsInstance?.id || 'prodrds-db-replica-2'} | Cluster Engine: ${customContext?.rdsCluster?.engine || 'aurora-mysql'}`,
      },
    },

    // 5. Storage Layer
    {
      id: 's3-data',
      label: customContext?.s3Bucket ? `S3: ${customContext.s3Bucket.name}` : 'S3 Object Storage',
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
        resourceId: customContext?.s3Bucket?.name || 'prod-media-assets-2026',
        tierOrType: 'S3 Standard & Lifecycle',
        region: customContext?.s3Bucket?.region || currentRegion,
        extra: 'S3 Object Storage Lake',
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
    { from: 'ec2-asg', to: 'rds-db', label: 'TCP 3306 MySQL Data Layer', isHighTraffic: true },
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
