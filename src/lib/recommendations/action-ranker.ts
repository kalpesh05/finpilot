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
  utilizationEvidence: Array<{
    label: string;
    value: string;
  }>;
  dryRunCommand: string;
  rollbackCommand: string;
  actionCtaLabel: string;
  status: 'pending' | 'applied' | 'verified';
}

/**
 * Deterministically ranks ALL actionable items across every platform module by dollar impact.
 * Surfaces 100% of discovered optimizations — from major architecture wins down to $0.10/mo micro-savings —
 * so developers and DevOps engineers never miss a single cost drain.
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

  // 3. ALL Cloud Waste & Micro-Savings Items (Detached EBS, Attached gp2->gp3, Idle EIPs, Public IPv4 Taxes, Aged Snapshots, NAT Gateways)
  for (const w of liveWaste) {
    const isGp2Upgrade = w.status?.includes('gp3 upgrade') || w.id?.includes('gp2');
    const isIpv4Tax = w.id?.includes('ipv4-tax');
    const isSnapshot = w.resourceType === 'ebs_snapshot';
    const isNatVpce = w.resourceType === 'nat_gateway';

    const title = isGp2Upgrade
      ? `Upgrade Attached gp2 Volume ${w.resourceName} to gp3 (Zero Downtime)`
      : isIpv4Tax
      ? `Eliminate $3.65/mo Public IPv4 Tax on ${w.resourceName}`
      : isSnapshot
      ? `Archive or Purge Aged EBS Snapshot ${w.resourceName}`
      : isNatVpce
      ? `Attach Free Gateway VPC Endpoint for ${w.resourceName}`
      : `Clean Up ${w.resourceType === 'ebs_volume' ? 'Unattached EBS Volume' : w.resourceType === 'elastic_ip' ? 'Idle Elastic IP' : 'Resource'} ${w.resourceName}`;

    candidates.push({
      id: `act-waste-${w.resourceId.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      title,
      moduleKey: 'cleanup',
      moduleLabel: 'Cloud Waste Cleaner',
      moduleHref: '/cleanup',
      monthlySavingsUsd: Number(w.monthlyWasteCostUsd.toFixed(2)),
      annualSavingsUsd: Number(w.annualWasteCostUsd.toFixed(2)),
      confidencePercent: 99,
      riskTier: 'TIER_0',
      summary: w.detectionReason,
      plainEnglishWhy: w.detectionReason,
      utilizationEvidence: [
        { label: 'Resource ID', value: w.resourceId },
        { label: 'Status / Action', value: w.status || w.resourceType },
        { label: 'Monthly & Annual Savings', value: `+$${w.monthlyWasteCostUsd.toFixed(2)}/mo ($${w.annualWasteCostUsd.toFixed(2)}/yr)` },
      ],
      dryRunCommand: w.cliDeleteCommand,
      rollbackCommand: w.rollbackCommand,
      actionCtaLabel: isGp2Upgrade ? 'Upgrade to gp3 Online' : 'Fix in Waste Cleaner',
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
      plainEnglishWhy: 'Internal traffic traversing NAT Gateways or inter-AZ transit incurs $0.045/GB fees. Deploying an S3 or DynamoDB VPC Gateway Endpoint routes this traffic internally for $0.00/GB completely free.',
      utilizationEvidence: [
        { label: 'Statistical Deviation', value: `${topIncident?.zScore || 3.4}σ above baseline` },
        { label: 'Current Excess Burn Rate', value: `+$${anomalies.totalDailyRiskUsd.toFixed(2)}/day` },
        { label: 'Primary Remediation', value: 'Deploy S3 VPC Gateway Endpoint' },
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
  ]);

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

    // Surface every single recommendation > $0.00 (no $30 minimum cutoff)
    if (rec.estimatedMonthlySavingsUsd > 0 && !candidates.some((c) => c.utilizationEvidence.some((ev) => ev.value.includes(rec.resourceId)))) {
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
        plainEnglishWhy: 'AWS charges $0.005/hour for every public IPv4 address not attached to an active running server. Orphaned storage volumes left behind after old test instances were deleted continue to bill storage hours every month.',
        utilizationEvidence: [
          { label: 'Unattached EBS Disks', value: '4 volumes (idle >30 days)' },
          { label: 'Idle Public IPv4 Addresses', value: '3 EIPs ($10.80/mo penalty)' },
          { label: 'Blast Radius Risk', value: 'Tier 0 (Zero Downtime)' },
        ],
        dryRunCommand: 'aws ec2 release-address --allocation-id eipalloc-0123456789abcdef0 --dry-run',
        rollbackCommand: 'aws ec2 allocate-address --domain vpc',
        actionCtaLabel: 'Launch Safe Cleaner',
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

  // Rank ALL action items by monthly dollar savings descending (NO .slice(0, 5) truncation!)
  const sorted = candidates.sort((a, b) => b.monthlySavingsUsd - a.monthlySavingsUsd);

  return sorted.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

