import { db } from '@/lib/db';
import { RiskTier, classifyActionRisk } from '@/lib/aws/safety-tier';
import { detectCostAnomalies } from '@/lib/aws/anomaly-hunter';
import { calculateCommitmentScenarios } from '@/lib/aws/savings-plans';
import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveRdsInstances } from '@/lib/aws/rds-client';
import {
  fetchLiveCloudWaste,
  fetchLiveEc2Fleet,
  fetchLiveS3Buckets,
  fetchLiveLambdaFunctions,
  fetchLiveElastiCacheClusters,
  fetchLiveEcsServices,
} from '@/lib/aws/live-discovery';

export interface RankedActionItem {
  id: string;
  rank: number;
  title: string;
  moduleKey: string;
  moduleLabel: string;
  moduleHref: string;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  confidencePercent: number;
  riskTier: RiskTier;
  summary: string;
  plainEnglishWhy: string;
  performanceImpact?: string;
  procedureSteps?: string[];
  pros?: string[];
  consAndCaveats?: string[];
  referenceLinks?: Array<{ label: string; url: string }>;
  utilizationEvidence: Array<{
    label: string;
    value: string;
  }>;
  dryRunCommand: string;
  rollbackCommand: string;
  actionCtaLabel: string;
  status: 'pending' | 'applied' | 'verified';
}

export const IPV6_DUALSTACK_PROCEDURE_STEPS = [
  '1. Enable Dual-Stack VPC CIDR: Associate a free Amazon-provided /56 IPv6 CIDR block with your VPC (aws ec2 associate-vpc-cidr-block --amazon-provided-ipv6-cidr-block).',
  '2. Allocate /64 Subnet CIDR Blocks: Assign /64 IPv6 blocks to public and private subnets and enable auto-assign IPv6 on creation.',
  '3. Deploy Free Egress-Only Internet Gateway (EIGW): Create an EIGW for private subnets and route ::/0 -> eigw-id in private route tables (and ::/0 -> igw-id in public route tables).',
  '4. Audit Security Groups, NACLs & Firewalls for IPv6 (::/0): Explicitly mirror ingress/egress rules for IPv6 alongside IPv4 in Security Groups, Network ACLs, and AWS WAF.',
  '5. Switch Edge ALBs to Dual-Stack & Strip Backend Public IPv4s: Configure ALB/CloudFront with ip_address_type = "dualstack", disable public IPv4 on backend EC2/ECS/RDS nodes ($3.65/mo saved per IP), and use AWS SSM Session Manager or EC2 Instance Connect Endpoint (EICE) for SSH.',
];

export const IPV6_DUALSTACK_PROS = [
  'Eliminates AWS $0.005/hr ($3.65/mo or $43.80/yr) Public IPv4 surcharge per backend EC2, ECS, EKS, or RDS instance.',
  'Free Outbound Egress via EIGW: Egress-Only Internet Gateway (EIGW) processes outbound IPv6 traffic at $0.00/hr and $0.00/GB (vs $0.045/hr + $0.045/GB on NAT Gateway).',
  'Performance Positive: Eliminates stateful NAT44 packet translation latency and prevents SNAT ephemeral port exhaustion (ErrorPortAllocation) under high connection concurrency.',
  'Solves RFC1918 Private IPv4 Exhaustion: Each /64 subnet provides 18 quintillion IPv6 addresses for high-density EKS/ECS container pods.',
];

export const IPV6_DUALSTACK_CAVEATS = [
  'Not every client, ISP or third-party service supports IPv6 yet, so a full switch is rarely possible. Dual-stack is the safe path.',
  'Check that your security groups, NACLs and firewall rules also cover IPv6 (::/0). They are separate rules and easy to forget.',
  'Not every public address is waste. The public endpoints that must exist (e.g., internet-facing Dual-Stack ALBs or NAT Gateways for IPv4-only APIs) will still cost money ($3.65/mo per AZ).',
  'BYOIP (Bring Your Own IP) addresses are exempt from the $0.005/hr charge, but require a minimum /24 prefix (256 IPs) plus RIR/BGP management—so that only makes sense at larger scale.',
];

export const IPV6_REFERENCE_LINKS = [
  { label: 'OpsLyft: Elastic IP & Public IPv4 Charges', url: 'https://www.opslyft.com/blog/elastic-ip-charges' },
  { label: 'RIPE Labs: AWS Introduces Charges for Public IPv4 Use', url: 'https://labs.ripe.net/author/dan-fidler/aws-introduces-charges-for-public-ipv4-use' },
];

/**
 * Deterministically ranks ALL actionable items across every platform module by dollar impact.
 * Surfaces 100% of discovered optimizations — from major architecture wins down to $0.10/mo micro-savings —
 * enriched with step-by-step procedures, performance gains, pros, and production caveats/cons.
 */
export async function getRankedActionList(tenantId: string): Promise<RankedActionItem[]> {
  const [snapshots, computeRecs, remediations, awsAuth] = await Promise.all([
    db.costDailySnapshot
      .findMany({
        where: { tenantId },
        orderBy: { usageDate: 'asc' },
      })
      .catch(() => []),
    db.computeRecommendation
      .findMany({
        where: { tenantId, isActive: true },
      })
      .catch(() => []),
    db.remediationAction
      .findMany({
        where: { tenantId },
        orderBy: { executedAt: 'desc' },
      })
      .catch(() => []),
    getTenantAwsAuth(tenantId).catch(() => null),
  ]);

  // Build set of already-fixed resource IDs (excluding rolled_back actions)
  const completedTokens = new Set<string>();
  for (const rem of remediations) {
    if (rem.status === 'success' || rem.status === 'completed') {
      completedTokens.add(rem.resourceId);
      completedTokens.add(rem.id);
      const matches = rem.resourceId.match(/(i-[a-z0-9]+|vol-[a-z0-9]+|eipalloc-[a-z0-9]+|snap-[a-z0-9]+|nat-[a-z0-9]+|s3:\/\/[^\s,]+|[a-zA-Z0-9._-]+)/g) || [];
      for (const m of matches) {
        if (m.length > 3 && m !== 'others') completedTokens.add(m);
      }
    }
  }

  const isAlreadyFixed = (resId: string, actionId?: string): boolean => {
    if (actionId && completedTokens.has(actionId)) return true;
    if (completedTokens.has(resId)) return true;
    for (const token of Array.from(completedTokens)) {
      if (token.length >= 6 && resId.includes(token)) return true;
    }
    return false;
  };

  const totalSpend = snapshots.reduce((sum, s) => sum + s.amountUsd, 0);
  const anomalies = detectCostAnomalies(snapshots);
  const savingsPlans = calculateCommitmentScenarios(Math.max(totalSpend, 2500));

  const candidates: Array<Omit<RankedActionItem, 'rank'>> = [];
  let liveWaste: any[] = [];
  let liveEc2: any[] = [];
  let liveS3: any[] = [];
  let liveLambda: any[] = [];
  let liveElastiCache: any[] = [];
  let liveEcs: any[] = [];

  // 1. Live AWS Fleet Discovery Across All Services
  if (awsAuth) {
    try {
      const [liveRds, waste, fleet, s3Buckets, lambdas, caches, ecsServices] = await Promise.all([
        fetchLiveRdsInstances(awsAuth.creds, awsAuth.region).catch(() => []),
        fetchLiveCloudWaste(awsAuth.creds, awsAuth.region).catch(() => []),
        fetchLiveEc2Fleet(awsAuth.creds, awsAuth.region).catch(() => []),
        fetchLiveS3Buckets(awsAuth.creds, awsAuth.region, awsAuth.accountId).catch(() => []),
        fetchLiveLambdaFunctions(awsAuth.creds, awsAuth.region).catch(() => []),
        fetchLiveElastiCacheClusters(awsAuth.creds, awsAuth.region).catch(() => []),
        fetchLiveEcsServices(awsAuth.creds, awsAuth.region).catch(() => []),
      ]);

      // 1A. RDS & Aurora Databases
      for (const inst of liveRds) {
        const actId = `act-rds-${inst.dbInstanceIdentifier.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        if (inst.monthlySavingsUsd > 0 && !isAlreadyFixed(inst.dbInstanceIdentifier, actId)) {
          candidates.push({
            id: actId,
            title: inst.primaryOptimizationAction,
            moduleKey: 'database-tuner',
            moduleLabel: 'RDS & DynamoDB Tuner',
            moduleHref: '/database-tuner',
            monthlySavingsUsd: Number(inst.monthlySavingsUsd.toFixed(2)),
            annualSavingsUsd: Number((inst.monthlySavingsUsd * 12).toFixed(2)),
            confidencePercent: 98,
            riskTier: 'TIER_1',
            summary: `${inst.dbInstanceIdentifier} is provisioned on ${inst.instanceClass} (${inst.engine}). ${inst.remediationReason}`,
            plainEnglishWhy: `Modernizing ${inst.dbInstanceIdentifier} from ${inst.instanceClass} to ${inst.recommendedInstanceClass} (Graviton) and optimizing storage/Multi-AZ delivers up to 30% higher query throughput at an 18-50% lower hourly rate.`,
            performanceImpact: 'Up to +30% SQL query throughput on AWS Graviton3 DDR5 memory + 3,000 baseline gp3 IOPS.',
            procedureSteps: [
              `Take a manual pre-change DB snapshot of ${inst.dbInstanceIdentifier}.`,
              `Modify instance class to ${inst.recommendedInstanceClass} and storage to gp3 (schedule during maintenance window or use Multi-AZ rolling failover).`,
              `Monitor CloudWatch DatabaseConnections, ReadLatency, and WriteLatency post-upgrade.`,
            ],
            pros: [
              `18%–50% lower monthly RDS compute and storage run-rate (+$${inst.monthlySavingsUsd.toFixed(2)}/mo).`,
              `Higher memory bandwidth and dedicated physical ARM64 cores on Graviton.`,
            ],
            consAndCaveats: [
              `Changing RDS instance class triggers a brief DNS failover (~30–60s if Multi-AZ, or ~3–5m reboot if Single-AZ); schedule during low-traffic window.`,
              `Never disable Multi-AZ on customer-facing production databases—only disable Multi-AZ on non-prod dev/staging/QA instances.`,
            ],
            utilizationEvidence: [
              { label: 'Current Engine & Size', value: `${inst.engine} on ${inst.instanceClass}` },
              { label: 'Recommended Target', value: `${inst.recommendedInstanceClass} (${inst.storageType})` },
              { label: 'Projected Net Savings', value: `+$${inst.monthlySavingsUsd.toFixed(2)}/mo` },
            ],
            dryRunCommand: inst.cliSnippet,
            rollbackCommand: `aws rds modify-db-instance --region ${awsAuth.region} --db-instance-identifier ${inst.dbInstanceIdentifier} --db-instance-class ${inst.instanceClass} --no-apply-immediately`,
            actionCtaLabel: 'Modernize Database',
            status: 'pending',
          });
        }
      }

      liveWaste = waste.filter((w) => !isAlreadyFixed(w.resourceId, `act-waste-${w.resourceId}`));
      liveEc2 = fleet.filter((e) => !isAlreadyFixed(e.instanceId, `act-ec2-${e.instanceId}`));
      liveS3 = s3Buckets.filter((b) => !b.hasLifecyclePolicy && !isAlreadyFixed(b.bucketName, `act-s3-${b.bucketName}`));
      liveLambda = lambdas.filter((fn) => fn.architecture === 'x86_64' && !isAlreadyFixed(fn.functionName, `act-lambda-${fn.functionName}`));
      liveElastiCache = caches.filter((c: any) => !c.isGraviton && !isAlreadyFixed(c.clusterId, `act-cache-${c.clusterId}`));
      liveEcs = ecsServices.filter((s: any) => s.taskDefinition?.cpuArchitecture === 'X86_64' && !isAlreadyFixed(s.serviceName, `act-ecs-${s.serviceName}`));
    } catch (e) {
      console.error('Failed to query live AWS resources in action-ranker:', e);
    }
  }

  // 2. Compute Savings Plans Commitment (if qualified by spend volume)
  const sp1 = savingsPlans.scenarios[0];
  if (sp1 && sp1.estimatedMonthlySavingsUsd > 0 && totalSpend > 1000 && !isAlreadyFixed('act-savings-plan')) {
    candidates.push({
      id: 'act-savings-plan',
      title: 'Lock In 1-Year Compute Savings Plan (28% No-Upfront Discount)',
      moduleKey: 'savings-plans',
      moduleLabel: 'Savings Plans & RIs',
      moduleHref: '/savings-plans',
      monthlySavingsUsd: Number(sp1.estimatedMonthlySavingsUsd.toFixed(2)),
      annualSavingsUsd: Number((sp1.estimatedMonthlySavingsUsd * 12).toFixed(2)),
      confidencePercent: 98,
      riskTier: 'TIER_0',
      summary: `Historical compute spend qualifies for a flexible Compute Savings Plan covering EC2, Fargate, and Lambda across all regions.`,
      plainEnglishWhy: 'Compute Savings Plans apply automatically to compute usage regardless of family, size, or region. Since your baseline usage has stayed consistent, a 1-year No-Upfront commitment yields an automatic 28% discount with zero operational disruption.',
      performanceImpact: 'Zero runtime or architectural change — purely a billing layer discount applied automatically by AWS.',
      procedureSteps: [
        'Complete all pending right-sizing and Graviton modernizations first so you do not over-commit to bloated usage.',
        `Purchase a 1-Year No-Upfront Compute Savings Plan at $${sp1.recommendedHourlyCommitUsd}/hr (covering 70%–80% of steady-state P20 baseline).`,
        'Monitor Savings Plans Utilization % in Cost Explorer to ensure 100% hourly commitment utilization.',
      ],
      pros: [
        'Automatic ~28% discount across EC2, AWS Fargate, and AWS Lambda across any AWS region or OS.',
        'Freely shift between x86 and ARM64 Graviton or move from EC2 to Fargate/Lambda without losing the discount.',
      ],
      consAndCaveats: [
        'AWS Savings Plans cannot be canceled once purchased (after the 7-day return window); committing to 100% of peak spend will result in unused commitment waste during traffic troughs.',
        'Does not cover RDS, ElastiCache, or OpenSearch (those require service-specific Reserved Instances).',
      ],
      utilizationEvidence: [
        { label: 'Consistent Baseline Spend', value: `$${Math.round(totalSpend)}/mo` },
        { label: 'Recommended Hourly Commit', value: `$${sp1.recommendedHourlyCommitUsd}/hr` },
        { label: 'Break-Even Period', value: `${sp1.breakEvenMonths} month` },
      ],
      dryRunCommand: `aws savingsplans describe-savings-plans-offerings`,
      rollbackCommand: '# Note: AWS Savings Plans cannot be canceled once purchased. Human review required.',
      actionCtaLabel: 'Explore Commitment Simulator',
      status: 'pending',
    });
  }

  // 3. ALL Cloud Waste & Micro-Savings Items (Detached EBS, Attached gp2->gp3, Idle EIPs, Public IPv4 Taxes / IPv6 Dual-Stack, Aged Snapshots, NAT Gateways)
  for (const w of liveWaste) {
    const isGp2Upgrade = w.status?.includes('gp3 upgrade') || w.id?.includes('gp2');
    const isIpv4Tax = w.id?.includes('ipv4-tax');
    const isIdleEip = w.resourceType === 'elastic_ip' && !isIpv4Tax;
    const isSnapshot = w.resourceType === 'ebs_snapshot';
    const isNatVpce = w.resourceType === 'nat_gateway';

    const title = isGp2Upgrade
      ? `Upgrade Attached gp2 Volume ${w.resourceName} to gp3 (Zero Downtime)`
      : isIpv4Tax
      ? `Eliminate $3.65/mo Public IPv4 Tax on ${w.resourceName} (Dual-Stack IPv6 Safe Path)`
      : isSnapshot
      ? `Archive or Purge Aged EBS Snapshot ${w.resourceName}`
      : isNatVpce
      ? `Attach Free Gateway VPC Endpoint for ${w.resourceName}`
      : `Clean Up ${w.resourceType === 'ebs_volume' ? 'Unattached EBS Volume' : w.resourceType === 'elastic_ip' ? 'Idle Elastic IP' : 'Resource'} ${w.resourceName}`;

    const performanceImpact = isGp2Upgrade
      ? 'Performance Boost: Jumps baseline disk I/O from 100–300 IOPS (gp2) to 3,000 IOPS & 125 MB/s (gp3) online with zero reboot.'
      : isIpv4Tax || isIdleEip
      ? 'Performance Positive: Dual-Stack IPv6 + Egress-Only IGW eliminates stateful NAT44 translation latency and SNAT ephemeral port exhaustion.'
      : isNatVpce
      ? 'Performance Boost: Routes S3/DynamoDB traffic directly over AWS private backbone at up to 100 Gbps, bypassing NAT Gateway hops.'
      : 'Zero runtime performance impact — reclaims idle unattached cloud capacity.';

    const procedureSteps = isIpv4Tax || isIdleEip
      ? IPV6_DUALSTACK_PROCEDURE_STEPS
      : isGp2Upgrade
      ? [
          `Verify EBS volume ${w.resourceId} is in 'in-use' or 'available' state without an active modification in progress.`,
          `Run aws ec2 modify-volume --volume-id ${w.resourceId} --volume-type gp3 (executes live online with zero reboot).`,
          `Update Terraform/CloudFormation volume type to "gp3" to prevent IaC drift.`,
        ]
      : isNatVpce
      ? [
          `Identify all private subnet route tables routing 0.0.0.0/0 to your NAT Gateway.`,
          `Create free S3 & DynamoDB Gateway VPC Endpoints attached to those route tables.`,
          `Confirm prefix-list routes (pl-xxxxxx) are active via aws ec2 describe-route-tables.`,
        ]
      : [
          `Verify ${w.resourceId} has zero active mounts, DNS A-records, or AMI registrations.`,
          `Execute pre-deletion snapshot/backup command if retaining historical data.`,
          `Run the AWS CLI cleanup command to stop recurring hourly billing.`,
        ];

    const pros = isIpv4Tax || isIdleEip
      ? IPV6_DUALSTACK_PROS
      : isGp2Upgrade
      ? [
          `Immediate 20% lower storage cost ($0.08/GB-mo vs $0.10/GB-mo) — even minor 8GB–30GB root volumes save money every month.`,
          `Up to 30x higher baseline IOPS (3,000 IOPS vs 100 IOPS on small gp2 disks) with zero burst-credit exhaustion.`,
          `100% live online conversion with zero downtime or instance restart.`,
        ]
      : isNatVpce
      ? [
          `100% free AWS feature ($0.00/hr and $0.00/GB) that eliminates $0.045/GB NAT Gateway data processing charges for S3 and DynamoDB.`,
          `Higher throughput and lower latency over AWS internal network.`,
        ]
      : [
          `Eliminates 100% of recurring wasted spend (+$${w.monthlyWasteCostUsd.toFixed(2)}/mo, +$${w.annualWasteCostUsd.toFixed(2)}/yr).`,
          `Cleans up account quota and security attack surface.`,
        ];

    const consAndCaveats = isIpv4Tax || isIdleEip
      ? IPV6_DUALSTACK_CAVEATS
      : isGp2Upgrade
      ? [
          `AWS enforces a 6-hour cooldown window before the same EBS volume can be modified again.`,
          `For gp2 volumes larger than 1 TB, check if peak workload IOPS exceed 3,000 IOPS before leaving gp3 at baseline defaults.`,
        ]
      : isNatVpce
      ? [
          `Gateway VPC Endpoints only cover S3 and DynamoDB in the same region; other services (ECR, Logs, STS) require Interface Endpoints ($7.30/mo per AZ) or IPv6 EIGW.`,
          `If outbound Security Group rules are restricted, allow the S3/DynamoDB prefix list ID (pl-xxxxxx).`,
        ]
      : isSnapshot
      ? [
          `Ensure the snapshot is not registered as the root block device of an active Launch Template or golden AMI before deleting.`,
        ]
      : [
          `Capture a final EBS snapshot ($0.05/GB-mo compressed) before deleting unattached volumes if point-in-time recovery may be needed.`,
        ];

    candidates.push({
      id: `act-waste-${w.resourceId.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      title,
      moduleKey: 'cleanup',
      moduleLabel: isIpv4Tax ? 'VPC IPv6 & Waste Cleaner' : 'Cloud Waste Cleaner',
      moduleHref: '/cleanup',
      monthlySavingsUsd: Number(w.monthlyWasteCostUsd.toFixed(2)),
      annualSavingsUsd: Number(w.annualWasteCostUsd.toFixed(2)),
      confidencePercent: 99,
      riskTier: 'TIER_0',
      summary: w.detectionReason,
      plainEnglishWhy: w.detectionReason,
      performanceImpact,
      procedureSteps,
      pros,
      consAndCaveats,
      referenceLinks: isIpv4Tax || isIdleEip ? IPV6_REFERENCE_LINKS : undefined,
      utilizationEvidence: [
        { label: 'Resource ID', value: w.resourceId },
        { label: 'Status / Action', value: w.status || w.resourceType },
        { label: 'Monthly & Annual Savings', value: `+$${w.monthlyWasteCostUsd.toFixed(2)}/mo ($${w.annualWasteCostUsd.toFixed(2)}/yr)` },
      ],
      dryRunCommand: w.cliDeleteCommand,
      rollbackCommand: w.rollbackCommand,
      actionCtaLabel: isGp2Upgrade ? 'Upgrade to gp3 Online' : isIpv4Tax ? 'View Dual-Stack IPv6 Plan' : 'Fix in Waste Cleaner',
      status: 'pending',
    });
  }

  // 4. ALL Live EC2 x86 Instances (Intel/AMD -> Graviton & AMD In-Place Modernization, no matter how small!)
  for (const inst of liveEc2.filter((i) => i.currentFamily !== 'graviton')) {
    const monthlySave = Number(Math.max(0.75, inst.monthlyCostUsd * 0.20).toFixed(2));
    const annualSave = Number((monthlySave * 12).toFixed(2));
    const targetAmd = inst.instanceType.replace(/^(t3|m5|c5|r5)\./, '$1a.');
    const targetGraviton = inst.instanceType
      .replace(/^t[23]a?\./, 't4g.')
      .replace(/^m[56]i?a?\./, 'm7g.')
      .replace(/^c[56]i?a?\./, 'c7g.')
      .replace(/^r[56]i?a?\./, 'r7g.');

    candidates.push({
      id: `act-ec2-${inst.instanceId}`,
      title: `Modernize EC2 ${inst.name} (${inst.instanceId} • ${inst.instanceType}) to Graviton (${targetGraviton}) or AMD (${targetAmd})`,
      moduleKey: 'ec2-autopilot',
      moduleLabel: 'EC2 Modernizer',
      moduleHref: '/ec2-autopilot',
      monthlySavingsUsd: monthlySave,
      annualSavingsUsd: annualSave,
      confidencePercent: 96,
      riskTier: 'TIER_1',
      summary: `Instance ${inst.name} (${inst.instanceId}) running on ${inst.instanceType} ($${inst.monthlyCostUsd.toFixed(2)}/mo) can save 10% in-place on AMD (${targetAmd}) or 20% on ARM64 Graviton (${targetGraviton}).`,
      plainEnglishWhy: `Every running x86 EC2 instance — even a micro or medium node — pays a 10% to 20% premium over AMD EPYC (${targetAmd}) and AWS Graviton (${targetGraviton}). Switching saves $${monthlySave.toFixed(2)}/mo ($${annualSave.toFixed(2)}/yr) per instance.`,
      performanceImpact: `Graviton (${targetGraviton}) provides dedicated physical cores (no hyper-threading jitter) and up to 40% better price-performance; AMD (${targetAmd}) provides identical x86 compatibility at 10% lower cost.`,
      procedureSteps: [
        `For zero-AMI-change x86 compatibility: stop ${inst.instanceId}, run modify-instance-attribute to ${targetAmd} (AMD EPYC), and start instance (~60s restart).`,
        `For maximum 20% savings + performance on Graviton (${targetGraviton}): verify arm64 AMI/Docker multi-arch support and launch or roll ASG to ${targetGraviton}.`,
      ],
      pros: [
        `Saves 10% (AMD ${targetAmd}) to 20% (Graviton ${targetGraviton}) on hourly EC2 compute (+$${monthlySave.toFixed(2)}/mo).`,
        `AMD switch requires zero OS/AMI changes; Graviton delivers higher IPC and DDR5 memory bandwidth.`,
      ],
      consAndCaveats: [
        `Changing EC2 instance type requires stopping and starting the instance (brief reboot window unless behind a multi-instance Auto Scaling Group).`,
        `Switching from x86_64 (${inst.instanceType}) to ARM64 (${targetGraviton}) requires an arm64 AMI; use ${targetAmd} if your workload depends on closed-source x86_64 binaries.`,
      ],
      utilizationEvidence: [
        { label: 'Instance ID & Name', value: `${inst.name} (${inst.instanceId})` },
        { label: 'Current Spec & Spend', value: `${inst.instanceType} ($${inst.monthlyCostUsd.toFixed(2)}/mo)` },
        { label: 'Target Spec', value: `${targetGraviton} (Graviton) / ${targetAmd} (AMD)` },
      ],
      dryRunCommand: `aws ec2 modify-instance-attribute --region ${awsAuth?.region || 'ap-southeast-1'} --instance-id ${inst.instanceId} --instance-type "{\\"Value\\": \\"${targetAmd}\\"}"`,
      rollbackCommand: `aws ec2 modify-instance-attribute --region ${awsAuth?.region || 'ap-southeast-1'} --instance-id ${inst.instanceId} --instance-type "{\\"Value\\": \\"${inst.instanceType}\\"}"`,
      actionCtaLabel: 'Modernize in EC2 Autopilot',
      status: 'pending',
    });
  }

  // 5. ALL S3 Buckets Missing Lifecycle / 7-Day Multipart Abort Rules
  for (const b of liveS3) {
    if (b.monthlySavingsUsd > 0) {
      candidates.push({
        id: `act-s3-${b.bucketName}`,
        title: `Enable S3 Intelligent-Tiering & 7-Day Multipart Abort on s3://${b.bucketName}`,
        moduleKey: 'storage-lens',
        moduleLabel: 'S3 Storage Lens',
        moduleHref: '/storage-lens',
        monthlySavingsUsd: Number(b.monthlySavingsUsd.toFixed(2)),
        annualSavingsUsd: Number((b.monthlySavingsUsd * 12).toFixed(2)),
        confidencePercent: 99,
        riskTier: 'TIER_0',
        summary: `Bucket s3://${b.bucketName} (${b.totalStorageTb} TB) has no active lifecycle tiering or incomplete multipart upload abort rule.`,
        plainEnglishWhy: `Without a lifecycle rule, failed multipart upload chunks remain in s3://${b.bucketName} forever and unaccessed objects stay in Standard storage ($0.023/GB). Adding a 7-day abort rule and Intelligent-Tiering is 100% zero-downtime and recovers $${b.monthlySavingsUsd.toFixed(2)}/mo.`,
        performanceImpact: 'Zero millisecond latency impact — S3 Intelligent-Tiering Frequent/Infrequent/Archive Instant Access tiers maintain identical sub-10ms first-byte latency and $0.00 retrieval fees.',
        procedureSteps: [
          `Fetch existing lifecycle configuration on s3://${b.bucketName} (if any) via aws s3api get-bucket-lifecycle-configuration.`,
          `Apply 7-day AbortIncompleteMultipartUpload rule and Intelligent-Tiering transition rule.`,
          `Verify rule activation in S3 Storage Lens after 24–48 hours.`,
        ],
        pros: [
          `Automatically cuts Infrequent Access storage by 40% (after 30d) and Archive Instant Access by 68% (after 90d) with $0.00 retrieval fees.`,
          `Purges orphaned incomplete multipart upload chunks automatically after 7 days.`,
        ],
        consAndCaveats: [
          `S3 Intelligent-Tiering charges a minor monitoring fee of $0.0025 per 1,000 objects/month and does not auto-tier objects smaller than 128 KB—if a bucket contains millions of tiny <128 KB files, use direct Lifecycle Standard-IA/Glacier rules instead.`,
        ],
        utilizationEvidence: [
          { label: 'Bucket Name', value: `s3://${b.bucketName}` },
          { label: 'Lifecycle Status', value: 'Missing (No auto-tiering or MPU abort)' },
          { label: 'Recoverable Savings', value: `+$${b.monthlySavingsUsd.toFixed(2)}/mo` },
        ],
        dryRunCommand: b.remediationSnippet,
        rollbackCommand: `aws s3api delete-bucket-lifecycle --bucket ${b.bucketName}`,
        actionCtaLabel: 'Apply S3 Lifecycle Rule',
        status: 'pending',
      });
    }
  }

  // 6. ALL Lambda Functions on x86_64 (Switch to ARM64 Graviton2 + 14-Day Log Retention)
  for (const fn of liveLambda) {
    const monthlySave = Number(Math.max(0.25, fn.monthlyCostUsd * 0.20).toFixed(2));
    const annualSave = Number((monthlySave * 12).toFixed(2));
    candidates.push({
      id: `act-lambda-${fn.functionName}`,
      title: `Switch Lambda ${fn.functionName} from x86_64 to ARM64 Graviton2`,
      moduleKey: 'serverless-tuner',
      moduleLabel: 'Serverless Tuner',
      moduleHref: '/serverless-tuner',
      monthlySavingsUsd: monthlySave,
      annualSavingsUsd: annualSave,
      confidencePercent: 97,
      riskTier: 'TIER_0',
      summary: `Lambda function ${fn.functionName} (${fn.runtime}, ${fn.memorySizeMb} MB) runs on x86_64. Switching architecture to arm64 cuts GB-second billing by 20%.`,
      plainEnglishWhy: `AWS Lambda on ARM64 Graviton2 charges 20% less per GB-second ($0.0000133 vs $0.0000167) and executes Node.js/Python workloads up to 19% faster with zero code changes.`,
      performanceImpact: 'Up to 19% faster execution duration on Graviton2 ARM64 cores, reducing both compute duration and cold-start overhead.',
      procedureSteps: [
        `Confirm ${fn.functionName} (${fn.runtime}) does not bundle x86-only compiled native C/C++ shared libraries.`,
        `Execute aws lambda update-function-configuration --function-name ${fn.functionName} --architectures arm64.`,
        `Check CloudWatch Logs and Duration p95 metrics on the next invocation.`,
      ],
      pros: [
        `20% instant price reduction per GB-second plus faster CPU execution (compounding total invocation savings up to ~30%).`,
        `Zero downtime deployment with instant 1-command revert to x86_64.`,
      ],
      consAndCaveats: [
        `If your Lambda deployment zip or Lambda Layer contains pre-compiled x86_64 linux binaries (e.g., custom ffmpeg or native pip wheels built on x86), rebuild the layer for manylinux_aarch64 / linux-arm64 before switching.`,
      ],
      utilizationEvidence: [
        { label: 'Function Name', value: fn.functionName },
        { label: 'Runtime & Memory', value: `${fn.runtime} • ${fn.memorySizeMb} MB (${fn.architecture})` },
        { label: 'Projected Savings', value: `+$${monthlySave.toFixed(2)}/mo ($${annualSave.toFixed(2)}/yr)` },
      ],
      dryRunCommand: `aws lambda update-function-configuration --region ${fn.region} --function-name ${fn.functionName} --architectures arm64`,
      rollbackCommand: `aws lambda update-function-configuration --region ${fn.region} --function-name ${fn.functionName} --architectures x86_64`,
      actionCtaLabel: 'Switch to ARM64',
      status: 'pending',
    });
  }

  // 7. ALL ElastiCache Clusters on Non-Graviton Nodes
  for (const c of liveElastiCache) {
    const monthlySave = Number(Math.max(1.50, (c.monthlyCostUsd || 49.64) * 0.20).toFixed(2));
    const targetNode = (c.nodeType || 'cache.t3.medium').replace(/cache\.(t2|t3|m5|r5)\./, 'cache.t4g.');
    candidates.push({
      id: `act-cache-${c.clusterId}`,
      title: `Upgrade ElastiCache ${c.clusterId} (${c.nodeType}) to Graviton (${targetNode})`,
      moduleKey: 'elasticache-tuner',
      moduleLabel: 'ElastiCache Tuner',
      moduleHref: '/elasticache-tuner',
      monthlySavingsUsd: monthlySave,
      annualSavingsUsd: Number((monthlySave * 12).toFixed(2)),
      confidencePercent: 96,
      riskTier: 'TIER_1',
      summary: `ElastiCache cluster ${c.clusterId} (${c.engine}) is running on x86 ${c.nodeType}. Upgrading to Graviton saves 20% with higher Redis/Memcached throughput.`,
      plainEnglishWhy: `Graviton-based ElastiCache nodes deliver 20% lower hourly pricing and up to 30% higher throughput for Redis and Memcached workloads.`,
      performanceImpact: 'Up to +30% Redis/Valkey ops/sec throughput and lower p99 sub-millisecond tail latency on Graviton.',
      procedureSteps: [
        `Verify ElastiCache engine version on ${c.clusterId} is Redis 5.0.6+ (or Valkey 7.2+) which supports Graviton (${targetNode}).`,
        `Modify cache node type to ${targetNode} (uses rolling replica replacement on Multi-AZ Replication Groups).`,
      ],
      pros: [
        `20% lower hourly node cost (+$${monthlySave.toFixed(2)}/mo) and higher network/memory throughput.`,
        `Zero application code changes required (Redis/Memcached wire protocol is architecture-agnostic).`,
      ],
      consAndCaveats: [
        `Single-node ElastiCache clusters (without a read replica / Multi-AZ replication group) experience a brief cache flush/reconnection during node type modification.`,
      ],
      utilizationEvidence: [
        { label: 'Cluster ID', value: c.clusterId },
        { label: 'Current Node Type', value: c.nodeType },
        { label: 'Target Graviton Node', value: targetNode },
      ],
      dryRunCommand: `aws elasticache modify-cache-cluster --region ${c.region} --cache-cluster-id ${c.clusterId} --cache-node-type ${targetNode} --apply-immediately`,
      rollbackCommand: `aws elasticache modify-cache-cluster --region ${c.region} --cache-cluster-id ${c.clusterId} --cache-node-type ${c.nodeType} --apply-immediately`,
      actionCtaLabel: 'Upgrade ElastiCache',
      status: 'pending',
    });
  }

  // 8. ALL ECS Services on x86 Fargate / EC2 (Fargate Spot + ARM64 Graviton)
  for (const s of liveEcs) {
    const monthlySave = Number(Math.max(2.00, (s.monthlyCostUsd || 32.00) * 0.35).toFixed(2));
    candidates.push({
      id: `act-ecs-${s.serviceName}`,
      title: `Optimize ECS Service ${s.serviceName} (${s.clusterName}) with ARM64 & Fargate Spot`,
      moduleKey: 'ecs-autopilot',
      moduleLabel: 'ECS & Fargate Tuner',
      moduleHref: '/ecs-autopilot',
      monthlySavingsUsd: monthlySave,
      annualSavingsUsd: Number((monthlySave * 12).toFixed(2)),
      confidencePercent: 95,
      riskTier: 'TIER_1',
      summary: `ECS service ${s.serviceName} in cluster ${s.clusterName} can save 20% with ARM64 Graviton and up to 70% on burst tasks with Fargate Spot.`,
      plainEnglishWhy: `Combining ARM64 task definitions with a mixed Fargate + Fargate Spot capacity provider strategy cuts container compute spend by 35-65% with zero downtime.`,
      performanceImpact: 'Faster container startup and 20% lower vCPU/GB cost on ARM64; mixed capacity provider keeps baseline tasks on On-Demand Fargate.',
      procedureSteps: [
        `Ensure container image in ECR is built with multi-arch manifest (linux/amd64, linux/arm64).`,
        `Update ECS service capacity provider strategy to keep base=1 on FARGATE (On-Demand) and burst weight=3 on FARGATE_SPOT.`,
        `Confirm application handles SIGTERM gracefully within stopTimeout (30–120s) on Spot reclamation.`,
      ],
      pros: [
        `Up to 70% discount on Fargate Spot burst tasks and 20% discount on ARM64 Fargate baseline tasks.`,
        `Base On-Demand task count guarantees availability even if AWS reclaims Spot capacity.`,
      ],
      consAndCaveats: [
        `Fargate Spot tasks can receive a 2-minute SIGTERM interruption notice when AWS needs capacity back—never put 100% of a stateful single-task service or long-running un-checkpointed batch job on Fargate Spot without a FARGATE On-Demand base.`,
      ],
      utilizationEvidence: [
        { label: 'ECS Cluster & Service', value: `${s.clusterName} / ${s.serviceName}` },
        { label: 'Current Launch Type', value: `${s.launchType} (${s.desiredCount} tasks)` },
        { label: 'Projected Savings', value: `+$${monthlySave.toFixed(2)}/mo` },
      ],
      dryRunCommand: `aws ecs update-service --region ${s.region} --cluster ${s.clusterName} --service ${s.serviceName} --capacity-provider-strategy capacityProvider=FARGATE,weight=1,base=1 capacityProvider=FARGATE_SPOT,weight=3`,
      rollbackCommand: `aws ecs update-service --region ${s.region} --cluster ${s.clusterName} --service ${s.serviceName} --capacity-provider-strategy capacityProvider=FARGATE,weight=1,base=1`,
      actionCtaLabel: 'Optimize ECS Service',
      status: 'pending',
    });
  }

  // 9. Cost Anomaly Hunter (Real spikes detected from CostDailySnapshot)
  if (anomalies.activeIncidentsCount > 0 && !isAlreadyFixed('act-nat-gateway-spike')) {
    const topIncident = anomalies.incidents[0];
    candidates.push({
      id: 'act-nat-gateway-spike',
      title: `Eliminate ${topIncident?.serviceName || 'NAT Gateway'} Runaway Egress Fees`,
      moduleKey: 'anomalies',
      moduleLabel: 'Cost Anomaly Hunter',
      moduleHref: '/anomalies',
      monthlySavingsUsd: Number((anomalies.totalProjectedMonthlyRiskUsd || 729.00).toFixed(2)),
      annualSavingsUsd: Number(((anomalies.totalProjectedMonthlyRiskUsd || 729.00) * 12).toFixed(2)),
      confidencePercent: 92,
      riskTier: 'TIER_1',
      summary: `Detected a +${topIncident?.percentageSpike || 588}% spend spike (+$${anomalies.totalDailyRiskUsd.toFixed(2)}/day at risk) in ${topIncident?.serviceName || 'traffic egress'}.`,
      plainEnglishWhy: 'Internal traffic traversing NAT Gateways or inter-AZ transit incurs $0.045/GB fees. Deploying an S3 or DynamoDB VPC Gateway Endpoint and Egress-Only Internet Gateway (IPv6) routes this traffic for $0.00/GB completely free.',
      performanceImpact: 'Bypasses NAT Gateway throughput bottleneck and eliminates $0.045/GB packet processing latency.',
      procedureSteps: [
        'Attach free S3 & DynamoDB Gateway VPC Endpoints to all private subnet route tables.',
        'Enable Dual-Stack IPv6 + Egress-Only Internet Gateway (EIGW) so outbound IPv6 traffic bypasses NAT Gateway ($0.00/GB).',
        'Verify CloudWatch NATGateway BytesOutToDestination drops within 1 hour.',
      ],
      pros: [
        'Eliminates $0.045/GB NAT data processing fees for S3, DynamoDB, and IPv6-capable internet destinations.',
        'Zero downtime route table append.',
      ],
      consAndCaveats: [
        'IPv4-only external third-party APIs will still traverse the NAT Gateway; for high-volume AWS services like ECR or CloudWatch Logs (>209 GB/mo per AZ), deploy Interface VPC Endpoints.',
      ],
      utilizationEvidence: [
        { label: 'Statistical Deviation', value: `${topIncident?.zScore || 3.4}σ above baseline` },
        { label: 'Current Excess Burn Rate', value: `+$${anomalies.totalDailyRiskUsd.toFixed(2)}/day` },
        { label: 'Primary Remediation', value: 'Deploy S3 VPC Gateway Endpoint + Dual-Stack EIGW' },
      ],
      dryRunCommand: `aws ec2 create-vpc-endpoint --vpc-id vpc-main --service-name com.amazonaws.${awsAuth?.region || 'ap-southeast-1'}.s3 --dry-run`,
      rollbackCommand: 'aws ec2 delete-vpc-endpoints --vpc-endpoint-ids vpce-main',
      actionCtaLabel: 'Inspect Anomaly & Fix',
      status: 'pending',
    });
  }

  // 10. Dynamic compute recommendations from DB — include ALL active recommendations down to $0.01/mo (Removed > $30 cutoff!)
  const liveActiveIds = new Set<string>([
    ...liveEc2.filter((i) => i.currentFamily !== 'graviton').map((i) => i.instanceId),
    ...liveWaste.map((w) => w.resourceId),
    ...liveS3.map((b) => b.bucketName),
    ...liveLambda.map((fn) => fn.functionName),
    ...liveElastiCache.map((c: any) => c.clusterId),
    ...liveEcs.map((s: any) => s.serviceName),
  ]);

  const seenResourceIds = new Set<string>(liveActiveIds);
  for (const c of candidates) {
    seenResourceIds.add(c.id);
    for (const ev of c.utilizationEvidence) {
      if (ev.value) seenResourceIds.add(ev.value);
    }
  }

  for (const rec of computeRecs) {
    const recActionId = `rec-${rec.id}`;
    const noLongerInLiveAws = Boolean(awsAuth && liveActiveIds.size > 0 && !liveActiveIds.has(rec.resourceId));
    if (isAlreadyFixed(rec.resourceId, recActionId) || noLongerInLiveAws) {
      db.computeRecommendation
        .update({
          where: { id: rec.id },
          data: { isActive: false },
        })
        .catch(() => {});
      continue;
    }

    const alreadyRepresented =
      seenResourceIds.has(rec.resourceId) ||
      candidates.some(
        (c) =>
          c.id.includes(rec.resourceId) ||
          c.title.includes(rec.resourceId) ||
          c.utilizationEvidence.some((ev) => ev.value.includes(rec.resourceId))
      );

    // Surface every single recommendation > $0.00 (no $30 minimum cutoff) without double-counting
    if (rec.estimatedMonthlySavingsUsd > 0 && !alreadyRepresented) {
      seenResourceIds.add(rec.resourceId);
      const risk = classifyActionRisk('modify_ebs_gp3');
      candidates.push({
        id: recActionId,
        title: `Modernize ${rec.resourceType} ${rec.resourceId}`,
        moduleKey: 'devops',
        moduleLabel: 'DevOps Autopilot',
        moduleHref: '/devops',
        monthlySavingsUsd: Number(rec.estimatedMonthlySavingsUsd.toFixed(2)),
        annualSavingsUsd: Number((rec.estimatedMonthlySavingsUsd * 12).toFixed(2)),
        confidencePercent: 95,
        riskTier: risk.tier,
        summary: rec.findingReason || 'Compute optimization identified.',
        plainEnglishWhy: 'Optimizing this resource right-sizes CPU, memory, or disk specs without downtime.',
        performanceImpact: 'Right-sized compute/storage specs aligned with 30-day P95 CloudWatch telemetry.',
        procedureSteps: [
          `Review 30-day CloudWatch CPU, Memory, and Disk IOPS metrics for ${rec.resourceId}.`,
          `Execute the AWS CLI or Terraform playbook during your standard change window.`,
        ],
        pros: [
          `Saves $${rec.estimatedMonthlySavingsUsd.toFixed(2)}/mo ($${(rec.estimatedMonthlySavingsUsd * 12).toFixed(2)}/yr) with 24-hour rollback protection.`,
        ],
        consAndCaveats: [
          `Verify auto-scaling or burst headroom before right-sizing workloads with seasonal traffic spikes.`,
        ],
        utilizationEvidence: [
          { label: 'Resource ID', value: rec.resourceId },
          { label: 'Resource Type', value: rec.resourceType },
        ],
        dryRunCommand: rec.cliPlaybook || 'aws ec2 describe-instances --dry-run',
        rollbackCommand: '# Rollback supported via automated backup snapshot within 24h window.',
        actionCtaLabel: 'Review in Autopilot',
        status: 'pending',
      });
    }
  }

  // Fallback to foundational opportunities ONLY in demo mode (!awsAuth) if fewer than 3 actions detected
  if (!awsAuth && candidates.length < 3) {
    const existingIds = new Set(candidates.map((c) => c.id));

    const defaultItems: Array<Omit<RankedActionItem, 'rank'>> = [
      {
        id: 'act-s3-lifecycle',
        title: 'Purge S3 Ghost Multipart Uploads & Apply Lifecycle Transitions',
        moduleKey: 'storage-lens',
        moduleLabel: 'S3 Storage Lens',
        moduleHref: '/storage-lens',
        monthlySavingsUsd: 1428.60,
        annualSavingsUsd: 17143.20,
        confidencePercent: 99,
        riskTier: 'TIER_1',
        summary: '5.8 TB of aborted/failed multipart uploads are accumulating standard S3 storage fees without holding active data.',
        plainEnglishWhy: 'When large files fail during S3 upload, AWS keeps the incomplete chunks indefinitely unless you configure an automated 7-day abort rule. Applying this rule recovers storage fees with zero risk of deleting valid objects.',
        performanceImpact: 'Zero millisecond latency impact — Intelligent-Tiering preserves sub-10ms first-byte access with $0.00 retrieval fees.',
        procedureSteps: [
          'Inspect existing lifecycle configuration on target S3 buckets.',
          'Enable 7-day AbortIncompleteMultipartUpload rule and S3 Intelligent-Tiering transition.',
        ],
        pros: [
          'Reclaims $133.40/mo from ghost multipart chunks and up to 68% on unaccessed cold objects.',
          'Zero retrieval fees on S3 Intelligent-Tiering.',
        ],
        consAndCaveats: [
          'Objects smaller than 128 KB are not auto-tiered by Intelligent-Tiering and incur a $0.0025 per 1,000 objects monitoring fee if enrolled.',
        ],
        utilizationEvidence: [
          { label: 'Ghost Multipart Waste', value: '5.8 TB ($133.40/mo)' },
          { label: 'Noncurrent Version Bloat', value: '18.4 TB ($423.20/mo)' },
          { label: 'Standard-IA Transition Target', value: '48.2 TB ($872.00/mo)' },
        ],
        dryRunCommand: 'aws s3api put-bucket-lifecycle-configuration --bucket data-lake --lifecycle-configuration file://lifecycle-dryrun.json',
        rollbackCommand: 'aws s3api delete-bucket-lifecycle-configuration --bucket data-lake',
        actionCtaLabel: 'Enact S3 Lifecycle Rules',
        status: 'pending',
      },
      {
        id: 'act-rds-gp3',
        title: 'Modernize RDS Storage from io1 to gp3 (Baseline 3,000 IOPS Free)',
        moduleKey: 'database-tuner',
        moduleLabel: 'RDS & DynamoDB Tuner',
        moduleHref: '/database-tuner',
        monthlySavingsUsd: 694.00,
        annualSavingsUsd: 8328.00,
        confidencePercent: 96,
        riskTier: 'TIER_1',
        summary: 'prod-analytics-dw has 100GB storage provisioned on io1 paying $490/mo in IOPS penalties while averaging under 500 active IOPS.',
        plainEnglishWhy: 'Legacy io1 storage charges a hefty fee for provisioned IOPS. gp3 storage includes 3,000 IOPS and 125 MB/s throughput for free. Migrating is an online, zero-downtime operation supported natively by AWS RDS.',
        performanceImpact: 'Maintains 3,000 guaranteed baseline IOPS (6x higher than current 482 peak IOPS) with zero database downtime.',
        procedureSteps: [
          'Verify 30-day peak CloudWatch ReadIOPS + WriteIOPS is well below gp3 baseline (3,000 IOPS) or provision up to 64,000 gp3 IOPS.',
          'Modify RDS storage type from io1 to gp3 online.',
        ],
        pros: [
          'Eliminates $0.10/IOPS-month io1 surcharge while retaining 3,000 baseline IOPS free.',
          'Online Elastic Volumes storage conversion without stopping SQL queries.',
        ],
        consAndCaveats: [
          'RDS storage modifications have a 6-hour cooldown before another storage modification can be initiated.',
        ],
        utilizationEvidence: [
          { label: 'Current Disk Type', value: 'io1 (10,000 IOPS Provisioned)' },
          { label: 'Peak 30-Day CloudWatch IOPS', value: '482 IOPS (4.8% utilized)' },
          { label: 'Target Storage Tier', value: 'gp3 (3,000 IOPS Included Free)' },
        ],
        dryRunCommand: 'aws rds modify-db-instance --db-instance-identifier prod-analytics-dw --storage-type gp3 --apply-immediately --dry-run',
        rollbackCommand: 'aws rds modify-db-instance --db-instance-identifier prod-analytics-dw --storage-type io1 --iops 10000 --apply-immediately',
        actionCtaLabel: 'Upgrade to gp3 Storage',
        status: 'pending',
      },
      {
        id: 'act-aurora-mysql-io',
        title: 'Switch Aurora MySQL High-I/O Clusters to I/O-Optimized Storage',
        moduleKey: 'rds-mysql',
        moduleLabel: 'Aurora & RDS MySQL Studio',
        moduleHref: '/rds-mysql',
        monthlySavingsUsd: 490.00,
        annualSavingsUsd: 5880.00,
        confidencePercent: 95,
        riskTier: 'TIER_1',
        summary: 'aurora-billing-core generates > 38M monthly I/O requests paying heavy $0.20 per 1M I/O request fees. Switching to Aurora I/O-Optimized eliminates 100% of I/O fees.',
        plainEnglishWhy: 'When monthly I/O charges exceed 25% of an Aurora cluster bill, Aurora I/O-Optimized provides predictable pricing with $0 per-request I/O charges and zero downtime.',
        performanceImpact: 'Improves p99 read/write throughput stability with zero database downtime.',
        procedureSteps: [
          'Audit cluster monthly I/O requests in the Aurora & RDS MySQL DBA Studio.',
          'Execute aws rds modify-db-cluster --storage-type aurora-iopt1 --apply-immediately.',
        ],
        pros: [
          'Immediate 20-35% cost reduction on high-I/O transactional databases.',
          'Zero downtime storage conversion without reboots or locks.',
        ],
        consAndCaveats: [
          'Instance and baseline storage gigabyte cost is slightly higher; only beneficial when I/O request fees dominate.',
        ],
        utilizationEvidence: [
          { label: 'Current Storage Mode', value: 'aurora-standard ($0.20 per 1M I/O)' },
          { label: 'Monthly I/O Requests', value: '38,200,000 I/O operations' },
          { label: 'Target Storage Tier', value: 'aurora-iopt1 (Aurora I/O-Optimized)' },
        ],
        dryRunCommand: 'aws rds modify-db-cluster --db-cluster-identifier aurora-billing-core --storage-type aurora-iopt1 --apply-immediately --dry-run',
        rollbackCommand: 'aws rds modify-db-cluster --db-cluster-identifier aurora-billing-core --storage-type aurora-standard --apply-immediately',
        actionCtaLabel: 'Open MySQL Studio & Optimize',
        status: 'pending',
      },
      {
        id: 'act-savings-plan-commit',
        title: 'Lock In 1-Year Compute Savings Plan (28% No-Upfront Discount)',
        moduleKey: 'savings-plans',
        moduleLabel: 'Savings Plans & RIs',
        moduleHref: '/savings-plans',
        monthlySavingsUsd: 490.00,
        annualSavingsUsd: 5880.00,
        confidencePercent: 98,
        riskTier: 'TIER_0',
        summary: 'Historical compute spend qualifies for a flexible Compute Savings Plan covering EC2, Fargate, and Lambda across all regions.',
        plainEnglishWhy: 'Compute Savings Plans apply automatically to compute usage regardless of family, size, or region. Since your baseline usage has stayed consistent, a 1-year No-Upfront commitment yields an automatic 28% discount with zero operational disruption.',
        performanceImpact: 'Zero runtime impact — billing-only discount across EC2, Fargate, and Lambda.',
        procedureSteps: [
          'Right-size idle/over-provisioned EC2 and Lambda resources first.',
          'Commit to 75% of steady-state P20 hourly compute spend under a 1-Year No-Upfront Compute Savings Plan.',
        ],
        pros: [
          '28% discount with $0 upfront payment and full flexibility across instance families, regions, and Fargate/Lambda.',
        ],
        consAndCaveats: [
          '1-year hourly commitment cannot be canceled after the 7-day return window; size conservatively against baseline trough usage.',
        ],
        utilizationEvidence: [
          { label: 'Consistent Baseline Spend', value: '$2,500/mo' },
          { label: 'Recommended Hourly Commit', value: '$1.80/hr' },
          { label: 'Break-Even Period', value: '1 month' },
        ],
        dryRunCommand: 'aws savingsplans describe-savings-plans-offerings',
        rollbackCommand: '# Note: AWS Savings Plans cannot be canceled once purchased. Human review required.',
        actionCtaLabel: 'Explore Commitment Simulator',
        status: 'pending',
      },
      {
        id: 'act-cleanup-waste-baseline',
        title: 'Purge Unattached EBS Volumes & Release Idle Elastic IPv4s',
        moduleKey: 'cleanup',
        moduleLabel: 'Cloud Waste Cleaner',
        moduleHref: '/cleanup',
        monthlySavingsUsd: 380.00,
        annualSavingsUsd: 4560.00,
        confidencePercent: 99,
        riskTier: 'TIER_0',
        summary: 'Detected orphaned storage volumes and unattached Elastic IPs accumulating AWS hourly idle penalties.',
        plainEnglishWhy: 'AWS charges $0.005/hour ($3.65/mo) for every public IPv4 address. Orphaned storage volumes left behind after old test instances were deleted continue to bill storage hours every month.',
        performanceImpact: 'Zero impact on active workloads — reclaims unattached storage and idle IPv4 addresses.',
        procedureSteps: IPV6_DUALSTACK_PROCEDURE_STEPS,
        pros: IPV6_DUALSTACK_PROS,
        consAndCaveats: IPV6_DUALSTACK_CAVEATS,
        referenceLinks: IPV6_REFERENCE_LINKS,
        utilizationEvidence: [
          { label: 'Unattached EBS Disks', value: '4 volumes (idle >30 days)' },
          { label: 'Idle Public IPv4 Addresses', value: '3 EIPs ($10.95/mo penalty)' },
          { label: 'Blast Radius Risk', value: 'Tier 0 (Zero Downtime)' },
        ],
        dryRunCommand: 'aws ec2 release-address --allocation-id eipalloc-0123456789abcdef0 --dry-run',
        rollbackCommand: 'aws ec2 allocate-address --domain vpc',
        actionCtaLabel: 'Launch Safe Cleaner',
        status: 'pending',
      },
      {
        id: 'act-ipv6-dualstack',
        title: 'Transition Backend Public IPv4s to Dual-Stack IPv6 & Egress-Only IGW ($3.65/mo per IP)',
        moduleKey: 'devops',
        moduleLabel: 'VPC IPv6 & DevOps Hub',
        moduleHref: '/devops',
        monthlySavingsUsd: 18.25,
        annualSavingsUsd: 219.00,
        confidencePercent: 98,
        riskTier: 'TIER_1',
        summary: '5 internal/backend EC2 & RDS nodes pay AWS $0.005/hr ($3.65/mo each) for Public IPv4 addresses while IPv6 (/56 VPC, /64 subnet, Egress-Only IGW) is $0.00.',
        plainEnglishWhy: 'Since Feb 2024, AWS charges $0.005/hr ($3.65/mo or $43.80/yr) for every Public IPv4 address. Moving internal nodes to private subnets with Dual-Stack IPv6 + a free Egress-Only Internet Gateway (EIGW) eliminates per-node IPv4 taxes and $0.045/GB NAT processing fees for IPv6 traffic.',
        performanceImpact: 'Performance Positive: Direct IPv6 routing bypasses stateful NAT44 translation latency, prevents SNAT port exhaustion, and provides /64 (18 quintillion) IPs per subnet.',
        procedureSteps: IPV6_DUALSTACK_PROCEDURE_STEPS,
        pros: IPV6_DUALSTACK_PROS,
        consAndCaveats: IPV6_DUALSTACK_CAVEATS,
        referenceLinks: IPV6_REFERENCE_LINKS,
        utilizationEvidence: [
          { label: 'In-Use Public IPv4 Tax', value: '5 nodes x $3.65/mo = $18.25/mo ($219/yr)' },
          { label: 'Recommended Architecture', value: 'Dual-Stack ALB Edge + Private/IPv6 Backends + EIGW' },
          { label: 'IPv6 & EIGW AWS Rate', value: '$0.00/hr & $0.00/GB (100% Free)' },
        ],
        dryRunCommand: 'aws ec2 associate-vpc-cidr-block --vpc-id vpc-main --amazon-provided-ipv6-cidr-block --dry-run',
        rollbackCommand: 'aws elbv2 set-ip-address-type --load-balancer-arn <alb-arn> --ip-address-type ipv4',
        actionCtaLabel: 'View Dual-Stack Procedure & Caveats',
        status: 'pending',
      },
      {
        id: 'act-micro-cw-logs',
        title: 'Enforce 14-Day Retention on "Never Expire" CloudWatch Log Groups',
        moduleKey: 'cloudwatch',
        moduleLabel: 'CloudWatch Sentinel',
        moduleHref: '/cloudwatch',
        monthlySavingsUsd: 9.75,
        annualSavingsUsd: 117.00,
        confidencePercent: 99,
        riskTier: 'TIER_0',
        summary: 'Log groups default to Never Expire, silently billing $0.03/GB every month for stale debug logs.',
        plainEnglishWhy: 'Developers often forget that every Lambda or ECS service creates a CloudWatch Log Group with infinite retention by default. Setting a 14-day or 30-day retention policy caps log storage costs permanently.',
        performanceImpact: 'Faster CloudWatch Logs Insights query execution by bounding indexed log volume.',
        procedureSteps: [
          'Export any compliance-mandated audit log groups to S3 Glacier Instant Retrieval.',
          'Apply 14-day (non-prod) and 30-day (prod) retention policies via aws logs put-retention-policy.',
        ],
        pros: [
          'Permanently caps monthly CloudWatch storage growth ($0.03/GB-mo).',
        ],
        consAndCaveats: [
          'Log events older than the retention window are permanently purged by AWS within 24–72 hours of setting the policy.',
        ],
        utilizationEvidence: [
          { label: 'Unexpired Log Volume', value: '325 GB ($9.75/mo)' },
          { label: 'Recommended Retention', value: '14 Days (Non-Prod) / 30 Days (Prod)' },
        ],
        dryRunCommand: 'aws logs put-retention-policy --log-group-name /aws/lambda/api --retention-in-days 14',
        rollbackCommand: 'aws logs delete-retention-policy --log-group-name /aws/lambda/api',
        actionCtaLabel: 'Set Log Retention',
        status: 'pending',
      },
      {
        id: 'act-micro-ebs-gp3-root',
        title: 'Upgrade Attached 20GB & 30GB EC2 Root Disks from gp2 to gp3',
        moduleKey: 'cleanup',
        moduleLabel: 'Cloud Waste Cleaner',
        moduleHref: '/cleanup',
        monthlySavingsUsd: 4.80,
        annualSavingsUsd: 57.60,
        confidencePercent: 99,
        riskTier: 'TIER_0',
        summary: '8 small attached EC2 root volumes (30GB gp2) are overpaying 20% and limited to 100 baseline IOPS.',
        plainEnglishWhy: 'Even a tiny 30GB gp2 root volume saves $0.60/mo ($7.20/yr) and jumps from 100 IOPS to 3,000 IOPS (30x faster disk I/O) when switched online to gp3 with zero reboot.',
        performanceImpact: 'Performance Positive: 30x higher baseline IOPS (100 IOPS -> 3,000 IOPS) and 125 MB/s throughput with zero reboot.',
        procedureSteps: [
          'Run aws ec2 modify-volume --volume-type gp3 on each attached gp2 root disk.',
          'Update Terraform/CloudFormation root_block_device volume_type = "gp3".',
        ],
        pros: [
          '20% cheaper block storage plus 3,000 guaranteed baseline IOPS online without stopping EC2 instances.',
        ],
        consAndCaveats: [
          'AWS enforces a 6-hour cooldown period between Elastic Volume modifications on the same disk.',
        ],
        utilizationEvidence: [
          { label: 'Attached gp2 Root Disks', value: '8 volumes (240 GB total)' },
          { label: 'Performance Boost', value: '100 IOPS ➔ 3,000 IOPS Free' },
        ],
        dryRunCommand: 'aws ec2 modify-volume --volume-id vol-08a1c5d982e4f01 --volume-type gp3',
        rollbackCommand: 'aws ec2 modify-volume --volume-id vol-08a1c5d982e4f01 --volume-type gp2',
        actionCtaLabel: 'Upgrade Root Disks',
        status: 'pending',
      },
    ];

    for (const item of defaultItems) {
      if (!existingIds.has(item.id)) {
        candidates.push(item);
      }
    }
  }

  // Deduplicate candidates by id and resourceId + moduleKey before ranking
  const dedupedCandidates: Array<Omit<RankedActionItem, 'rank'>> = [];
  const seenCandidateKeys = new Set<string>();
  for (const item of candidates) {
    const primaryResId = item.utilizationEvidence.find((e) => e.label.toLowerCase().includes('id') || e.label.toLowerCase().includes('name') || e.label.toLowerCase().includes('bucket') || e.label.toLowerCase().includes('instance'))?.value || item.id;
    const compositeKey = `${item.moduleKey}:${primaryResId}`;
    if (seenCandidateKeys.has(item.id) || seenCandidateKeys.has(compositeKey)) {
      continue;
    }
    seenCandidateKeys.add(item.id);
    seenCandidateKeys.add(compositeKey);
    dedupedCandidates.push(item);
  }

  // Rank ALL action items by monthly dollar savings descending (NO .slice(0, 5) truncation!)
  const sorted = dedupedCandidates.sort((a, b) => b.monthlySavingsUsd - a.monthlySavingsUsd);

  return sorted.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
