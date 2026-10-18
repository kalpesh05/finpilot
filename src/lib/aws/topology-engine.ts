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

export interface TopologyResourceContext {
  region?: string;
  isLiveAws?: boolean;
  ec2FleetCount?: number;
  ec2Fleet?: Array<{
    id: string;
    name?: string;
    type?: string;
    state?: string;
    monthlyCost?: number;
    cpuAvg?: number;
    architecture?: string;
  }>;
  ec2Instance?: { id: string; name: string; type: string };
  rdsCluster?: {
    id: string;
    engine: string;
    engineVersion: string;
    status: string;
    endpoint?: string;
    members?: string[];
  };
  auroraClusters?: Array<{
    id: string;
    engine: string;
    engineVersion?: string;
    status?: string;
    endpoint?: string;
    members?: string[];
    monthlyCost?: number;
  }>;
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
  rdsInstances?: Array<{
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
    monthlyCost?: number;
  }>;
  s3Bucket?: { name: string; region: string };
  s3Buckets?: Array<{
    name: string;
    region?: string;
    currentMonthlySpendUsd?: number;
    objectCount?: number;
  }>;
  lambdaFunction?: { name: string; runtime: string };
  lambdaFunctions?: Array<{
    name: string;
    runtime?: string;
    monthlyCostUsd?: number;
  }>;
  ecsServices?: Array<{
    serviceName: string;
    clusterName: string;
    taskCount: number;
    launchType: string;
  }>;
}

/**
 * Builds the interactive cloud architecture topology map with cost overlays.
 * Dynamically ingests real multi-tier fleet telemetry or produces a verified,
 * coherent cloud architecture map.
 */
export function buildArchitectureTopology(
  serviceCostMap: Record<string, number>,
  customContext?: TopologyResourceContext
): ArchitectureTopology {
  const currentRegion = customContext?.region || 'us-east-1';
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

  const nodes: TopologyNode[] = [];
  const edges: TopologyEdge[] = [];

  // ==========================================
  // 1. EDGE LAYER (Route 53 & CloudFront)
  // ==========================================
  const r53NodeId = 'r53-main';
  nodes.push({
    id: r53NodeId,
    label: 'Route 53 Public DNS',
    serviceType: 'Amazon Route 53',
    layer: 'edge',
    monthlyCostUsd: r53Cost,
    status: 'optimized',
    recommendation: {
      title: 'DNS Query Logging Retention',
      description: 'Ensure CloudWatch DNS query log retention is set to 14 days to prevent runaway log storage fees.',
      monthlySavingsUsd: 1.2,
    },
    details: {
      resourceId: 'Z03847291EXAMPLE',
      tierOrType: 'Public Hosted Zone',
      region: 'Global',
      extra: 'Primary DNS & Latency-Based Routing',
    },
  });

  const cfNodeId = 'cf-cdn';
  nodes.push({
    id: cfNodeId,
    label: 'CloudFront Global CDN',
    serviceType: 'Amazon CloudFront',
    layer: 'edge',
    monthlyCostUsd: cfCost,
    status: cfCost > 30 ? 'needs_attention' : 'optimized',
    recommendation: {
      title: 'Switch to PriceClass_100',
      description: 'Restricting edge distribution to US, Canada & Europe eliminates higher regional egress rates in South America & Asia.',
      monthlySavingsUsd: Math.round(cfCost * 0.32 * 100) / 100,
      actionableCmd: 'aws cloudfront update-distribution --id E2V08XEXAMPLE --price-class PriceClass_100',
    },
    details: {
      resourceId: 'E2V08XEXAMPLE',
      tierOrType: 'PriceClass_All (Global Edge)',
      region: 'Global',
      extra: 'Multi-Edge TLS 1.3 Caching & Origin Shield',
    },
  });

  edges.push({ from: r53NodeId, to: cfNodeId, label: 'DNS Alias Routing' });

  // ==========================================
  // 2. NETWORK LAYER (ALB, NAT Gateway, VPC Endpoints)
  // ==========================================
  const albNodeId = 'alb-external';
  nodes.push({
    id: albNodeId,
    label: 'Application Load Balancer',
    serviceType: 'Elastic Load Balancing',
    layer: 'network',
    monthlyCostUsd: albCost,
    status: 'optimized',
    details: {
      resourceId: 'app/prod-alb-external/5b92f7c0a1e3',
      tierOrType: 'Dual-AZ Application Load Balancer',
      region: currentRegion,
      extra: 'HTTP/2 & WAF Integrated Ingress',
    },
  });

  const natNodeId = 'nat-gw';
  nodes.push({
    id: natNodeId,
    label: 'VPC NAT Gateway',
    serviceType: 'Amazon VPC',
    layer: 'network',
    monthlyCostUsd: vpcCost,
    status: vpcCost > 30 ? 'needs_attention' : 'optimized',
    recommendation: {
      title: 'Add S3 & DynamoDB Gateway Endpoints',
      description: 'Direct intra-VPC traffic to S3 & DynamoDB over free VPC Gateway Endpoints instead of paying $0.045/GB NAT data processing.',
      monthlySavingsUsd: Math.round(Math.min(vpcCost * 0.45, 32.0) * 100) / 100,
      actionableCmd: `aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d --service-name com.amazonaws.${currentRegion}.s3`,
    },
    details: {
      resourceId: 'nat-0a1b2c3d4e5f6g7h8',
      tierOrType: 'Managed VPC NAT Gateway',
      region: `${currentRegion}a`,
      extra: 'Outbound Secure Egress for Private Subnets',
    },
  });

  const vpceNodeId = 'vpce-gateway';
  nodes.push({
    id: vpceNodeId,
    label: 'S3 VPC Gateway Endpoint',
    serviceType: 'Amazon VPC',
    layer: 'network',
    monthlyCostUsd: 0.0,
    status: 'optimized',
    details: {
      resourceId: 'vpce-0b9a8c7d6e5f4a3b2',
      tierOrType: 'Gateway VPC Endpoint',
      region: currentRegion,
      extra: 'Free Intra-VPC Direct Routing ($0.00/GB)',
    },
  });

  edges.push({ from: cfNodeId, to: albNodeId, label: 'Origin HTTPS Ingress', isHighTraffic: true });

  // ==========================================
  // 3. COMPUTE LAYER (EC2 Fleet, ECS, Lambda, EBS)
  // ==========================================
  const computeNodeIds: string[] = [];

  const liveEc2Fleet = customContext?.ec2Fleet || [];
  if (liveEc2Fleet.length > 0) {
    // Render up to 4 real running instances individually, then aggregate remainder
    const displayFleet = liveEc2Fleet.slice(0, 4);
    const remainderFleet = liveEc2Fleet.slice(4);

    displayFleet.forEach((inst, idx) => {
      const instNodeId = `ec2-${inst.id}`;
      computeNodeIds.push(instNodeId);
      const isX86 = !inst.type?.includes('g') && !inst.architecture?.includes('arm');
      const isUnderutilized = (inst.cpuAvg ?? 25) < 15;
      const status: TopologyNode['status'] = isUnderutilized || isX86 ? 'needs_attention' : 'optimized';

      const instCost = inst.monthlyCost ?? (ec2Cost > 0 ? Math.round((ec2Cost / liveEc2Fleet.length) * 100) / 100 : 70.0);
      const rec = isX86
        ? {
            title: 'Upgrade to AWS Graviton3',
            description: `Migrate ${inst.type || 'x86'} to Graviton (${inst.type?.replace(/^[a-z]+/, (f) => f.charAt(0) + '7g') || 't4g.xlarge'}) for 20% lower cost and higher throughput.`,
            monthlySavingsUsd: Math.round(instCost * 0.20 * 100) / 100,
            actionableCmd: `aws ec2 modify-instance-attribute --instance-id ${inst.id} --instance-type ...`,
          }
        : undefined;

      nodes.push({
        id: instNodeId,
        label: `${inst.name || `Host #${idx + 1}`} (${inst.type || 't3.large'})`,
        serviceType: 'Amazon EC2',
        layer: 'compute',
        monthlyCostUsd: instCost,
        status,
        recommendation: rec,
        details: {
          resourceId: inst.id,
          tierOrType: `${inst.type || 't3.large'} (${inst.architecture || (isX86 ? 'x86_64' : 'arm64')})`,
          region: currentRegion,
          extra: inst.cpuAvg !== undefined ? `CPU Avg: ${inst.cpuAvg.toFixed(1)}%` : 'State: running',
        },
      });
    });

    if (remainderFleet.length > 0) {
      const remainderNodeId = 'ec2-fleet-remainder';
      computeNodeIds.push(remainderNodeId);
      const remainderCost = remainderFleet.reduce((sum, i) => sum + (i.monthlyCost || 70.0), 0);
      nodes.push({
        id: remainderNodeId,
        label: `+${remainderFleet.length} Additional EC2 Instances`,
        serviceType: 'Amazon EC2 Auto Scaling',
        layer: 'compute',
        monthlyCostUsd: Math.round(remainderCost * 100) / 100,
        status: 'optimized',
        details: {
          resourceId: `${remainderFleet.length} active instances`,
          tierOrType: 'Multi-AZ Auto Scaling Group',
          region: currentRegion,
          extra: `Fleet total: ${liveEc2Fleet.length} running instances`,
        },
      });
    }
  } else if (customContext?.ec2Instance) {
    const inst = customContext.ec2Instance;
    const instNodeId = `ec2-${inst.id}`;
    computeNodeIds.push(instNodeId);
    nodes.push({
      id: instNodeId,
      label: `${inst.name} (${inst.type})`,
      serviceType: 'Amazon EC2',
      layer: 'compute',
      monthlyCostUsd: ec2Cost,
      status: 'needs_attention',
      recommendation: {
        title: 'Upgrade to AWS Graviton3',
        description: `Modernize ${inst.type} to ARM64 Graviton for 20% lower cost and higher compute performance.`,
        monthlySavingsUsd: Math.round(ec2Cost * 0.20 * 100) / 100,
        actionableCmd: `aws ec2 modify-instance-attribute --instance-id ${inst.id}`,
      },
      details: {
        resourceId: inst.id,
        tierOrType: inst.type,
        region: currentRegion,
        extra: 'Primary Compute Workload',
      },
    });
  } else {
    // High-fidelity standard enterprise demo compute fleet
    const webAsgId = 'ec2-web-asg';
    const workerAsgId = 'ec2-worker-fleet';
    computeNodeIds.push(webAsgId, workerAsgId);

    nodes.push({
      id: webAsgId,
      label: 'API & Web ASG Fleet (c6i.xlarge)',
      serviceType: 'Amazon EC2 Auto Scaling',
      layer: 'compute',
      monthlyCostUsd: Math.round(ec2Cost * 0.65 * 100) / 100,
      status: 'needs_attention',
      recommendation: {
        title: 'Upgrade Web ASG to Graviton3 (c7g.xlarge)',
        description: 'Drop-in migration from Intel c6i to AWS Graviton3 reduces monthly EC2 compute cost by 20% with zero application code changes.',
        monthlySavingsUsd: Math.round(ec2Cost * 0.65 * 0.20 * 100) / 100,
        actionableCmd: 'aws autoscaling update-auto-scaling-group --auto-scaling-group-name prod-web-asg --launch-template LaunchTemplateName=prod-web-c7g',
      },
      details: {
        resourceId: 'asg-prod-web-services',
        tierOrType: 'c6i.xlarge (4 vCPU, 8 GB RAM)',
        region: currentRegion,
        extra: '4 running instances across us-east-1a & us-east-1b',
      },
    });

    nodes.push({
      id: workerAsgId,
      label: 'Async Processing Fleet (t4g.xlarge)',
      serviceType: 'Amazon EC2 Auto Scaling',
      layer: 'compute',
      monthlyCostUsd: Math.round(ec2Cost * 0.35 * 100) / 100,
      status: 'optimized',
      details: {
        resourceId: 'asg-prod-worker-fleet',
        tierOrType: 't4g.xlarge (ARM64 Graviton2)',
        region: currentRegion,
        extra: '2 running instances & SQS message consumers',
      },
    });
  }

  // EBS Volumes Node
  const ebsNodeId = 'ebs-vols';
  nodes.push({
    id: ebsNodeId,
    label: 'EBS Storage Volumes (gp3)',
    serviceType: 'Amazon EBS',
    layer: 'compute',
    monthlyCostUsd: ebsCost,
    status: ebsCost > 30 ? 'needs_attention' : 'optimized',
    recommendation: {
      title: '1-Click Modernize gp2 to gp3',
      description: 'Upgrade attached block volumes from gp2 to gp3 to save 20% on storage with baseline 3,000 IOPS included.',
      monthlySavingsUsd: Math.round(ebsCost * 0.20 * 100) / 100,
      actionableCmd: 'aws ec2 modify-volume --volume-type gp3',
    },
    details: {
      resourceId: 'Attached Root & Data Volumes',
      tierOrType: 'General Purpose SSD (gp3/gp2)',
      region: currentRegion,
      extra: 'Attached NVMe/EBS high-durability volumes',
    },
  });

  // Lambda Serverless Workers Node
  const liveLambdas = customContext?.lambdaFunctions || [];
  const lambdaNodeId = 'lambda-workers';
  computeNodeIds.push(lambdaNodeId);

  if (liveLambdas.length > 0) {
    const topLambda = liveLambdas[0];
    nodes.push({
      id: lambdaNodeId,
      label: `Lambda: ${topLambda.name}`,
      serviceType: 'AWS Lambda',
      layer: 'compute',
      monthlyCostUsd: lambdaCost,
      status: 'optimized',
      details: {
        resourceId: topLambda.name,
        tierOrType: `${topLambda.runtime || 'nodejs20.x'} (ARM64 Graviton)`,
        region: currentRegion,
        extra: `${liveLambdas.length} active serverless functions`,
      },
    });
  } else if (customContext?.lambdaFunction) {
    nodes.push({
      id: lambdaNodeId,
      label: `Lambda: ${customContext.lambdaFunction.name}`,
      serviceType: 'AWS Lambda',
      layer: 'compute',
      monthlyCostUsd: lambdaCost,
      status: 'optimized',
      details: {
        resourceId: customContext.lambdaFunction.name,
        tierOrType: customContext.lambdaFunction.runtime,
        region: currentRegion,
        extra: 'Serverless Event Worker',
      },
    });
  } else {
    nodes.push({
      id: lambdaNodeId,
      label: 'Async Event Workers (AWS Lambda)',
      serviceType: 'AWS Lambda',
      layer: 'compute',
      monthlyCostUsd: lambdaCost,
      status: 'optimized',
      details: {
        resourceId: 'order-processor-fn',
        tierOrType: 'ARM64 Graviton Serverless',
        region: currentRegion,
        extra: 'EventBridge & SQS Triggered Tasks',
      },
    });
  }

  // Connect ALB to each compute node
  computeNodeIds.forEach((cId) => {
    edges.push({ from: albNodeId, to: cId, label: 'Target Group HTTP', isHighTraffic: true });
    edges.push({ from: cId, to: natNodeId, label: 'Outbound Egress' });
    edges.push({ from: cId, to: ebsNodeId, label: 'Block Storage' });
  });

  // ==========================================
  // 4. DATABASE LAYER (Aurora, RDS, ElastiCache)
  // ==========================================
  const dbNodeIds: string[] = [];

  const liveClusters = customContext?.auroraClusters || [];
  const liveRdsList = customContext?.rdsInstances || [];

  if (liveClusters.length > 0) {
    liveClusters.slice(0, 2).forEach((cluster) => {
      const clusterNodeId = `aurora-${cluster.id}`;
      dbNodeIds.push(clusterNodeId);
      nodes.push({
        id: clusterNodeId,
        label: `Aurora: ${cluster.id}`,
        serviceType: 'Amazon Aurora',
        layer: 'database',
        monthlyCostUsd: cluster.monthlyCost ?? Math.round((rdsCost * 0.70) * 100) / 100,
        status: 'optimized',
        details: {
          resourceId: cluster.id,
          tierOrType: `${cluster.engine} (${cluster.engineVersion || 'v15'})`,
          region: currentRegion,
          extra: `Status: ${cluster.status} | Multi-AZ Clustered Storage`,
        },
      });
    });
  }

  if (liveRdsList.length > 0) {
    liveRdsList.slice(0, 2).forEach((rds) => {
      const rdsNodeId = `rds-${rds.id}`;
      dbNodeIds.push(rdsNodeId);
      const isGraviton = rds.instanceClass?.includes('g');
      const status: TopologyNode['status'] = !isGraviton || rds.monthlySavingsUsd ? 'needs_attention' : 'optimized';

      nodes.push({
        id: rdsNodeId,
        label: `RDS: ${rds.id}`,
        serviceType: 'Amazon RDS',
        layer: 'database',
        monthlyCostUsd: rds.monthlyCost ?? Math.round((rdsCost * 0.30) * 100) / 100,
        status,
        recommendation: rds.monthlySavingsUsd
          ? {
              title: rds.primaryOptimizationAction || 'Upgrade to Graviton (db.r7g / db.m7g)',
              description: rds.remediationReason || 'Upgrade to Graviton for 18-20% lower cost and higher throughput.',
              monthlySavingsUsd: rds.monthlySavingsUsd,
              actionableCmd: rds.cliSnippet,
            }
          : undefined,
        details: {
          resourceId: rds.id,
          tierOrType: `${rds.instanceClass} (${rds.engine})`,
          region: currentRegion,
          extra: `Allocated: ${rds.allocatedStorageGb || 100} GB ${rds.storageType || 'gp3'}`,
        },
      });
    });
  }

  // If no live DBs found, render standard clean enterprise database setup
  if (dbNodeIds.length === 0) {
    const auroraNodeId = 'aurora-pg-prod';
    const redisNodeId = 'redis-cache-prod';
    dbNodeIds.push(auroraNodeId, redisNodeId);

    nodes.push({
      id: auroraNodeId,
      label: 'Aurora PostgreSQL Multi-AZ Cluster',
      serviceType: 'Amazon Aurora PostgreSQL',
      layer: 'database',
      monthlyCostUsd: Math.round(rdsCost * 0.78 * 100) / 100,
      status: 'needs_attention',
      recommendation: {
        title: 'Upgrade Aurora to Graviton3 (db.r7g.xlarge)',
        description: 'Upgrade x86 db.r6i instance to AWS Graviton3 for 18% lower compute spend and up to 30% higher PostgreSQL TPS throughput.',
        monthlySavingsUsd: Math.round(rdsCost * 0.78 * 0.18 * 100) / 100,
        actionableCmd: 'aws rds modify-db-instance --db-instance-identifier aurora-pg-prod-writer --db-instance-class db.r7g.xlarge --no-apply-immediately',
      },
      details: {
        resourceId: 'aurora-pg-cluster-prod',
        tierOrType: 'db.r6i.xlarge (Aurora v15.4)',
        region: currentRegion,
        extra: 'Multi-AZ Writer + Read Replica Cluster',
      },
    });

    nodes.push({
      id: redisNodeId,
      label: 'ElastiCache Redis In-Memory Tier',
      serviceType: 'Amazon ElastiCache',
      layer: 'database',
      monthlyCostUsd: Math.round(rdsCost * 0.22 * 100) / 100,
      status: 'optimized',
      details: {
        resourceId: 'redis-session-cache-001',
        tierOrType: 'cache.r7g.large (Graviton3 Redis 7.1)',
        region: currentRegion,
        extra: 'Multi-AZ Redis Cluster with Auto-Failover',
      },
    });
  }

  // Connect compute nodes to database nodes
  computeNodeIds.forEach((cId) => {
    dbNodeIds.forEach((dId) => {
      edges.push({ from: cId, to: dId, label: 'TCP Data Flow', isHighTraffic: true });
    });
  });

  // ==========================================
  // 5. STORAGE LAYER (S3 Buckets & Vaults)
  // ==========================================
  const liveS3Buckets = customContext?.s3Buckets || [];
  const storageNodeIds: string[] = [];

  if (liveS3Buckets.length > 0) {
    liveS3Buckets.slice(0, 3).forEach((bucket) => {
      const bNodeId = `s3-${bucket.name.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      storageNodeIds.push(bNodeId);
      nodes.push({
        id: bNodeId,
        label: `S3: ${bucket.name}`,
        serviceType: 'Amazon S3',
        layer: 'storage',
        monthlyCostUsd: bucket.currentMonthlySpendUsd ?? Math.round((s3Cost / liveS3Buckets.length) * 100) / 100,
        status: 'needs_attention',
        recommendation: {
          title: 'Enable S3 Intelligent-Tiering',
          description: 'Auto-transition objects unaccessed after 30 days to save up to 68% on infrequent access storage.',
          monthlySavingsUsd: Math.round(((bucket.currentMonthlySpendUsd || 20) * 0.35) * 100) / 100,
        },
        details: {
          resourceId: bucket.name,
          tierOrType: 'S3 Standard & Lifecycle',
          region: bucket.region || currentRegion,
          extra: bucket.objectCount ? `${bucket.objectCount.toLocaleString()} objects stored` : 'Object Storage Lake',
        },
      });
    });
  } else if (customContext?.s3Bucket) {
    const bNodeId = 's3-data';
    storageNodeIds.push(bNodeId);
    nodes.push({
      id: bNodeId,
      label: `S3: ${customContext.s3Bucket.name}`,
      serviceType: 'Amazon S3',
      layer: 'storage',
      monthlyCostUsd: s3Cost,
      status: 'needs_attention',
      recommendation: {
        title: 'Enable S3 Intelligent-Tiering',
        description: 'Auto-transition objects unaccessed after 30 days to save up to 68% on archive storage.',
        monthlySavingsUsd: Math.round(s3Cost * 0.35 * 100) / 100,
      },
      details: {
        resourceId: customContext.s3Bucket.name,
        tierOrType: 'S3 Standard & Lifecycle',
        region: customContext.s3Bucket.region || currentRegion,
        extra: 'S3 Object Storage Lake',
      },
    });
  } else {
    const primaryS3Id = 's3-primary-vault';
    const backupS3Id = 's3-backups-archive';
    storageNodeIds.push(primaryS3Id, backupS3Id);

    nodes.push({
      id: primaryS3Id,
      label: 'Primary Data Lake (S3 Standard)',
      serviceType: 'Amazon S3',
      layer: 'storage',
      monthlyCostUsd: Math.round(s3Cost * 0.75 * 100) / 100,
      status: 'needs_attention',
      recommendation: {
        title: 'Auto-Transition to Intelligent-Tiering',
        description: '68% of objects in Standard storage have not been accessed in over 90 days. Transition to Intelligent-Tiering to cut storage bills.',
        monthlySavingsUsd: Math.round(s3Cost * 0.75 * 0.40 * 100) / 100,
      },
      details: {
        resourceId: 'prod-customer-assets-vault-2026',
        tierOrType: 'S3 Intelligent-Tiering',
        region: currentRegion,
        extra: 'Customer Assets Lake (18.4 TB stored)',
      },
    });

    nodes.push({
      id: backupS3Id,
      label: 'Automated Backups & Glacier Archive',
      serviceType: 'Amazon S3 Glacier',
      layer: 'storage',
      monthlyCostUsd: Math.round(s3Cost * 0.25 * 100) / 100,
      status: 'optimized',
      details: {
        resourceId: 'prod-backup-snapshots-glacier',
        tierOrType: 'Glacier Flexible Retrieval',
        region: currentRegion,
        extra: '7-year regulatory compliance archives',
      },
    });
  }

  // Connect CDN to primary S3 bucket for static origin
  if (storageNodeIds[0]) {
    edges.push({ from: cfNodeId, to: storageNodeIds[0], label: 'Static Asset Origin' });
  }

  // Connect compute & Lambda to storage
  computeNodeIds.forEach((cId) => {
    if (storageNodeIds[0]) {
      edges.push({ from: cId, to: storageNodeIds[0], label: 'Read/Write Assets' });
    }
  });

  // Connect VPC Endpoint to primary S3 bucket
  if (storageNodeIds[0]) {
    edges.push({ from: vpceNodeId, to: storageNodeIds[0], label: 'Gateway Endpoint Route' });
  }

  // Calculate totals and layer summaries
  const totalCost = nodes.reduce((sum, n) => sum + n.monthlyCostUsd, 0);

  const getLayerSpend = (lId: string) =>
    Math.round(nodes.filter((n) => n.layer === lId).reduce((sum, n) => sum + n.monthlyCostUsd, 0) * 100) / 100;

  const layers = [
    {
      id: 'edge',
      name: 'Edge & DNS Layer',
      description: 'Route 53 DNS routing and CloudFront Global Edge Caching',
      totalCostUsd: getLayerSpend('edge'),
    },
    {
      id: 'network',
      name: 'VPC & Networking Layer',
      description: 'Application Load Balancer, VPC NAT Gateways, and Gateway Endpoints',
      totalCostUsd: getLayerSpend('network'),
    },
    {
      id: 'compute',
      name: 'Compute & Containers Layer',
      description: 'Auto Scaling EC2 instances, EBS block volumes, and Lambda functions',
      totalCostUsd: getLayerSpend('compute'),
    },
    {
      id: 'database',
      name: 'Databases & In-Memory Layer',
      description: 'Multi-AZ Aurora clusters, RDS instances, and ElastiCache Redis',
      totalCostUsd: getLayerSpend('database'),
    },
    {
      id: 'storage',
      name: 'Object Storage & Backups',
      description: 'Amazon S3 buckets and asset archives',
      totalCostUsd: getLayerSpend('storage'),
    },
  ];

  return {
    clusterName: isLive ? `Production AWS Architecture (${currentRegion})` : `Enterprise Cloud Architecture (${currentRegion})`,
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
        const safeId = n.id.replace(/[^a-zA-Z0-9_]/g, '_');
        const statusBadge = n.status === 'optimized' ? '🟢' : n.status === 'needs_attention' ? '⚠️' : '💤';
        const safeLabel = n.label.replace(/"/g, "'");
        md += `        ${safeId}["${statusBadge} ${safeLabel}<br/><b>$${n.monthlyCostUsd.toFixed(2)}/mo</b>"]\n`;
      });
      md += '    end\n\n';
    }
  });

  topology.edges.forEach((edge) => {
    const safeFrom = edge.from.replace(/[^a-zA-Z0-9_]/g, '_');
    const safeTo = edge.to.replace(/[^a-zA-Z0-9_]/g, '_');
    if (edge.label) {
      md += `    ${safeFrom} -->|"${edge.label}"| ${safeTo}\n`;
    } else {
      md += `    ${safeFrom} --> ${safeTo}\n`;
    }
  });

  md += '```';
  return md;
}
