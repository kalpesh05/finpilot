export type DevOpsPillar =
  | 'ha_dr'
  | 'security_guardrails'
  | 'compute_modernization'
  | 'networking_egress'
  | 'storage_db'
  | 'observability';

export interface DevOpsInsight {
  id: string;
  resourceId: string;
  resourceType: string;
  service: string;
  category: 'quick_win' | 'rightsizing' | 'architecture' | 'idle' | 'high_availability' | 'security' | 'observability';
  pillar: DevOpsPillar;
  title: string;
  findingReason: string;
  devopsRationale: string;
  estimatedMonthlySavingsUsd: number;
  riskLevel: 'none' | 'low' | 'medium';
  performanceImpact: string;
  blastRadius: string;
  procedureSteps?: string[];
  pros?: string[];
  consAndCaveats?: string[];
  referenceLinks?: Array<{ label: string; url: string }>;
  cliPlaybook: string;
  terraformPlaybook: string;
  consolePlaybook: string;
  verificationCmd?: string;
  rollbackPlaybook?: string;
}

export interface DevOpsEvaluationInput {
  // Storage
  gp2Volumes?: Array<{ volumeId: string; sizeGb: number; iops: number; region: string; instanceId?: string }>;
  unattachedVolumes?: Array<{ volumeId: string; sizeGb: number; region: string }>;
  s3BucketsWithoutLifecycle?: Array<{ bucketName: string; sizeGb: number; region: string; incompleteMultipartGb?: number }>;
  
  // Networking & IPv4/IPv6
  idleEips?: Array<{ allocationId: string; publicIp: string; region: string }>;
  publicIpv4Workloads?: Array<{ resourceId: string; resourceName?: string; publicIp: string; region: string; vpcId?: string; isNonProd?: boolean }>;
  natGateways?: Array<{ natGatewayId: string; vpcId: string; region: string; monthlyDataTransferGb: number; s3EgressGb: number }>;
  idleLoadBalancers?: Array<{ loadBalancerArn: string; name: string; type: string; region: string; targetCount: number }>;
  
  // Compute & Auto Scaling
  ec2Instances?: Array<{
    instanceId: string;
    instanceName?: string;
    instanceType: string;
    region: string;
    cpuAvgPct: number;
    memAvgPct: number;
    isMultiAz: boolean;
    asgName?: string;
    imdsV1Enabled?: boolean;
    environment?: string;
    publicIp?: string;
  }>;
  autoScalingGroups?: Array<{
    asgName: string;
    minSize: number;
    maxSize: number;
    desiredCapacity: number;
    region: string;
    hasDynamicScalingPolicy?: boolean;
    policyType?: string;
    targetValue?: number;
    instanceType?: string;
    instanceCount?: number;
    monthlySpendUsd?: number;
    environment?: string;
    mixedInstancesPolicyEnabled?: boolean;
    onDemandBaseCapacity?: number;
    onDemandPercentageAboveBaseCapacity?: number;
  }>;
  
  // Databases
  rdsInstances?: Array<{
    dbInstanceIdentifier: string;
    instanceClass: string;
    engine: string;
    storageType: string;
    allocatedStorageGb: number;
    multiAz: boolean;
    backupRetentionDays: number;
    region: string;
    environment?: string;
  }>;
  dynamoDbTables?: Array<{
    tableName: string;
    billingMode: 'PROVISIONED' | 'PAY_PER_REQUEST';
    avgUtilizationPct?: number;
    region: string;
  }>;

  // Security & IAM
  securityGroupsWithOpenPorts?: Array<{
    groupId: string;
    groupName: string;
    openPort: number;
    protocol: string;
    vpcId: string;
  }>;

  // Observability
  cloudWatchLogGroupsNeverExpire?: Array<{
    logGroupName: string;
    storedBytesGb: number;
    region: string;
  }>;

  // Serverless
  lambdaFunctions?: Array<{
    functionName: string;
    memoryMb: number;
    maxMemoryUsedMb: number;
    architecture: 'x86_64' | 'arm64';
    region: string;
  }>;
}

/**
 * Evaluates raw infrastructure parameters across the entire AWS service origin
 * and synthesizes realistic, senior DevOps engineer recommendations covering:
 * High Availability (HA), Security & Guardrails, Compute Modernization (Graviton),
 * Networking/Egress (including IPv4 -> IPv6 Dual-Stack migration), Storage & DB Operations, and Observability.
 * Every recommendation includes step-by-step procedures, performance impact, pros, and real-world caveats/cons.
 */
export function generateDevOpsInsights(resources: DevOpsEvaluationInput): DevOpsInsight[] {
  const insights: DevOpsInsight[] = [];

  // =========================================================================
  // 1. STORAGE: gp2 -> gp3 Volume Modernization (Zero Risk, Instant 20% Cost Cut + Baseline 3,000 IOPS)
  // =========================================================================
  for (const vol of resources.gp2Volumes || []) {
    const currentCost = vol.sizeGb * 0.10;
    const gp3Cost = vol.sizeGb * 0.08;
    const savings = Math.max(currentCost - gp3Cost, 0.16);

    insights.push({
      id: `insight-gp3-${vol.volumeId}`,
      resourceId: vol.volumeId,
      resourceType: 'EBS',
      service: 'Amazon EC2 / EBS',
      category: 'quick_win',
      pillar: 'storage_db',
      title: `Modernize ${vol.volumeId} from gp2 to gp3 (Baseline 3,000 IOPS Included)`,
      findingReason: `Volume is configured on legacy gp2 storage (${vol.sizeGb} GB). Upgrading to gp3 lowers storage costs by 20% while unlocking a guaranteed baseline of 3,000 IOPS and 125 MB/s throughput at zero extra cost.`,
      devopsRationale: `In modern AWS DevOps practice, gp2 is considered legacy technical debt. gp3 decouples IOPS and throughput from volume capacity, meaning small root/data volumes (8GB–100GB) don't suffer from 100-IOPS starvation and you don't overpay for storage just to get burst IOPS.`,
      estimatedMonthlySavingsUsd: Math.round(savings * 100) / 100,
      riskLevel: 'none',
      performanceImpact: 'Performance Positive: +3,000 Baseline IOPS (up to 30x faster than small gp2 volumes), 125 MB/s Throughput, Zero Downtime.',
      blastRadius: 'Zero Downtime — AWS Elastic Volumes modifies the volume online while mounted to the running instance.',
      procedureSteps: [
        `Verify volume ${vol.volumeId} is not currently in an 'optimizing' state via aws ec2 describe-volumes-modifications.`,
        `Execute online volume type modification from gp2 to gp3 (baseline 3,000 IOPS and 125 MB/s throughput).`,
        `Update Terraform/CloudFormation IaC state (type = "gp3") to prevent configuration drift on next deploy.`,
      ],
      pros: [
        `Immediate 20% storage unit cost reduction ($0.08/GB-mo vs $0.10/GB-mo) — even minor 20GB-30GB root disks save money while gaining massive I/O headroom.`,
        `Guaranteed 3,000 baseline IOPS and 125 MB/s throughput (eliminates gp2 burst-balance depletion under sustained disk writes).`,
        `100% online live migration via AWS Elastic Volumes with zero instance reboot or application downtime.`,
      ],
      consAndCaveats: [
        `AWS imposes a 6-hour cooldown period between consecutive Elastic Volume modifications on the same EBS volume.`,
        `For very large gp2 volumes (> 1 TB) that previously relied on gp2's 3 IOPS/GB scaling (up to 16,000 IOPS), verify peak CloudWatch VolumeReadOps + VolumeWriteOps before leaving gp3 at the default 3,000 IOPS baseline.`,
      ],
      cliPlaybook: `aws ec2 modify-volume \\\n  --region ${vol.region} \\\n  --volume-id ${vol.volumeId} \\\n  --volume-type gp3`,
      terraformPlaybook: `resource "aws_ebs_volume" "disk_${vol.volumeId.replace(/[^a-zA-Z0-9]/g, '_')}" {\n  # Modernized from gp2 to gp3 (20% cheaper + 3x baseline IOPS)\n  type = "gp3"\n  size = ${vol.sizeGb}\n  throughput = 125\n  iops = 3000\n}`,
      consolePlaybook: `1. Open AWS Console > EC2 > Elastic Block Store > Volumes.\n2. Locate volume "${vol.volumeId}".\n3. Click "Actions" > "Modify volume".\n4. Change Volume type to "General Purpose SSD (gp3)".\n5. Leave IOPS at 3000 and Throughput at 125 MB/s.\n6. Click "Modify" (AWS modifies it online without restart).`,
      verificationCmd: `aws ec2 describe-volumes-modifications --volume-ids ${vol.volumeId} --region ${vol.region}`,
      rollbackPlaybook: `aws ec2 modify-volume --region ${vol.region} --volume-id ${vol.volumeId} --volume-type gp2`,
    });
  }

  // =========================================================================
  // 2. STORAGE: Unattached Orphaned EBS Volumes
  // =========================================================================
  for (const vol of resources.unattachedVolumes || []) {
    const monthlyCost = vol.sizeGb * 0.08;
    insights.push({
      id: `insight-orphan-${vol.volumeId}`,
      resourceId: vol.volumeId,
      resourceType: 'EBS',
      service: 'Amazon EC2 / EBS',
      category: 'idle',
      pillar: 'storage_db',
      title: `Snapshot and Delete Orphaned EBS Volume ${vol.volumeId}`,
      findingReason: `Volume (${vol.sizeGb} GB) is detached from any instance in state "available", yet AWS bills for allocated block capacity 24x7.`,
      devopsRationale: `Orphaned disks are commonly left behind when test instances or autoscaling nodes are terminated without deleteOnTermination set. A DevOps safety pattern is to capture a final snapshot before terminating the unattached disk.`,
      estimatedMonthlySavingsUsd: Math.round(monthlyCost * 100) / 100,
      riskLevel: 'low',
      performanceImpact: 'Zero Impact on running workloads (volume is not mounted to any active OS).',
      blastRadius: 'Isolated to detached volume. Safety snapshot ensures 100% data recovery if needed.',
      procedureSteps: [
        `Confirm ${vol.volumeId} is in 'available' (unattached) state and not managed as a warm failover disk or Kubernetes static PersistentVolume.`,
        `Create a compressed point-in-time EBS Snapshot tagged with retention metadata.`,
        `Delete the unattached EBS volume once the snapshot reaches 'completed' state.`,
      ],
      pros: [
        `Eliminates 100% of recurring block storage charges ($${monthlyCost.toFixed(2)}/mo) for idle unmounted capacity.`,
        `Reduces account volume quota clutter and unencrypted disk audit findings.`,
      ],
      consAndCaveats: [
        `If you retain the backup EBS snapshot indefinitely, AWS charges $0.05/GB-month for changed blocks (still ~37%–50% cheaper than raw gp3/gp2, or 100% free if deleted after retention).`,
        `Restoring a large volume from a snapshot can experience initial first-read latency unless Fast Snapshot Restore (FSR) or fio pre-warming is used.`,
      ],
      cliPlaybook: `# Step 1: Create a safety backup snapshot\naws ec2 create-snapshot \\\n  --region ${vol.region} \\\n  --volume-id ${vol.volumeId} \\\n  --description "Pre-deletion backup for ${vol.volumeId}"\n\n# Step 2: Delete the orphaned volume\naws ec2 delete-volume \\\n  --region ${vol.region} \\\n  --volume-id ${vol.volumeId}`,
      terraformPlaybook: `# Remove the orphaned aws_ebs_volume resource block from your Terraform config\n# or import into Terraform state to manage its lifecycle.`,
      consolePlaybook: `1. Open AWS Console > EC2 > Volumes.\n2. Filter by State: "Available".\n3. Select "${vol.volumeId}" > Actions > Create snapshot (recommended backup).\n4. Select "${vol.volumeId}" > Actions > Delete volume.`,
      verificationCmd: `aws ec2 describe-volumes --volume-ids ${vol.volumeId} --region ${vol.region}`,
      rollbackPlaybook: `# To recreate volume from snapshot:\naws ec2 create-volume --snapshot-id <snapshot-id> --availability-zone ${vol.region}a`,
    });
  }

  // =========================================================================
  // 3. NETWORKING: Unassociated Idle Elastic IPs
  // =========================================================================
  for (const eip of resources.idleEips || []) {
    insights.push({
      id: `insight-eip-${eip.allocationId}`,
      resourceId: eip.allocationId,
      resourceType: 'EIP',
      service: 'Amazon VPC / Networking',
      category: 'idle',
      pillar: 'networking_egress',
      title: `Release Unassociated Elastic IPv4 (${eip.publicIp})`,
      findingReason: `Public IPv4 address ${eip.publicIp} is allocated to your AWS account but not attached to any active ENI or running instance, incurring hourly idle charges ($0.005/hr = $3.65/mo).`,
      devopsRationale: `AWS IPv4 charges ($0.005/hr for every public IPv4 address since Feb 2024) penalize address hoarding. In addition to cost waste, dormant public IPs clutter your IPAM inventory and create dangling DNS subdomain takeover risks if legacy DNS A-records still point to them.`,
      estimatedMonthlySavingsUsd: 3.65,
      riskLevel: 'none',
      performanceImpact: 'Zero Impact: IP is unassociated and routing zero network traffic.',
      blastRadius: 'None: No active services are binding to this address (verify external DNS A-records first).',
      procedureSteps: [
        `Query Route 53 and external DNS zones to verify no legacy A-records point to ${eip.publicIp} (prevents subdomain takeover).`,
        `Verify ${eip.publicIp} is not whitelisted by an external partner firewall for an upcoming deployment.`,
        `Release allocation ${eip.allocationId} via AWS CLI or Terraform state removal.`,
      ],
      pros: [
        `Immediate $3.65/mo ($43.80/yr) savings per unattached Elastic IP.`,
        `Eliminates dangling DNS takeover attack vectors and frees AWS regional EIP quota.`,
      ],
      consAndCaveats: [
        `Once an AWS-pooled Elastic IP is released, it returns to Amazon's public pool and usually cannot be recovered if a third-party client had hardcoded it in an IP allowlist.`,
        `Not every public address is waste: public endpoints that must exist (such as active ALBs or NAT Gateways) will still cost $3.65/mo per IP.`,
      ],
      referenceLinks: [
        { label: 'OpsLyft: Elastic IP & Public IPv4 Charges', url: 'https://www.opslyft.com/blog/elastic-ip-charges' },
        { label: 'RIPE Labs: AWS Introduces Charges for Public IPv4 Use', url: 'https://labs.ripe.net/author/dan-fidler/aws-introduces-charges-for-public-ipv4-use' },
      ],
      cliPlaybook: `aws ec2 release-address \\\n  --region ${eip.region} \\\n  --allocation-id ${eip.allocationId}`,
      terraformPlaybook: `# Remove the aws_eip resource matching ${eip.publicIp} from your Terraform files\n# and run 'terraform apply'.`,
      consolePlaybook: `1. Open AWS Console > EC2 > Network & Security > Elastic IPs.\n2. Select IP "${eip.publicIp}".\n3. Click Actions > Release Elastic IP addresses.`,
      verificationCmd: `aws ec2 describe-addresses --allocation-ids ${eip.allocationId} --region ${eip.region}`,
      rollbackPlaybook: `# Elastic IPs once released return to the public pool unless preserved under BYOIP.`,
    });
  }

  // =========================================================================
  // 3B. NETWORKING: IPv4 -> IPv6 Dual-Stack Migration & Public IPv4 Surcharge Elimination
  // =========================================================================
  const ipv4CandidatesCount =
    (resources.publicIpv4Workloads?.length || 0) +
    (resources.ec2Instances?.filter((i) => i.publicIp || i.environment !== 'production').length || 0) +
    (resources.idleEips?.length || 0);

  if (ipv4CandidatesCount > 0 || (resources.natGateways && resources.natGateways.length > 0)) {
    const primaryReg =
      resources.publicIpv4Workloads?.[0]?.region ||
      resources.natGateways?.[0]?.region ||
      resources.ec2Instances?.[0]?.region ||
      resources.idleEips?.[0]?.region ||
      'us-east-1';
    const targetVpc =
      resources.publicIpv4Workloads?.[0]?.vpcId ||
      resources.natGateways?.[0]?.vpcId ||
      'vpc-main';
    const estimatedNodeCount = Math.max(2, ipv4CandidatesCount);
    const monthlyIpv4Savings = Math.round(estimatedNodeCount * 3.65 * 100) / 100;

    insights.push({
      id: `insight-ipv6-dualstack-${targetVpc}`,
      resourceId: targetVpc,
      resourceType: 'VPC_DUALSTACK_IPV6',
      service: 'Amazon VPC / IPv6 Dual-Stack',
      category: 'architecture',
      pillar: 'networking_egress',
      title: `Transition ${targetVpc} from Public IPv4 to Dual-Stack IPv6 & Egress-Only IGW (Eliminate $0.005/hr IPv4 Tax)`,
      findingReason: `Since Feb 2024, AWS bills $0.005/hr ($3.65/mo or $43.80/yr) for EVERY in-use Public IPv4 address across EC2, RDS, EKS/ECS nodes, and ALBs. Meanwhile, AWS provides /56 IPv6 VPC CIDR blocks, /64 subnet IPv6 addresses, and Egress-Only Internet Gateways (EIGW) at $0.00/hr and $0.00/GB.`,
      devopsRationale: `An intelligent DevOps strategy does not blindly switch production to IPv6-only (which breaks IPv4-only ISPs and legacy webhooks). Instead, adopt a Dual-Stack architecture at the edge (ALB/CloudFront serving both IPv4 and IPv6), move backend EC2/ECS/RDS nodes to private subnets without public IPv4s (using SSM Session Manager or EC2 Instance Connect Endpoint for SSH), and route IPv6-capable outbound traffic through a free Egress-Only Internet Gateway (EIGW) to bypass $0.045/GB NAT Gateway processing fees.`,
      estimatedMonthlySavingsUsd: monthlyIpv4Savings,
      riskLevel: 'low',
      performanceImpact: 'Performance Positive: Direct end-to-end IPv6 routing eliminates NAT44 address/port translation latency, prevents SNAT ephemeral port exhaustion (ErrorPortAllocation), and provides 18 quintillion (/64) IPs per subnet for EKS/ECS pods.',
      blastRadius: 'Zero Downtime when deployed via Dual-Stack mode — existing IPv4 routes remain intact while IPv6 CIDR blocks and Egress-Only IGW are attached alongside.',
      procedureSteps: [
        `1. Enable Dual-Stack VPC CIDR: Associate a free Amazon-provided /56 IPv6 CIDR block with ${targetVpc} (aws ec2 associate-vpc-cidr-block --amazon-provided-ipv6-cidr-block).`,
        `2. Allocate /64 Subnet Blocks: Assign /64 IPv6 CIDR blocks to public and private subnets and enable assign-ipv6-address-on-creation.`,
        `3. Deploy Free Egress-Only Internet Gateway (EIGW): Create an EIGW for private subnets and add route ::/0 -> eigw-id in private route tables (and ::/0 -> igw-id in public route tables).`,
        `4. Audit Security Groups, NACLs & Firewalls for IPv6 (::/0): Explicitly mirror ingress/egress rules for IPv6 alongside IPv4 in Security Groups, Network ACLs, and AWS WAF.`,
        `5. Enable Dual-Stack on Edge ALBs & Strip Backend Public IPv4s: Set ALB/CloudFront to ip_address_type = "dualstack", set associate_public_ip_address = false on internal EC2/ECS/RDS nodes, and use AWS SSM Session Manager or EC2 Instance Connect Endpoint (EICE) for admin access.`,
      ],
      pros: [
        `Saves $3.65/month ($43.80/year) per eliminated public IPv4 address across EC2, ECS, EKS, and RDS instances.`,
        `Outbound IPv6 traffic via Egress-Only Internet Gateway (EIGW) costs $0.00/hr and $0.00/GB (vs $0.045/hr + $0.045/GB on NAT Gateway).`,
        `Eliminates stateful NAT translation latency and SNAT port exhaustion bottlenecks under high outbound connection concurrency.`,
        `Eliminates RFC1918 private IPv4 CIDR exhaustion in high-density Kubernetes (EKS VPC CNI) and ECS deployments.`,
      ],
      consAndCaveats: [
        `Caveat 1 — Client, ISP & Third-Party Support: Not every client, ISP, corporate VPN, or third-party service (e.g., certain SaaS webhooks/APIs) supports IPv6 yet, so a full IPv6-only switch is rarely possible. Dual-stack is the safe production path.`,
        `Caveat 2 — Security Groups, NACLs & Firewall Rules: Check that your Security Groups, NACLs, and firewall rules also cover IPv6 (::/0). They are separate rules from IPv4 (0.0.0.0/0) and easy to forget—either blocking valid IPv6 traffic or leaving IPv6 ports open.`,
        `Caveat 3 — Necessary Public Endpoints Still Cost Money: Not every public address is waste. Internet-facing public endpoints that must exist (e.g., Dual-Stack ALBs or NAT Gateways for IPv4-only upstreams) still require one public IPv4 per AZ ($3.65/mo each).`,
        `Caveat 4 — BYOIP Scale Economics: Bring Your Own IP (BYOIPv4) addresses are exempt from AWS's $0.005/hr charge, but require a minimum /24 prefix (256 IPs), RIR registration, and BGP/ROA management—so BYOIP only makes sense at larger enterprise scale.`,
      ],
      referenceLinks: [
        { label: 'OpsLyft: Elastic IP & Public IPv4 Charges', url: 'https://www.opslyft.com/blog/elastic-ip-charges' },
        { label: 'RIPE Labs: AWS Introduces Charges for Public IPv4 Use', url: 'https://labs.ripe.net/author/dan-fidler/aws-introduces-charges-for-public-ipv4-use' },
      ],
      cliPlaybook: `# Step 1: Attach free Amazon-provided /56 IPv6 CIDR block to VPC\naws ec2 associate-vpc-cidr-block \\\n  --region ${primaryReg} \\\n  --vpc-id ${targetVpc} \\\n  --amazon-provided-ipv6-cidr-block\n\n# Step 2: Create free Egress-Only Internet Gateway (EIGW) for private IPv6 outbound\naws ec2 create-egress-only-internet-gateway \\\n  --region ${primaryReg} \\\n  --vpc-id ${targetVpc}\n\n# Step 3: Switch ALB to Dual-Stack (serves both IPv4 & IPv6 clients safely)\naws elbv2 set-ip-address-type \\\n  --region ${primaryReg} \\\n  --load-balancer-arn <alb-arn> \\\n  --ip-address-type dualstack`,
      terraformPlaybook: `resource "aws_vpc" "main" {\n  cidr_block                       = "10.0.0.0/16"\n  assign_generated_ipv6_cidr_block = true # Free /56 IPv6 block\n}\n\nresource "aws_egress_only_internet_gateway" "eigw" {\n  vpc_id = aws_vpc.main.id # $0.00/hr and $0.00/GB outbound IPv6 egress\n}\n\nresource "aws_lb" "edge_alb" {\n  name               = "prod-edge-alb"\n  ip_address_type    = "dualstack" # Safe path: supports both IPv4 & IPv6 clients\n}\n\nresource "aws_instance" "backend_worker" {\n  associate_public_ip_address = false # Eliminates $3.65/mo ($43.80/yr) Public IPv4 tax\n  ipv6_address_count          = 1     # Free IPv6 address\n}`,
      consolePlaybook: `1. Open VPC Console > Your VPCs > Select "${targetVpc}" > Actions > Edit CIDRs > Add new IPv6 CIDR (Amazon-provided IPv6 CIDR block).\n2. Open Subnets > Select each subnet > Actions > Edit IPv6 CIDRs > Add /64 IPv6 CIDR.\n3. Open Egress-only internet gateways > Create egress-only internet gateway for "${targetVpc}".\n4. Update Private Route Tables to route ::/0 to the Egress-Only IGW, and verify Security Groups & NACLs include explicit IPv6 (::/0) rules.\n5. Set public ALBs to "dualstack" and disable "Auto-assign public IPv4" on private/backend EC2 nodes.`,
      verificationCmd: `aws ec2 describe-vpcs --vpc-ids ${targetVpc} --region ${primaryReg} --query "Vpcs[0].Ipv6CidrBlockAssociationSet"`,
      rollbackPlaybook: `aws elbv2 set-ip-address-type --load-balancer-arn <alb-arn> --ip-address-type ipv4`,
    });
  }

  // =========================================================================
  // 4. HIGH AVAILABILITY & ANTI-FRAGILITY: Single-AZ Production RDS Database
  // =========================================================================
  for (const db of resources.rdsInstances || []) {
    if (!db.multiAz && db.environment?.toLowerCase() === 'production') {
      insights.push({
        id: `insight-rds-multiaz-${db.dbInstanceIdentifier}`,
        resourceId: db.dbInstanceIdentifier,
        resourceType: 'RDS',
        service: 'Amazon RDS',
        category: 'high_availability',
        pillar: 'ha_dr',
        title: `Harden ${db.dbInstanceIdentifier} with Multi-AZ Standby Failover`,
        findingReason: `Production database "${db.dbInstanceIdentifier}" is deployed in Single-AZ mode without a standby replica. An AWS physical host failure or Availability Zone outage will cause prolonged production downtime.`,
        devopsRationale: `A Staff DevOps / SRE mindset requires zero single points of failure (SPOFs) in data tiers. Converting an RDS instance to Multi-AZ creates a synchronous standby replica in a second AZ with automated failover in < 60 seconds without data loss.`,
        estimatedMonthlySavingsUsd: 0, // Architecture hardening
        riskLevel: 'low',
        performanceImpact: 'Reliability Boost: 99.95% SLA, synchronous secondary replication, automated failover without DNS modification.',
        blastRadius: 'Zero Downtime — AWS takes a snapshot of the primary and launches the standby in background without interrupting writes.',
        procedureSteps: [
          `Verify "${db.dbInstanceIdentifier}" is a production database requiring RPO = 0 and RTO < 60s.`,
          `Enable Multi-AZ standby deployment via RDS ModifyDBInstance (uses EBS snapshot initialization in background).`,
          `Ensure application database driver uses connection pooling with DNS TTL <= 5s for rapid failover.`,
        ],
        pros: [
          `Eliminates single-AZ database outage risk with automatic <60s DNS failover and zero data loss (RPO=0).`,
          `Automated backups and snapshots are taken from the standby replica, eliminating I/O freeze on the primary DB.`,
        ],
        consAndCaveats: [
          `Doubles RDS instance and provisioned storage cost (2x compute + 2x storage) and adds minor synchronous commit write latency (~1–2ms cross-AZ). Never enable on dev/staging/QA databases.`,
        ],
        cliPlaybook: `aws rds modify-db-instance \\\n  --region ${db.region} \\\n  --db-instance-identifier ${db.dbInstanceIdentifier} \\\n  --multi-az \\\n  --apply-immediately`,
        terraformPlaybook: `resource "aws_db_instance" "db_${db.dbInstanceIdentifier.replace(/[^a-zA-Z0-9]/g, '_')}" {\n  identifier = "${db.dbInstanceIdentifier}"\n  # Enforce high availability with synchronous standby replica\n  multi_az   = true\n}`,
        consolePlaybook: `1. Open AWS Console > RDS > Databases > Select "${db.dbInstanceIdentifier}".\n2. Click "Modify".\n3. Under "Availability & durability", choose "Multi-AZ DB instance (Creates a standby instance in a different AZ)".\n4. Scroll to bottom > Click "Continue" > Select "Apply immediately" > "Modify DB instance".`,
        verificationCmd: `aws rds describe-db-instances --db-instance-identifier ${db.dbInstanceIdentifier} --query "DBInstances[0].MultiAZ"`,
        rollbackPlaybook: `aws rds modify-db-instance --db-instance-identifier ${db.dbInstanceIdentifier} --no-multi-az --apply-immediately`,
      });
    }

    // RDS Backup Retention Check
    if (db.backupRetentionDays < 7) {
      insights.push({
        id: `insight-rds-backup-${db.dbInstanceIdentifier}`,
        resourceId: db.dbInstanceIdentifier,
        resourceType: 'RDS',
        service: 'Amazon RDS',
        category: 'high_availability',
        pillar: 'ha_dr',
        title: `Extend Automated Backup Retention on ${db.dbInstanceIdentifier} to 14 Days`,
        findingReason: `Database "${db.dbInstanceIdentifier}" has automated backup retention set to only ${db.backupRetentionDays} day(s). This leaves minimal room for point-in-time recovery (PITR) in the event of ransomware, bad schema migration, or accidental drop tables.`,
        devopsRationale: `DevOps best practices mandate at least 14 days of PITR (Point-in-Time Recovery) log retention for relational databases so engineers can rewind state to any minute in the past 2 weeks.`,
        estimatedMonthlySavingsUsd: 0,
        riskLevel: 'none',
        performanceImpact: 'Operational Safety: Enables 5-minute PITR granularity and deletion protection.',
        blastRadius: 'Zero impact — AWS updates metadata dynamically.',
        procedureSteps: [
          `Modify RDS backup retention period from ${db.backupRetentionDays} day(s) to 14 days and enable deletion protection.`,
          `Verify automated backup window is scheduled during off-peak traffic hours.`,
        ],
        pros: [
          `Provides 14-day Point-in-Time Recovery (PITR) to any second and prevents accidental database deletion.`,
          `AWS provides free backup storage up to 100% of your provisioned database storage size.`,
        ],
        consAndCaveats: [
          `If total backup + transaction log storage exceeds 100% of provisioned database size (common on write-heavy DBs with 14–35 day retention), additional backup storage is billed at $0.095/GB-month.`,
        ],
        cliPlaybook: `aws rds modify-db-instance \\\n  --region ${db.region} \\\n  --db-instance-identifier ${db.dbInstanceIdentifier} \\\n  --backup-retention-period 14 \\\n  --deletion-protection \\\n  --apply-immediately`,
        terraformPlaybook: `resource "aws_db_instance" "db_${db.dbInstanceIdentifier.replace(/[^a-zA-Z0-9]/g, '_')}" {\n  backup_retention_period = 14\n  deletion_protection     = true\n}`,
        consolePlaybook: `1. Open AWS Console > RDS > Databases > Select "${db.dbInstanceIdentifier}".\n2. Click "Modify" > Under "Backup", set "Backup retention period" to 14 days.\n3. Under "Deletion protection", check "Enable deletion protection".\n4. Apply immediately.`,
        verificationCmd: `aws rds describe-db-instances --db-instance-identifier ${db.dbInstanceIdentifier} --query "DBInstances[0].[BackupRetentionPeriod,DeletionProtection]"`,
      });
    }
  }

  // =========================================================================
  // 5. NETWORKING & EGRESS: NAT Gateway Egress Blackhole (S3 VPC Gateway Endpoint)
  // =========================================================================
  for (const nat of resources.natGateways || []) {
    if (nat.s3EgressGb > 500) {
      const natProcessingSavings = nat.s3EgressGb * 0.045; // $0.045 per GB
      insights.push({
        id: `insight-vpc-endpoint-${nat.natGatewayId}`,
        resourceId: nat.natGatewayId,
        resourceType: 'NAT_GATEWAY',
        service: 'Amazon VPC / Networking',
        category: 'architecture',
        pillar: 'networking_egress',
        title: `Deploy Free S3 VPC Gateway Endpoint to Bypass ${nat.natGatewayId} NAT Fees`,
        findingReason: `Over ${(nat.s3EgressGb / 1024).toFixed(1)} TB/month of internal private traffic destined for Amazon S3 is being routed through NAT Gateway ${nat.natGatewayId}, incurring $0.045/GB in AWS data processing fees.`,
        devopsRationale: `AWS charges $0.045/GB when EC2/ECS/EKS instances download or upload objects to S3 through a NAT Gateway. Creating an AWS S3 Gateway Endpoint routes S3 traffic directly across the AWS hypervisor backbone at $0.00/GB completely FREE.`,
        estimatedMonthlySavingsUsd: Math.round(natProcessingSavings * 100) / 100,
        riskLevel: 'none',
        performanceImpact: 'Latency Reduction: Eliminates NAT Gateway bottleneck, increases S3 throughput up to 100 Gbps, $0.00 AWS fee.',
        blastRadius: 'Zero Downtime — Routes are updated in the private subnet route tables dynamically without resetting existing TCP sockets.',
        procedureSteps: [
          `Identify all private route tables in VPC ${nat.vpcId} that currently route 0.0.0.0/0 to ${nat.natGatewayId}.`,
          `Create a Gateway VPC Endpoint for com.amazonaws.${nat.region}.s3 and com.amazonaws.${nat.region}.dynamodb attached to those route tables.`,
          `Verify prefix-list (pl-xxxxxx) route injection in private route tables via aws ec2 describe-route-tables.`,
        ],
        pros: [
          `100% free AWS resource ($0.00/hr uptime and $0.00/GB data processing) that eliminates $0.045/GB NAT Gateway S3/DynamoDB charges.`,
          `Keeps S3 and DynamoDB traffic entirely inside the AWS private network backbone with lower latency.`,
        ],
        consAndCaveats: [
          `Gateway VPC Endpoints only support S3 and DynamoDB in the same AWS region; cross-region S3 buckets or other AWS services (ECR, CloudWatch, Secrets Manager) require Interface Endpoints ($7.30/mo per AZ) or NAT.`,
          `If your Security Groups restrict outbound egress rules (instead of allowing 0.0.0.0/0), you must add the S3 prefix list ID (pl-xxxxxx) to outbound Security Group rules.`,
        ],
        cliPlaybook: `aws ec2 create-vpc-endpoint \\\n  --region ${nat.region} \\\n  --vpc-id ${nat.vpcId} \\\n  --service-name com.amazonaws.${nat.region}.s3 \\\n  --route-table-ids $(aws ec2 describe-route-tables --filters "Name=vpc-id,Values=${nat.vpcId}" --query "RouteTables[*].RouteTableId" --output text)`,
        terraformPlaybook: `resource "aws_vpc_endpoint" "s3_gateway" {\n  vpc_id          = "${nat.vpcId}"\n  service_name    = "com.amazonaws.${nat.region}.s3"\n  vpc_endpoint_type = "Gateway"\n  route_table_ids = [aws_route_table.private.id]\n  tags = {\n    Name = "s3-vpc-gateway-endpoint"\n  }\n}`,
        consolePlaybook: `1. Open AWS Console > VPC > Endpoints > Create endpoint.\n2. Name tag: "s3-free-gateway".\n3. Service category: AWS services > Search "s3" > Select "com.amazonaws.${nat.region}.s3" (Type: Gateway).\n4. Select VPC "${nat.vpcId}".\n5. Check all Private Route Tables.\n6. Policy: Full Access > Click "Create endpoint". (AWS charges $0.00 for Gateway endpoints).`,
        verificationCmd: `aws ec2 describe-vpc-endpoints --filters "Name=vpc-id,Values=${nat.vpcId}" --region ${nat.region}`,
        rollbackPlaybook: `aws ec2 delete-vpc-endpoints --vpc-endpoint-ids <endpoint-id>`,
      });
    }
  }

  // =========================================================================
  // 6. NETWORKING: Idle Application / Classic Load Balancers
  // =========================================================================
  for (const alb of resources.idleLoadBalancers || []) {
    if (alb.targetCount === 0) {
      insights.push({
        id: `insight-alb-idle-${alb.name}`,
        resourceId: alb.name,
        resourceType: 'LOAD_BALANCER',
        service: 'Elastic Load Balancing',
        category: 'idle',
        pillar: 'networking_egress',
        title: `Decommission Zero-Target Load Balancer "${alb.name}"`,
        findingReason: `Load Balancer "${alb.name}" has 0 registered healthy targets or instances, yet incurs hourly provisioning fees (~$0.0225/hr + LCU charges + $0.005/hr per AZ public IPv4).`,
        devopsRationale: `Zombie load balancers frequently remain after old blue/green deployments or PR preview environments are torn down without cleaning up ingress controllers. Deleting unused balancers prevents security drift and saves ~$22.50/mo each (including multi-AZ public IPv4 surcharges).`,
        estimatedMonthlySavingsUsd: 22.50,
        riskLevel: 'low',
        performanceImpact: 'Zero Impact: Has 0 targets and receives zero routable web traffic.',
        blastRadius: 'Verify Route 53 DNS records are not pointing an active domain to this ALB before deletion.',
        procedureSteps: [
          `Verify target groups attached to "${alb.name}" have 0 healthy/registered targets and 14-day CloudWatch RequestCount == 0.`,
          `Remove any Route 53 CNAME/Alias records pointing to "${alb.name}" to prevent dangling DNS.`,
          `Delete the Load Balancer and its orphaned Target Groups.`,
        ],
        pros: [
          `Saves ~$16.43/mo base ALB charge plus ~$7.30–$10.95/mo in multi-AZ public IPv4 address fees.`,
          `Reduces attack surface and unused AWS WAF / ACM certificate associations.`,
        ],
        consAndCaveats: [
          `Deleting an ALB permanently destroys its AWS-assigned DNS name; if managed by Kubernetes AWS Load Balancer Controller, delete the K8s Ingress object rather than deleting via CLI directly.`,
        ],
        cliPlaybook: `aws elbv2 delete-load-balancer \\\n  --region ${alb.region} \\\n  --load-balancer-arn "${alb.loadBalancerArn}"`,
        terraformPlaybook: `# Remove aws_lb and aws_lb_target_group blocks for "${alb.name}" and run terraform apply.`,
        consolePlaybook: `1. Open EC2 Console > Load Balancers.\n2. Select "${alb.name}" > Confirm target groups count is 0.\n3. Actions > Delete load balancer.`,
        verificationCmd: `aws elbv2 describe-target-health --target-group-arn <tg-arn>`,
      });
    }
  }

  // =========================================================================
  // 7. COMPUTE MODERNIZATION: x86 to Graviton3 / ARM64 (EC2 & RDS)
  // =========================================================================
  for (const ec2 of resources.ec2Instances || []) {
    const isIntel = /^[cmrt][45]\./.test(ec2.instanceType);
    if (isIntel) {
      const family = ec2.instanceType[0]; // c, m, r, t
      const size = ec2.instanceType.split('.')[1]; // xlarge, 2xlarge, etc.
      const gravitonType = `${family}7g.${size}`;
      const amdType = `${family}6a.${size}`;
      const estimatedSaving = ec2.instanceType.includes('2xlarge') ? 146.0 : ec2.instanceType.includes('xlarge') ? 73.0 : 36.0;

      insights.push({
        id: `insight-graviton-${ec2.instanceId}`,
        resourceId: ec2.instanceId,
        resourceType: 'EC2',
        service: 'Amazon EC2',
        category: 'rightsizing',
        pillar: 'compute_modernization',
        title: `Modernize ${ec2.instanceId} to AWS Graviton3 (${ec2.instanceType} -> ${gravitonType})`,
        findingReason: `Instance is running legacy x86 architecture (${ec2.instanceType}). Migrating to AWS Graviton3 (${gravitonType}) delivers up to 40% better price-performance with 20% lower raw hourly cost and DDR5 memory bandwidth.`,
        devopsRationale: `Modern DevOps standards standardize Linux container workloads (Docker, Node.js, Go, Python, Java 17+, Rust) on arm64 Graviton instances. AWS Graviton processors consume up to 60% less energy and provide dedicated physical cores with zero hyper-threading contention.`,
        estimatedMonthlySavingsUsd: estimatedSaving,
        riskLevel: 'low',
        performanceImpact: 'Performance Positive: Higher single-thread IPC, DDR5 memory bandwidth, physical core isolation, 20% lower AWS hourly pricing.',
        blastRadius: 'Requires multi-arch Docker image or arm64 AMI. If x86-only binary is required, switch to AMD EPYC (' + amdType + ') for 10% savings with zero AMI change.',
        procedureSteps: [
          `Check workload compatibility: interpreted/container runtimes (Node.js, Python, Go, Java, Docker buildx) run natively on arm64; if using proprietary x86 binaries, select AMD (${amdType}) instead.`,
          `Build multi-arch container image (docker buildx build --platform linux/amd64,linux/arm64) or select an arm64 AMI.`,
          `Stop instance during maintenance window (or roll ASG launch template) and update instance type to ${gravitonType}.`,
        ],
        pros: [
          `20% lower hourly compute cost plus up to 40% higher price-performance and DDR5 memory bandwidth.`,
          `Every vCPU on Graviton is a physical core (no SMT/hyper-threading noisy-neighbor jitter).`,
        ],
        consAndCaveats: [
          `Cannot change an existing x86 EBS root AMI to arm64 in-place without launching from an arm64 AMI; if you need an in-place reboot switch without changing AMI, use AMD (${amdType}) for 10% savings.`,
          `Verify native C/C++ extensions or third-party monitoring agents have linux/arm64 builds.`,
        ],
        cliPlaybook: `# Step 1: Stop instance\naws ec2 stop-instances --region ${ec2.region} --instance-ids ${ec2.instanceId}\n\n# Step 2: Modify to Graviton3 type\naws ec2 modify-instance-attribute \\\n  --region ${ec2.region} \\\n  --instance-id ${ec2.instanceId} \\\n  --instance-type "{\\"Value\\": \\"${gravitonType}\\"}"\n\n# Step 3: Start instance\naws ec2 start-instances --region ${ec2.region} --instance-ids ${ec2.instanceId}`,
        terraformPlaybook: `resource "aws_instance" "server_${ec2.instanceId.replace(/[^a-zA-Z0-9]/g, '_')}" {\n  # Upgraded from ${ec2.instanceType} to AWS Graviton3\n  instance_type = "${gravitonType}"\n  # Note: Ensure AMI is arm64 (e.g. Amazon Linux 2023 arm64 or Ubuntu arm64)\n}`,
        consolePlaybook: `1. Open EC2 Console > Instances > Select "${ec2.instanceId}".\n2. Instance state > Stop instance.\n3. Actions > Instance settings > Change instance type.\n4. Select "${gravitonType}" > Click Apply.\n5. Instance state > Start instance.`,
        verificationCmd: `aws ec2 describe-instances --instance-ids ${ec2.instanceId} --query "Reservations[0].Instances[0].[InstanceType,Architecture]"`,
        rollbackPlaybook: `aws ec2 stop-instances --instance-ids ${ec2.instanceId} && aws ec2 modify-instance-attribute --instance-id ${ec2.instanceId} --instance-type '{"Value": "${ec2.instanceType}"}' && aws ec2 start-instances --instance-ids ${ec2.instanceId}`,
      });
    }

    // Security: IMDSv1 Check
    if (ec2.imdsV1Enabled) {
      insights.push({
        id: `insight-imdsv2-${ec2.instanceId}`,
        resourceId: ec2.instanceId,
        resourceType: 'EC2',
        service: 'Amazon EC2',
        category: 'security',
        pillar: 'security_guardrails',
        title: `Enforce IMDSv2 on ${ec2.instanceId} to Prevent SSRF Credential Exfiltration`,
        findingReason: `Instance allows legacy Instance Metadata Service v1 (IMDSv1). Applications with Server-Side Request Forgery (SSRF) vulnerabilities can be exploited by attackers to steal IAM role temporary credentials without headers.`,
        devopsRationale: `AWS Security Best Practice and AWS Foundational Security Standards strictly require IMDSv2 (session-oriented requests with PUT tokens). IMDSv2 completely neutralizes open SSRF metadata attacks with zero downtime.`,
        estimatedMonthlySavingsUsd: 0,
        riskLevel: 'none',
        performanceImpact: 'Zero latency or throughput impact. Protects IAM instance credentials from exfiltration.',
        blastRadius: 'Zero Downtime — AWS applies metadata options online to running instances.',
        procedureSteps: [
          `Check CloudWatch metric MetadataNoToken on ${ec2.instanceId} over 14 days to confirm no legacy SDK v1 scripts are calling IMDSv1.`,
          `Run modify-instance-metadata-options with --http-tokens required and --http-put-response-hop-limit 2 (if running Docker/ECS containers).`,
        ],
        pros: [
          `Blocks SSRF credential theft attacks and satisfies AWS CIS / SOC2 / PCI-DSS security controls online with zero reboot.`,
        ],
        consAndCaveats: [
          `Very old AWS SDK versions (pre-2019) or custom curl scripts querying http://169.254.169.254 without a session token header will fail until updated; verify MetadataNoToken == 0 first.`,
          `Containerized workloads on EC2 need --http-put-response-hop-limit 2 so bridge-networked containers can reach IMDSv2.`,
        ],
        cliPlaybook: `aws ec2 modify-instance-metadata-options \\\n  --region ${ec2.region} \\\n  --instance-id ${ec2.instanceId} \\\n  --http-tokens required \\\n  --http-endpoint enabled`,
        terraformPlaybook: `resource "aws_instance" "server" {\n  metadata_options {\n    http_endpoint = "enabled"\n    http_tokens   = "required" # Enforces IMDSv2\n  }\n}`,
        consolePlaybook: `1. Open EC2 Console > Instances > Select "${ec2.instanceId}".\n2. Actions > Instance settings > Modify instance metadata options.\n3. Change "IMDSv2" to "Required" > Save.`,
        verificationCmd: `aws ec2 describe-instances --instance-ids ${ec2.instanceId} --query "Reservations[0].Instances[0].MetadataOptions.HttpTokens"`,
        rollbackPlaybook: `aws ec2 modify-instance-metadata-options --instance-id ${ec2.instanceId} --http-tokens optional`,
      });
    }

    // HA: Standalone production instance without ASG
    if (ec2.environment?.toLowerCase() === 'production' && !ec2.asgName) {
      insights.push({
        id: `insight-asg-${ec2.instanceId}`,
        resourceId: ec2.instanceId,
        resourceType: 'EC2',
        service: 'Amazon EC2 / Auto Scaling',
        category: 'high_availability',
        pillar: 'ha_dr',
        title: `Wrap Standalone Production Instance ${ec2.instanceId} in an Auto Scaling Group`,
        findingReason: `Production workload "${ec2.instanceName || ec2.instanceId}" is running as a standalone EC2 instance. If the underlying hardware experiences an AWS retirement event or degradation, the instance will die with manual human intervention required.`,
        devopsRationale: `Even for workloads with a desired count of 1, wrapping the instance in an Auto Scaling Group with Min=1, Max=1 across 2+ subnets provides automatic instance replacement (self-healing) and rolling upgrades with zero operational panic.`,
        estimatedMonthlySavingsUsd: 0,
        riskLevel: 'medium',
        performanceImpact: 'Self-Healing Architecture: Automated health check replacement, zero downtime maintenance.',
        blastRadius: 'Create Launch Template from existing instance before enacting ASG.',
        procedureSteps: [
          `Verify application state is externalized (e.g., RDS, S3, ElastiCache, EFS) rather than stored only on local root EBS disk.`,
          `Create a golden AMI (--no-reboot) and Launch Template from ${ec2.instanceId}.`,
          `Create an Auto Scaling Group across 2+ AZ subnets and attach to your Target Group.`,
        ],
        pros: [
          `Automatic self-healing replacement if underlying AWS hardware degrades or an AZ experiences an outage.`,
        ],
        consAndCaveats: [
          `Stateful workloads writing local files to the root EBS disk will lose local changes upon ASG instance replacement unless migrated to EFS/S3.`,
        ],
        cliPlaybook: `aws ec2 create-image --instance-id ${ec2.instanceId} --name "backup-${ec2.instanceId}-golden" --no-reboot`,
        terraformPlaybook: `resource "aws_autoscaling_group" "app_asg" {\n  name                = "app-self-healing-asg"\n  min_size            = 1\n  max_size            = 2\n  desired_capacity    = 1\n  vpc_zone_identifier = [aws_subnet.private_a.id, aws_subnet.private_b.id]\n  launch_template {\n    id      = aws_launch_template.app.id\n    version = "$Latest"\n  }\n}`,
        consolePlaybook: `1. Open EC2 Console > Instances > Select "${ec2.instanceId}".\n2. Actions > Image and templates > Create template from instance.\n3. Navigate to Auto Scaling Groups > Create Auto Scaling group.\n4. Select the template, assign multiple Availability Zones, and set Min=1, Max=2, Desired=1.`,
      });
    }
  }

  // =========================================================================
  // 7B. COMPUTE & ARCHITECTURE: Static Scaling & Missing Target Tracking on ASGs
  // (Bottlenecks 1.2 & 1.3: Static Scaling & Missing Spot Mix)
  // =========================================================================
  const asgList = [...(resources.autoScalingGroups || [])];

  // If no explicit ASGs provided, synthesize from ec2Instances with asgName
  if (asgList.length === 0 && resources.ec2Instances) {
    const asgMap = new Map<string, typeof resources.ec2Instances>();
    for (const inst of resources.ec2Instances) {
      if (inst.asgName) {
        const list = asgMap.get(inst.asgName) || [];
        list.push(inst);
        asgMap.set(inst.asgName, list);
      }
    }
    for (const [asgName, insts] of asgMap.entries()) {
      const count = insts.length;
      const sample = insts[0];
      const estimatedMonthlySpend = count * 248.0;
      asgList.push({
        asgName,
        minSize: count,
        maxSize: count,
        desiredCapacity: count,
        region: sample.region,
        hasDynamicScalingPolicy: false,
        instanceType: sample.instanceType,
        instanceCount: count,
        monthlySpendUsd: estimatedMonthlySpend,
        environment: sample.environment,
        mixedInstancesPolicyEnabled: false,
      });
    }
  }

  for (const asg of asgList) {
    const isStatic = (asg.minSize === asg.maxSize && asg.minSize > 1) || asg.hasDynamicScalingPolicy === false;
    if (isStatic) {
      const count = asg.instanceCount || asg.desiredCapacity || 2;
      const spend = asg.monthlySpendUsd || (count * 240);
      const estimatedSavings = Math.round(spend * 0.35 * 100) / 100;
      const recommendedMin = Math.max(1, Math.floor(asg.minSize / 2));
      const recommendedMax = Math.max(asg.maxSize, count * 2);
      const safeHclName = asg.asgName.replace(/[^a-zA-Z0-9_]/g, '_');

      insights.push({
        id: `insight-asg-static-${asg.asgName}`,
        resourceId: asg.asgName,
        resourceType: 'AUTO_SCALING_GROUP',
        service: 'Amazon EC2 / Auto Scaling',
        category: 'architecture',
        pillar: 'compute_modernization',
        title: `Replace Static Scaling with Metric-Driven Target Tracking on ${asg.asgName}`,
        findingReason: `Auto Scaling Group "${asg.asgName}" is configured with static fixed capacity (Min=${asg.minSize}, Max=${asg.maxSize}, Desired=${asg.desiredCapacity}) and lacks dynamic metric-driven scaling policies. The fleet runs at 100% capacity 24/7 regardless of cyclical diurnal or weekend traffic troughs.`,
        devopsRationale: `Traffic to web and API services drops 60–80% outside peak business hours. Static sizing leaves idle vCPUs burning retail hourly rates overnight. By decoupling Min and Max capacity (Min=${recommendedMin}, Max=${recommendedMax}) and binding an ASG Target Tracking policy (targeting 65% CPU + ALB Request Count), the fleet scales down automatically during off-peak windows, shaving ~35% off compute spend without SLA risk.`,
        estimatedMonthlySavingsUsd: estimatedSavings,
        riskLevel: 'low',
        performanceImpact: 'Self-Adaptive Elasticity: Automated scale-out within 180s on traffic surges; automatic contract during troughs.',
        blastRadius: 'Zero downtime. Adding dynamic target tracking policies does not interrupt running workloads or drop active connections.',
        procedureSteps: [
          `Analyze trailing 14-day CloudWatch CPUUtilization and Application Load Balancer RequestCountPerTarget metrics.`,
          `Update ASG capacity boundaries: set Min=${recommendedMin}, Max=${recommendedMax}, Desired=${asg.desiredCapacity}.`,
          `Create an AWS Auto Scaling Target Tracking policy targeting 65% ASGAverageCPUUtilization with 180s instance warmup.`,
          `Optionally configure a Mixed Instances Policy (e.g. 30% On-Demand base, 70% Spot for spikes) to reduce burst capacity costs by up to 70%.`,
          `Enable Target Group connection draining (deregistration_delay = 30s) to guarantee zero HTTP 502s on scale-in.`,
        ],
        pros: [
          `Recovers ~$${estimatedSavings}/month in idle server runtime during low-traffic periods.`,
          `Protects against traffic spikes by automatically launching nodes up to Max=${recommendedMax} during unexpected load surges.`,
        ],
        consAndCaveats: [
          `Set estimated_instance_warmup between 180s and 300s to allow application boot and JIT warm-up before CloudWatch metrics influence scale decisions.`,
          `Avoid combining Target Tracking with aggressive manual Step Scaling on the same metric to prevent scaling thrash.`,
        ],
        cliPlaybook: `aws autoscaling update-auto-scaling-group \\\n  --auto-scaling-group-name "${asg.asgName}" \\\n  --min-size ${recommendedMin} \\\n  --max-size ${recommendedMax}\n\naws autoscaling put-scaling-policy \\\n  --auto-scaling-group-name "${asg.asgName}" \\\n  --policy-name "dynamic-target-tracking-cpu65" \\\n  --policy-type TargetTrackingScaling \\\n  --target-tracking-configuration '{"PredefinedMetricSpecification":{"PredefinedMetricType":"ASGAverageCPUUtilization"},"TargetValue":65.0,"EstimatedInstanceWarmup":180}'`,
        terraformPlaybook: `# Dynamic Target Tracking Policy for ${asg.asgName}\nresource "aws_autoscaling_policy" "dynamic_cpu_tracking" {\n  name                   = "target-tracking-cpu-65"\n  autoscaling_group_name = "${asg.asgName}"\n  policy_type            = "TargetTrackingScaling"\n  estimated_instance_warmup = 180\n\n  target_tracking_configuration {\n    predefined_metric_specification {\n      predefined_metric_type = "ASGAverageCPUUtilization"\n    }\n    target_value = 65.0\n  }\n}\n\n# Optional: Mixed Instances Policy (30% On-Demand Base, 70% Spot)\n# Updates launch template to leverage Spot pricing for dynamic scale-out nodes\n# aws_autoscaling_group.${safeHclName}: set mixed_instances_policy with on_demand_percentage_above_base_capacity = 30`,
        consolePlaybook: `1. Open EC2 Console > Auto Scaling Groups > Select "${asg.asgName}".\n2. In Details, click "Edit", set Minimum Capacity to ${recommendedMin} and Maximum Capacity to ${recommendedMax} > Update.\n3. Navigate to "Automatic scaling" tab > Click "Create dynamic scaling policy".\n4. Policy type: "Target tracking scaling", Metric type: "Average CPU utilization", Target value: 65% > Create.`,
        verificationCmd: `aws autoscaling describe-policies --auto-scaling-group-name "${asg.asgName}" --query "ScalingPolicies[*].[PolicyName,PolicyType,TargetTrackingConfiguration.TargetValue]"`,
        rollbackPlaybook: `aws autoscaling delete-policy --auto-scaling-group-name "${asg.asgName}" --policy-name "dynamic-target-tracking-cpu65"`,
      });
    }
  }

  // =========================================================================
  // 8. SECURITY & GUARDRAILS: Open 0.0.0.0/0 Security Group Ingress
  // =========================================================================
  for (const sg of resources.securityGroupsWithOpenPorts || []) {
    const isSSH = sg.openPort === 22;
    const isDB = [3306, 5432, 27017, 6379].includes(sg.openPort);
    const serviceLabel = isSSH ? 'SSH (Port 22)' : isDB ? `Database (Port ${sg.openPort})` : `Port ${sg.openPort}`;

    insights.push({
      id: `insight-sg-open-${sg.groupId}-${sg.openPort}`,
      resourceId: sg.groupId,
      resourceType: 'SECURITY_GROUP',
      service: 'Amazon VPC / Security',
      category: 'security',
      pillar: 'security_guardrails',
      title: `Revoke 0.0.0.0/0 Public Ingress on ${serviceLabel} in ${sg.groupName}`,
      findingReason: `Security Group "${sg.groupName}" (${sg.groupId}) allows unrestricted incoming traffic (0.0.0.0/0) on ${serviceLabel}. This exposes your internal infrastructure to automated brute-force attacks and port scans worldwide.`,
      devopsRationale: `Modern DevOps platform engineering deprecates public SSH ports completely. By adopting AWS Systems Manager (SSM) Session Manager or EC2 Instance Connect Endpoint (EICE), engineers get encrypted, IAM-authenticated shell access without opening port 22 or paying $3.65/mo for bastion public IPv4s.`,
      estimatedMonthlySavingsUsd: 0,
      riskLevel: 'medium',
      performanceImpact: 'Security Hardening: Eliminates 99% of automated credential stuffing and botnet discovery.',
      blastRadius: 'Ensure team members have configured AWS SSM Session Manager or VPN access before revoking public ingress.',
      procedureSteps: [
        `Verify SSM Agent is online on target EC2 instances (aws ssm describe-instance-information) or deploy an EC2 Instance Connect Endpoint.`,
        `Revoke 0.0.0.0/0 and ::/0 (IPv6) ingress rules on port ${sg.openPort} in Security Group ${sg.groupId}.`,
      ],
      pros: [
        `Eliminates public brute-force attack surface on ${serviceLabel} and enables removing public IPv4 addresses ($3.65/mo saved per node).`,
      ],
      consAndCaveats: [
        `Remember to check and revoke both IPv4 (0.0.0.0/0) and IPv6 (::/0) rules—leaving ::/0 open on port ${sg.openPort} while revoking 0.0.0.0/0 is a common security oversight.`,
        `Ensure CI/CD deploy pipelines that use direct SSH are switched to SSM Run Command or EICE before revoking port 22.`,
      ],
      cliPlaybook: `aws ec2 revoke-security-group-ingress \\\n  --group-id ${sg.groupId} \\\n  --protocol ${sg.protocol} \\\n  --port ${sg.openPort} \\\n  --cidr 0.0.0.0/0`,
      terraformPlaybook: `# Update aws_security_group rule to restrict cidr_blocks to internal VPC\nresource "aws_security_group_rule" "internal_ingress" {\n  security_group_id = "${sg.groupId}"\n  type              = "ingress"\n  from_port         = ${sg.openPort}\n  to_port           = ${sg.openPort}\n  protocol          = "${sg.protocol}"\n  cidr_blocks       = ["10.0.0.0/16"] # Restricted to internal VPC\n}`,
      consolePlaybook: `1. Open EC2 Console > Network & Security > Security Groups.\n2. Select "${sg.groupId}".\n3. Click "Edit inbound rules".\n4. Locate the rule with Port ${sg.openPort} and Source 0.0.0.0/0 (and ::/0 if present).\n5. Click "Delete" rule > Save rules.`,
      verificationCmd: `aws ec2 describe-security-group-rules --filters "Name=group-id,Values=${sg.groupId}"`,
    });
  }

  // =========================================================================
  // 9. OBSERVABILITY: CloudWatch Log Groups "Never Expire"
  // =========================================================================
  for (const lg of resources.cloudWatchLogGroupsNeverExpire || []) {
    const monthlyCost = lg.storedBytesGb * 0.03; // $0.03/GB-month
    insights.push({
      id: `insight-cw-retention-${lg.logGroupName.replace(/[^a-zA-Z0-9]/g, '-')}`,
      resourceId: lg.logGroupName,
      resourceType: 'CLOUDWATCH',
      service: 'Amazon CloudWatch',
      category: 'observability',
      pillar: 'observability',
      title: `Set 30-Day Retention on CloudWatch Log Group "${lg.logGroupName}"`,
      findingReason: `Log group has retention configured to "Never Expire" holding ${(lg.storedBytesGb).toFixed(1)} GB of historical application logs. CloudWatch charges $0.03/GB-month indefinitely for cold logs you likely never query.`,
      devopsRationale: `In operational SRE practice, live debug logs in CloudWatch are rarely needed after 30 days. DevOps standard pattern is to enforce a 14-day (non-prod) or 30-day (prod) retention window, and stream compliance/audit logs to S3 Glacier for long-term cold storage at a 90% discount.`,
      estimatedMonthlySavingsUsd: Math.round(monthlyCost * 0.7 * 100) / 100,
      riskLevel: 'none',
      performanceImpact: 'Operational Hygiene: Faster CloudWatch Logs Insights query scans and automated cleanup of obsolete debug logs.',
      blastRadius: 'Zero Downtime — Applies to existing and future log streams automatically.',
      procedureSteps: [
        `Confirm whether "${lg.logGroupName}" requires long-term regulatory archival (if so, export to S3 Glacier Instant Retrieval first).`,
        `Apply 30-day retention policy via aws logs put-retention-policy.`,
      ],
      pros: [
        `Stops compounding $0.03/GB-month storage bloat permanently with zero runtime impact.`,
        `Speeds up CloudWatch Logs Insights queries by bounding the default indexed log volume.`,
      ],
      consAndCaveats: [
        `Logs older than the retention window (30 days) are permanently deleted within 24–72 hours of applying the policy; export compliance/security logs to S3 before enabling if multi-year retention is required.`,
      ],
      cliPlaybook: `aws logs put-retention-policy \\\n  --region ${lg.region} \\\n  --log-group-name "${lg.logGroupName}" \\\n  --retention-in-days 30`,
      terraformPlaybook: `resource "aws_cloudwatch_log_group" "app_logs" {\n  name              = "${lg.logGroupName}"\n  retention_in_days = 30 # Set automated 30-day retention\n}`,
      consolePlaybook: `1. Open CloudWatch Console > Logs > Log groups.\n2. Locate "${lg.logGroupName}".\n3. Click Actions > Edit retention setting.\n4. Select "30 days (1 month)" > Save.`,
      verificationCmd: `aws logs describe-log-groups --log-group-name-prefix "${lg.logGroupName}" --query "logGroups[0].retentionInDays"`,
      rollbackPlaybook: `aws logs delete-retention-policy --log-group-name "${lg.logGroupName}"`,
    });
  }

  // =========================================================================
  // 10. STORAGE & S3: Abort Incomplete Multipart Uploads
  // =========================================================================
  for (const s3 of resources.s3BucketsWithoutLifecycle || []) {
    const wastedGb = s3.incompleteMultipartGb || 250;
    const monthlyWastedUsd = wastedGb * 0.023; // $0.023/GB
    insights.push({
      id: `insight-s3-abort-${s3.bucketName}`,
      resourceId: s3.bucketName,
      resourceType: 'S3',
      service: 'Amazon S3',
      category: 'quick_win',
      pillar: 'storage_db',
      title: `Purge Ghost Multipart Uploads on S3 Bucket "${s3.bucketName}"`,
      findingReason: `Bucket lacks an automated S3 Lifecycle configuration to abort incomplete multipart uploads. Failed or interrupted uploads accumulate hidden chunk data billed at full standard S3 rates.`,
      devopsRationale: `Every senior DevOps engineer enables an automated 7-day AbortIncompleteMultipartUpload rule on every newly provisioned S3 bucket in their Terraform baseline modules.`,
      estimatedMonthlySavingsUsd: Math.round(monthlyWastedUsd * 100) / 100,
      riskLevel: 'none',
      performanceImpact: 'Zero Impact: Only purges abandoned, failed multipart uploads older than 7 days.',
      blastRadius: 'Zero risk to completed objects or valid application uploads.',
      procedureSteps: [
        `Inspect existing lifecycle rules on s3://${s3.bucketName} so existing rules are preserved when appending the new rule.`,
        `Apply AbortIncompleteMultipartUpload (DaysAfterInitiation: 7) lifecycle policy.`,
      ],
      pros: [
        `Automatically reclaims hidden Standard storage charges ($0.023/GB-mo) from interrupted/abandoned multipart uploads.`,
        `Zero S3 lifecycle transition request fees for aborting incomplete multipart uploads.`,
      ],
      consAndCaveats: [
        `aws s3api put-bucket-lifecycle-configuration overwrites the entire lifecycle rule array—always merge with existing rules if the bucket already has transition rules.`,
        `If combining with S3 Intelligent-Tiering, note that objects smaller than 128 KB are not auto-tiered and Intelligent-Tiering charges a $0.0025 per 1,000 objects monitoring fee.`,
      ],
      cliPlaybook: `aws s3api put-bucket-lifecycle-configuration \\\n  --bucket "${s3.bucketName}" \\\n  --lifecycle-configuration '{\n    "Rules": [{\n      "ID": "AbortIncompleteMultipartUploadRule",\n      "Status": "Enabled",\n      "Filter": { "Prefix": "" },\n      "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }\n    }]\n  }'`,
      terraformPlaybook: `resource "aws_s3_bucket_lifecycle_configuration" "cleanup" {\n  bucket = "${s3.bucketName}"\n  rule {\n    id     = "auto-abort-incomplete-multipart"\n    status = "Enabled"\n    abort_incomplete_multipart_upload {\n      days_after_initiation = 7\n    }\n  }\n}`,
      consolePlaybook: `1. Open S3 Console > Buckets > Select "${s3.bucketName}".\n2. Management tab > Create lifecycle rule.\n3. Rule name: "AbortIncompleteUploads".\n4. Scope: Apply to all objects.\n5. Check "Delete expired object delete markers or incomplete multipart uploads".\n6. Set Days to 7 > Save rule.`,
      verificationCmd: `aws s3api get-bucket-lifecycle-configuration --bucket "${s3.bucketName}"`,
    });
  }

  // =========================================================================
  // 11. SERVERLESS: Lambda Memory Overprovisioning & Graviton
  // =========================================================================
  for (const fn of resources.lambdaFunctions || []) {
    if (fn.memoryMb >= 512 && fn.maxMemoryUsedMb < fn.memoryMb * 0.4) {
      const targetMb = Math.max(Math.ceil((fn.maxMemoryUsedMb * 1.5) / 64) * 64, 128);
      insights.push({
        id: `insight-lambda-rightsize-${fn.functionName}`,
        resourceId: fn.functionName,
        resourceType: 'LAMBDA',
        service: 'AWS Lambda',
        category: 'rightsizing',
        pillar: 'compute_modernization',
        title: `Rightsize Lambda "${fn.functionName}" (${fn.memoryMb}MB -> ${targetMb}MB, Graviton ARM64)`,
        findingReason: `Function is provisioned with ${fn.memoryMb}MB RAM, but peak execution memory never exceeded ${fn.maxMemoryUsedMb}MB over 30 days. Downsizing memory and switching to arm64 architecture reduces invocation duration cost by up to 60%.`,
        devopsRationale: `Lambda billing is proportional to (Allocated Memory x Execution Time). Over-allocating memory for I/O-bound functions (waiting on RDS/S3/HTTP) results in direct linear waste. Migrating Lambda runtimes (Node 18+, Python 3.10+, Go) to ARM64 Graviton2 delivers 20% lower cost per millisecond and up to 19% better performance.`,
        estimatedMonthlySavingsUsd: 38.5,
        riskLevel: 'none',
        performanceImpact: `Safe Headroom: Target ${targetMb}MB leaves 50% safety buffer above peak observed memory while Graviton2 boosts IPC by ~19%.`,
        blastRadius: 'Zero Downtime — AWS creates a new version/alias automatically.',
        procedureSteps: [
          `Verify function dependencies do not include x86-specific native binaries (.so files compiled for x86_64).`,
          `Update function architecture to arm64 and memory size to ${targetMb}MB via aws lambda update-function-configuration.`,
          `Compare CloudWatch Duration p95 before and after to confirm execution latency stays flat or improves.`,
        ],
        pros: [
          `20% lower GB-second rate on ARM64 ($0.0000133334 vs $0.0000166667) plus memory right-sizing savings.`,
          `Instant 1-command rollback if any native dependency requires x86_64.`,
        ],
        consAndCaveats: [
          `Lambda allocates vCPU proportionally to memory (1,769 MB = 1 full vCPU). If "${fn.functionName}" is CPU-bound (e.g., image compression, crypto, PDF rendering) rather than I/O-bound, lowering memory below ${fn.memoryMb}MB can increase execution duration—always check p95 Duration after right-sizing.`,
        ],
        cliPlaybook: `aws lambda update-function-configuration \\\n  --region ${fn.region} \\\n  --function-name "${fn.functionName}" \\\n  --memory-size ${targetMb} \\\n  --architectures arm64`,
        terraformPlaybook: `resource "aws_lambda_function" "fn" {\n  function_name = "${fn.functionName}"\n  memory_size   = ${targetMb}\n  architectures = ["arm64"]\n}`,
        consolePlaybook: `1. Open Lambda Console > Functions > "${fn.functionName}".\n2. Configuration > General configuration > Edit.\n3. Change Memory to ${targetMb} MB.\n4. Change Architecture to arm64 > Save.`,
        verificationCmd: `aws lambda get-function-configuration --function-name "${fn.functionName}" --query "[MemorySize,Architectures]"`,
      });
    }
  }

  // Deduplicate and return insights sorted by ROI
  const seen = new Set<string>();
  const uniqueInsights = insights.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return uniqueInsights.sort((a, b) => b.estimatedMonthlySavingsUsd - a.estimatedMonthlySavingsUsd);
}
