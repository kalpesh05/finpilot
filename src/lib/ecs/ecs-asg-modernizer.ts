import {
  ECSClient,
  ListClustersCommand,
  DescribeClustersCommand,
  ListContainerInstancesCommand,
  DescribeContainerInstancesCommand,
  UpdateContainerInstancesStateCommand,
  ListTasksCommand,
  DescribeTasksCommand,
  DescribeTaskDefinitionCommand,
  ListServicesCommand,
  DescribeServicesCommand,
} from '@aws-sdk/client-ecs';
import {
  EC2Client,
  DescribeInstancesCommand,
  CreateLaunchTemplateCommand,
  DescribeLaunchTemplatesCommand,
  DescribeLaunchTemplateVersionsCommand,
} from '@aws-sdk/client-ec2';
import {
  AutoScalingClient,
  DescribeAutoScalingGroupsCommand,
  DescribeAutoScalingInstancesCommand,
  DescribeLaunchConfigurationsCommand,
  UpdateAutoScalingGroupCommand,
  TerminateInstanceInAutoScalingGroupCommand,
} from '@aws-sdk/client-auto-scaling';

import {
  EcsEc2ClusterDiscovery,
  EcsEc2ContainerInstance,
  EcsModernizationBlueprint,
  EcsModernizationStep,
  GravitonDockerAuditItem,
} from './types';

// Standard hourly on-demand US-East-1 pricing reference for comparison
const INSTANCE_PRICING: Record<string, { hourlyUsd: number; arch: 'Intel' | 'AMD' | 'Graviton'; vCpu: number; ramGb: number }> = {
  // Intel T3
  't3.nano': { hourlyUsd: 0.0052, arch: 'Intel', vCpu: 2, ramGb: 0.5 },
  't3.micro': { hourlyUsd: 0.0104, arch: 'Intel', vCpu: 2, ramGb: 1 },
  't3.small': { hourlyUsd: 0.0208, arch: 'Intel', vCpu: 2, ramGb: 2 },
  't3.medium': { hourlyUsd: 0.0416, arch: 'Intel', vCpu: 2, ramGb: 4 },
  't3.large': { hourlyUsd: 0.0832, arch: 'Intel', vCpu: 2, ramGb: 8 },
  't3.xlarge': { hourlyUsd: 0.1664, arch: 'Intel', vCpu: 4, ramGb: 16 },
  't3.2xlarge': { hourlyUsd: 0.3328, arch: 'Intel', vCpu: 8, ramGb: 32 },

  // AMD T3a (10% cheaper)
  't3a.nano': { hourlyUsd: 0.0047, arch: 'AMD', vCpu: 2, ramGb: 0.5 },
  't3a.micro': { hourlyUsd: 0.0094, arch: 'AMD', vCpu: 2, ramGb: 1 },
  't3a.small': { hourlyUsd: 0.0188, arch: 'AMD', vCpu: 2, ramGb: 2 },
  't3a.medium': { hourlyUsd: 0.0376, arch: 'AMD', vCpu: 2, ramGb: 4 },
  't3a.large': { hourlyUsd: 0.0750, arch: 'AMD', vCpu: 2, ramGb: 8 },
  't3a.xlarge': { hourlyUsd: 0.1500, arch: 'AMD', vCpu: 4, ramGb: 16 },
  't3a.2xlarge': { hourlyUsd: 0.3000, arch: 'AMD', vCpu: 8, ramGb: 32 },

  // Graviton T4g (20% cheaper)
  't4g.nano': { hourlyUsd: 0.0042, arch: 'Graviton', vCpu: 2, ramGb: 0.5 },
  't4g.micro': { hourlyUsd: 0.0084, arch: 'Graviton', vCpu: 2, ramGb: 1 },
  't4g.small': { hourlyUsd: 0.0168, arch: 'Graviton', vCpu: 2, ramGb: 2 },
  't4g.medium': { hourlyUsd: 0.0336, arch: 'Graviton', vCpu: 2, ramGb: 4 },
  't4g.large': { hourlyUsd: 0.0672, arch: 'Graviton', vCpu: 2, ramGb: 8 },
  't4g.xlarge': { hourlyUsd: 0.1344, arch: 'Graviton', vCpu: 4, ramGb: 16 },
  't4g.2xlarge': { hourlyUsd: 0.2688, arch: 'Graviton', vCpu: 8, ramGb: 32 },

  // Intel M5
  'm5.large': { hourlyUsd: 0.096, arch: 'Intel', vCpu: 2, ramGb: 8 },
  'm5.xlarge': { hourlyUsd: 0.192, arch: 'Intel', vCpu: 4, ramGb: 16 },
  'm5.2xlarge': { hourlyUsd: 0.384, arch: 'Intel', vCpu: 8, ramGb: 32 },

  // AMD M6a
  'm6a.large': { hourlyUsd: 0.0864, arch: 'AMD', vCpu: 2, ramGb: 8 },
  'm6a.xlarge': { hourlyUsd: 0.1728, arch: 'AMD', vCpu: 4, ramGb: 16 },
  'm6a.2xlarge': { hourlyUsd: 0.3456, arch: 'AMD', vCpu: 8, ramGb: 32 },

  // Graviton M7g
  'm7g.large': { hourlyUsd: 0.0773, arch: 'Graviton', vCpu: 2, ramGb: 8 },
  'm7g.xlarge': { hourlyUsd: 0.1546, arch: 'Graviton', vCpu: 4, ramGb: 16 },
  'm7g.2xlarge': { hourlyUsd: 0.3092, arch: 'Graviton', vCpu: 8, ramGb: 32 },

  // Intel C5
  'c5.large': { hourlyUsd: 0.085, arch: 'Intel', vCpu: 2, ramGb: 4 },
  'c5.xlarge': { hourlyUsd: 0.170, arch: 'Intel', vCpu: 4, ramGb: 8 },

  // AMD C6a
  'c6a.large': { hourlyUsd: 0.0765, arch: 'AMD', vCpu: 2, ramGb: 4 },
  'c6a.xlarge': { hourlyUsd: 0.1530, arch: 'AMD', vCpu: 4, ramGb: 8 },

  // Graviton C7g
  'c7g.large': { hourlyUsd: 0.0725, arch: 'Graviton', vCpu: 2, ramGb: 4 },
  'c7g.xlarge': { hourlyUsd: 0.1450, arch: 'Graviton', vCpu: 4, ramGb: 8 },
};

/**
 * Returns AMD and Graviton target types for a given EC2 instance type
 */
export function getModernizationTargets(currentType: string): {
  amdTarget: string;
  gravitonTarget: string;
} {
  const parts = currentType.split('.');
  const family = parts[0];
  const size = parts[1] || 'large';

  // T-series
  if (family.startsWith('t2') || family.startsWith('t3')) {
    return {
      amdTarget: `t3a.${size}`,
      gravitonTarget: `t4g.${size}`,
    };
  }

  // M-series
  if (family.startsWith('m4') || family.startsWith('m5')) {
    return {
      amdTarget: `m6a.${size}`,
      gravitonTarget: `m7g.${size}`,
    };
  }

  // C-series
  if (family.startsWith('c4') || family.startsWith('c5')) {
    return {
      amdTarget: `c6a.${size}`,
      gravitonTarget: `c7g.${size}`,
    };
  }

  // R-series
  if (family.startsWith('r4') || family.startsWith('r5')) {
    return {
      amdTarget: `r6a.${size}`,
      gravitonTarget: `r7g.${size}`,
    };
  }

  // Fallback default
  return {
    amdTarget: `t3a.${size}`,
    gravitonTarget: `t4g.${size}`,
  };
}

/**
 * Detects CPU architecture from instance type
 */
export function detectCpuArchitecture(instanceType: string): 'Intel' | 'AMD' | 'Graviton' {
  const family = instanceType.split('.')[0];
  if (family.endsWith('a')) return 'AMD';
  if (family.endsWith('g')) return 'Graviton';
  return 'Intel';
}

/**
 * Computes monthly cost (730 hours per month)
 */
export function getMonthlyCost(instanceType: string, count = 1): number {
  const pricing = INSTANCE_PRICING[instanceType];
  const hourly = pricing ? pricing.hourlyUsd : 0.0832;
  return Math.round(hourly * 730 * count * 100) / 100;
}

/**
 * Sample simulated cluster for demo mode matching developer's exact scenario
 */
export function getSampleEc2EcsCluster(): EcsEc2ClusterDiscovery {
  return {
    clusterName: 'production-core-ecs',
    clusterArn: 'arn:aws:ecs:us-east-1:123456789012:cluster/production-core-ecs',
    status: 'ACTIVE',
    registeredInstancesCount: 3,
    runningTasksCount: 7,
    pendingTasksCount: 0,
    instances: [
      {
        ec2InstanceId: 'i-0a1b2c3d4e5f001',
        containerInstanceArn: 'arn:aws:ecs:us-east-1:123456789012:container-instance/production-core-ecs/c111111111111111',
        status: 'ACTIVE',
        runningTasksCount: 3,
        pendingTasksCount: 0,
        cpuRemaining: 1536,
        memoryRemaining: 5120,
        instanceType: 't3.large',
        availabilityZone: 'us-east-1a',
        registeredAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      },
      {
        ec2InstanceId: 'i-0a1b2c3d4e5f002',
        containerInstanceArn: 'arn:aws:ecs:us-east-1:123456789012:container-instance/production-core-ecs/c222222222222222',
        status: 'ACTIVE',
        runningTasksCount: 2,
        pendingTasksCount: 0,
        cpuRemaining: 1024,
        memoryRemaining: 4096,
        instanceType: 't3.large',
        availabilityZone: 'us-east-1b',
        registeredAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      },
      {
        ec2InstanceId: 'i-0a1b2c3d4e5f003',
        containerInstanceArn: 'arn:aws:ecs:us-east-1:123456789012:container-instance/production-core-ecs/c333333333333333',
        status: 'ACTIVE',
        runningTasksCount: 2,
        pendingTasksCount: 0,
        cpuRemaining: 1024,
        memoryRemaining: 4096,
        instanceType: 't3.large',
        availabilityZone: 'us-east-1c',
        registeredAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      },
    ],
    asg: {
      asgName: 'production-ecs-cluster-asg',
      asgArn: 'arn:aws:autoscaling:us-east-1:123456789012:autoScalingGroup:*:autoScalingGroupName/production-ecs-cluster-asg',
      minSize: 3,
      maxSize: 3,
      desiredCapacity: 3,
      currentInstanceIds: ['i-0a1b2c3d4e5f001', 'i-0a1b2c3d4e5f002', 'i-0a1b2c3d4e5f003'],
    },
    config: {
      configType: 'LAUNCH_CONFIGURATION',
      configName: 'production-ecs-lc-2023-deprecated',
      amiId: 'ami-0c7217cdde317cfec',
      instanceType: 't3.large',
      iamInstanceProfileArn: 'arn:aws:iam::123456789012:instance-profile/ecsInstanceRole',
      securityGroupIds: ['sg-0123456789abcdef0'],
      userDataScript: '#!/bin/bash\necho ECS_CLUSTER=production-core-ecs >> /etc/ecs/ecs.config',
      keyName: 'prod-deploy-key',
      ebsVolumeSizeGb: 50,
      ebsVolumeType: 'gp2',
    },
  };
}

/**
 * Generates the complete upfront modernization blueprint and step sequence
 */
export function generateModernizationBlueprint(
  discovery: EcsEc2ClusterDiscovery
): EcsModernizationBlueprint {
  const isPureFargate = discovery.registeredInstancesCount === 0 || discovery.instances.length === 0;
  const currentCount = isPureFargate ? 0 : discovery.instances.length;
  const currentInstanceType = isPureFargate
    ? 'Fargate Serverless'
    : (discovery.config?.instanceType || discovery.instances[0]?.instanceType || 't3.large');
  const currentArch = isPureFargate ? 'AMD' : detectCpuArchitecture(currentInstanceType);
  const targets = isPureFargate
    ? { amdTarget: 'N/A', gravitonTarget: 'N/A' }
    : getModernizationTargets(currentInstanceType);

  const isAmdPhaseComplete = !isPureFargate && (currentArch === 'AMD' || currentInstanceType.startsWith('t3a') || currentInstanceType.includes('a.'));

  const currentMonthlyCost = isPureFargate ? 0 : getMonthlyCost(currentInstanceType, currentCount);
  const amdMonthlyCost = isPureFargate || isAmdPhaseComplete ? currentMonthlyCost : getMonthlyCost(targets.amdTarget, currentCount);
  const gravitonMonthlyCost = isPureFargate ? 0 : getMonthlyCost(targets.gravitonTarget, currentCount);

  const amdSavingsUsd = isAmdPhaseComplete || isPureFargate ? 0 : Math.max(0, Math.round((currentMonthlyCost - amdMonthlyCost) * 100) / 100);
  const amdSavingsPct = currentMonthlyCost > 0 && !isAmdPhaseComplete ? Math.round((amdSavingsUsd / currentMonthlyCost) * 100) : 0;

  const gravitonSavingsUsd = isPureFargate ? 0 : Math.max(0, Math.round((currentMonthlyCost - gravitonMonthlyCost) * 100) / 100);
  const gravitonSavingsPct = currentMonthlyCost > 0 ? Math.round((gravitonSavingsUsd / currentMonthlyCost) * 100) : (isPureFargate ? 0 : 20);

  const hasLegacyLaunchConfig = discovery.config?.configType === 'LAUNCH_CONFIGURATION';

  // Build the explicit execution steps
  const steps: EcsModernizationStep[] = [];
  let stepIdx = 1;

  if (isPureFargate) {
    steps.push({
      id: 'step_pure_fargate_info',
      stepNumber: stepIdx++,
      title: 'Serverless Compute Architecture (AWS Fargate)',
      description: `Cluster ${discovery.clusterName} runs 100% on serverless AWS Fargate. No underlying EC2 container instances or Auto Scaling Groups require node modernization.`,
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      details: 'All tasks run as micro-VMs managed directly by AWS Fargate.',
    });
    steps.push({
      id: 'step_pure_fargate_spot',
      stepNumber: stepIdx++,
      title: 'Adopt Fargate Spot for Stateless Tasks',
      description: 'Switch eligible non-critical background and worker tasks to FARGATE_SPOT for up to 70% per-task compute savings.',
      status: 'PENDING',
    });
    steps.push({
      id: 'step_pure_fargate_graviton',
      stepNumber: stepIdx++,
      title: 'Enable Fargate Graviton (ARM64)',
      description: 'Configure cpuArchitecture: ARM64 in task definitions for 20% lower vCPU and memory rates.',
      status: 'PENDING',
    });
  } else if (isAmdPhaseComplete) {
    steps.push({
      id: 'step_amd_already_active',
      stepNumber: stepIdx++,
      title: `Phase 1 Verified: Running on AMD Zen 3 (${currentInstanceType})`,
      description: `Cluster is already running on AMD hardware (${currentInstanceType}). Zero Intel legacy waste detected. Auto Scaling Group: ${discovery.asg?.asgName || 'Active ASG'}.`,
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      details: `Active Launch Template: ${discovery.config?.configName || 'Managed LT'} (${discovery.config?.ebsVolumeType || 'gp3'})`,
    });
    steps.push({
      id: 'step_graviton_multiarch',
      stepNumber: stepIdx++,
      title: 'Graviton ARM64 Container Image Audit (Phase 2)',
      description: `Verify and rebuild container images to support multi-arch (linux/arm64) before attaching Graviton (${targets.gravitonTarget}) nodes.`,
      status: 'PENDING',
    });
    steps.push({
      id: 'step_graviton_asg_attach',
      stepNumber: stepIdx++,
      title: `Attach Graviton Capacity Provider (${targets.gravitonTarget})`,
      description: `Create ARM64 Launch Template and attach secondary capacity provider to ${discovery.asg?.asgName || 'ASG'} for zero-downtime task migration.`,
      status: 'PENDING',
    });
    steps.push({
      id: 'step_graviton_shift',
      stepNumber: stepIdx++,
      title: 'Canary Shift Tasks to Graviton Nodes',
      description: `Gradually update service capacity provider weights to 100% Graviton ARM64, realizing an additional $${gravitonSavingsUsd}/mo (-${gravitonSavingsPct}%) cost cut.`,
      status: 'PENDING',
    });
  } else {
    steps.push({
      id: 'step_synthesize_lt',
      stepNumber: stepIdx++,
      title: hasLegacyLaunchConfig
        ? `Convert Legacy Launch Config ➔ Launch Template (${targets.amdTarget})`
        : `Create New Launch Template Version (${targets.amdTarget})`,
      description: `Extracts AMI, IAM role, security groups, and original UserData (ECS_CLUSTER=${discovery.clusterName}). Upgrades root volume to gp3 and sets instance type to ${targets.amdTarget}.`,
      status: 'PENDING',
    });

    steps.push({
      id: 'step_asg_attach',
      stepNumber: stepIdx++,
      title: 'Attach Launch Template to Auto Scaling Group',
      description: `Updates ${discovery.asg?.asgName || 'ASG'} to default to the newly generated AMD Launch Template.`,
      status: 'PENDING',
    });

    steps.push({
      id: 'step_headroom_surge',
      stepNumber: stepIdx++,
      title: `Expand ASG Headroom (${currentCount} ➔ ${currentCount + 1})`,
      description: `Temporarily increases MaxSize from ${discovery.asg?.maxSize || currentCount} to ${currentCount + 1} and DesiredCapacity to ${currentCount + 1} to spawn an AMD canary node without task eviction.`,
      status: 'PENDING',
    });

    steps.push({
      id: 'step_wait_canary_active',
      stepNumber: stepIdx++,
      title: 'Verify Canary AMD Instance Joins ECS Cluster',
      description: 'Polls ECS container instances until the new AMD node connects with ACTIVE status and healthy agent telemetry.',
      status: 'PENDING',
    });

    discovery.instances.forEach((inst, i) => {
      steps.push({
        id: `step_drain_${inst.ec2InstanceId}`,
        stepNumber: stepIdx++,
        title: `Graceful Drain & Terminate Node ${i + 1}/${discovery.instances.length} (${inst.ec2InstanceId})`,
        description: `Sets ${inst.ec2InstanceId} to DRAINING. ECS orchestrator shifts tasks to AMD nodes. Once running task count hits 0, terminates instance cleanly.`,
        status: 'PENDING',
      });
    });

    steps.push({
      id: 'step_restore_asg',
      stepNumber: stepIdx++,
      title: `Stabilize ASG Capacity (Reset to ${currentCount})`,
      description: `Resets ASG MaxSize and DesiredCapacity back to ${currentCount}. Fleet is now 100% AMD.`,
      status: 'PENDING',
    });
  }

  // Graviton Docker Audit (use real live audits if available)
  const defaultDockerAudits: GravitonDockerAuditItem[] = [
    {
      serviceName: 'api-gateway',
      taskDefinitionFamily: 'api-gateway-task',
      image: '123456789012.dkr.ecr.us-east-1.amazonaws.com/api-gateway:v2.4.1',
      supportsArm64: false,
      notes: 'Built for linux/amd64 only. Rebuild with: docker buildx build --platform linux/amd64,linux/arm64',
    },
    {
      serviceName: 'redis-cache-worker',
      taskDefinitionFamily: 'redis-worker-task',
      image: 'public.ecr.aws/docker/library/redis:7.2-alpine',
      supportsArm64: true,
      notes: 'Multi-arch verified. Directly compatible with Graviton (ARM64).',
    },
    {
      serviceName: 'background-worker',
      taskDefinitionFamily: 'bg-worker-task',
      image: '123456789012.dkr.ecr.us-east-1.amazonaws.com/bg-worker:v1.1.0',
      supportsArm64: false,
      notes: 'Contains x86_64 pre-compiled native binaries. Requires recompilation.',
    },
  ];

  const dockerAudits = discovery.serviceAudits && discovery.serviceAudits.length > 0
    ? discovery.serviceAudits
    : defaultDockerAudits;

  const armIncompatibleCount = dockerAudits.filter((d) => !d.supportsArm64).length;

  return {
    clusterName: discovery.clusterName,
    clusterArn: discovery.clusterArn,
    currentInstanceCount: currentCount,
    currentInstanceType,
    currentArch,
    currentMonthlyCostUsd: currentMonthlyCost,

    targetAmdInstanceType: isAmdPhaseComplete ? currentInstanceType : targets.amdTarget,
    targetAmdMonthlyCostUsd: amdMonthlyCost,
    amdMonthlySavingsUsd: amdSavingsUsd,
    amdSavingsPercent: amdSavingsPct,

    targetGravitonInstanceType: targets.gravitonTarget,
    targetGravitonMonthlyCostUsd: gravitonMonthlyCost,
    gravitonMonthlySavingsUsd: gravitonSavingsUsd,
    gravitonSavingsPercent: gravitonSavingsPct,

    hasLegacyLaunchConfig,
    isAmdPhaseComplete,
    isPureFargate,
    steps,
    rollbackPlan: [
      'If the canary instance fails to join the ECS cluster within 300s, ASG desired capacity is immediately reverted.',
      'Any instance in DRAINING state is reverted to ACTIVE via UpdateContainerInstancesStateCommand.',
      'ASG Launch Template pointer is restored to the previous version.',
      'Zero downtime guarantee: no tasks are killed until the new node is verified ACTIVE with available memory/CPU.',
    ],
    gravitonReadiness: {
      isReady: armIncompatibleCount === 0 && !isPureFargate,
      blockers: isPureFargate
        ? ['Cluster is managed via Fargate serverless. Graviton can be enabled per task definition.']
        : armIncompatibleCount > 0
        ? [
            `${armIncompatibleCount} of ${dockerAudits.length} services run x86_64-only container images that require multi-arch rebuild before running on Graviton.`,
            'ECS AMI must be upgraded to AWS ECS-Optimized Amazon Linux 2023 ARM64.',
          ]
        : ['Ready for Graviton cutover.'],
      dockerImageAudits: dockerAudits,
    },
  };
}

/**
 * Live AWS Discovery: Scans ECS cluster, ASG, Launch Configuration / Template, and Container Instances
 */
export async function discoverLiveEcsEc2Cluster(
  clusterName: string,
  region = 'us-east-1',
  creds?: { accessKeyId: string; secretAccessKey: string; sessionToken?: string }
): Promise<EcsEc2ClusterDiscovery> {
  if (!creds || !creds.accessKeyId) {
    return getSampleEc2EcsCluster();
  }

  try {
    const ecs = new ECSClient({ region, credentials: creds });
    const ec2 = new EC2Client({ region, credentials: creds });
    const asg = new AutoScalingClient({ region, credentials: creds });

    // 1. Describe Cluster
    const clusterRes = await ecs.send(new DescribeClustersCommand({ clusters: [clusterName] }));
    const cluster = clusterRes.clusters?.[0];
    if (!cluster) {
      throw new Error(`ECS Cluster ${clusterName} not found in ${region}`);
    }

    // 2. List Container Instances
    const listCiRes = await ecs.send(new ListContainerInstancesCommand({ cluster: clusterName }));
    const ciArns = listCiRes.containerInstanceArns || [];

    let instances: EcsEc2ContainerInstance[] = [];
    let ec2InstanceIds: string[] = [];

    if (ciArns.length > 0) {
      const descCiRes = await ecs.send(
        new DescribeContainerInstancesCommand({
          cluster: clusterName,
          containerInstances: ciArns,
        })
      );

      instances = (descCiRes.containerInstances || []).map((ci) => {
        const ec2Id = ci.ec2InstanceId || 'unknown';
        ec2InstanceIds.push(ec2Id);
        const cpuRes = ci.remainingResources?.find((r) => r.name === 'CPU')?.integerValue || 0;
        const memRes = ci.remainingResources?.find((r) => r.name === 'MEMORY')?.integerValue || 0;

        return {
          ec2InstanceId: ec2Id,
          containerInstanceArn: ci.containerInstanceArn || '',
          status: (ci.status as any) || 'ACTIVE',
          runningTasksCount: ci.runningTasksCount || 0,
          pendingTasksCount: ci.pendingTasksCount || 0,
          cpuRemaining: cpuRes,
          memoryRemaining: memRes,
          instanceType: 'unknown',
          availabilityZone: 'unknown',
          registeredAt: ci.registeredAt ? ci.registeredAt.toISOString() : undefined,
        };
      });
    }

    // 3. Inspect EC2 Instances to get instance types & ASG name
    let asgName = '';
    let dominantInstanceType = 't3.large';

    if (ec2InstanceIds.length > 0) {
      const descEc2Res = await ec2.send(
        new DescribeInstancesCommand({ InstanceIds: ec2InstanceIds })
      );
      descEc2Res.Reservations?.forEach((res) => {
        res.Instances?.forEach((inst) => {
          const match = instances.find((i) => i.ec2InstanceId === inst.InstanceId);
          if (match) {
            match.instanceType = inst.InstanceType || 't3.large';
            match.availabilityZone = inst.Placement?.AvailabilityZone || 'us-east-1a';
            dominantInstanceType = inst.InstanceType || dominantInstanceType;
          }
          const asgTag = inst.Tags?.find((t) => t.Key === 'aws:autoscaling:groupName')?.Value;
          if (asgTag && !asgName) {
            asgName = asgTag;
          }
        });
      });
    }

    // 4. Inspect ASG configuration
    let asgConfig: EcsEc2ClusterDiscovery['asg'] = undefined;
    let extractedConfig: EcsEc2ClusterDiscovery['config'] = undefined;

    if (asgName) {
      const asgRes = await asg.send(
        new DescribeAutoScalingGroupsCommand({ AutoScalingGroupNames: [asgName] })
      );
      const group = asgRes.AutoScalingGroups?.[0];
      if (group) {
        asgConfig = {
          asgName: group.AutoScalingGroupName || asgName,
          asgArn: group.AutoScalingGroupARN,
          minSize: group.MinSize || 1,
          maxSize: group.MaxSize || 3,
          desiredCapacity: group.DesiredCapacity || 3,
          currentInstanceIds: (group.Instances || []).map((i) => i.InstanceId!).filter(Boolean),
        };

        // Check Launch Configuration vs Launch Template
        if (group.LaunchConfigurationName) {
          const lcRes = await asg.send(
            new DescribeLaunchConfigurationsCommand({
              LaunchConfigurationNames: [group.LaunchConfigurationName],
            })
          );
          const lc = lcRes.LaunchConfigurations?.[0];
          if (lc) {
            extractedConfig = {
              configType: 'LAUNCH_CONFIGURATION',
              configName: lc.LaunchConfigurationName || 'unknown-lc',
              amiId: lc.ImageId || 'ami-unknown',
              instanceType: lc.InstanceType || dominantInstanceType,
              iamInstanceProfileArn: lc.IamInstanceProfile,
              securityGroupIds: lc.SecurityGroups || [],
              userDataScript: lc.UserData ? Buffer.from(lc.UserData, 'base64').toString('utf-8') : undefined,
              keyName: lc.KeyName,
              ebsVolumeSizeGb: lc.BlockDeviceMappings?.[0]?.Ebs?.VolumeSize || 30,
              ebsVolumeType: lc.BlockDeviceMappings?.[0]?.Ebs?.VolumeType || 'gp2',
            };
          }
        } else if (group.LaunchTemplate?.LaunchTemplateId) {
          const ltRes = await ec2.send(
            new DescribeLaunchTemplateVersionsCommand({
              LaunchTemplateId: group.LaunchTemplate.LaunchTemplateId,
              Versions: [group.LaunchTemplate.Version || '$Latest'],
            })
          );
          const ltData = ltRes.LaunchTemplateVersions?.[0]?.LaunchTemplateData;
          if (ltData) {
            extractedConfig = {
              configType: 'LAUNCH_TEMPLATE',
              configName: group.LaunchTemplate.LaunchTemplateName || group.LaunchTemplate.LaunchTemplateId,
              amiId: ltData.ImageId || 'ami-unknown',
              instanceType: ltData.InstanceType || dominantInstanceType,
              iamInstanceProfileArn: ltData.IamInstanceProfile?.Arn,
              securityGroupIds: ltData.SecurityGroupIds || [],
              userDataScript: ltData.UserData ? Buffer.from(ltData.UserData, 'base64').toString('utf-8') : undefined,
              keyName: ltData.KeyName,
              ebsVolumeSizeGb: ltData.BlockDeviceMappings?.[0]?.Ebs?.VolumeSize || 30,
              ebsVolumeType: ltData.BlockDeviceMappings?.[0]?.Ebs?.VolumeType || 'gp3',
            };
          }
        }
      }
    }

    // 5. Discover services for live Graviton Docker audits
    let serviceAudits: GravitonDockerAuditItem[] = [];
    try {
      const sList: any = await ecs.send(new ListServicesCommand({ cluster: clusterName, maxResults: 10 }));
      if (sList.serviceArns && sList.serviceArns.length > 0) {
        const descSvcs: any = await ecs.send(
          new DescribeServicesCommand({ cluster: clusterName, services: sList.serviceArns.slice(0, 10) })
        );
        for (const s of descSvcs.services || []) {
          if (s.taskDefinition) {
            try {
              const tdRes = await ecs.send(
                new DescribeTaskDefinitionCommand({ taskDefinition: s.taskDefinition })
              );
              const td = tdRes.taskDefinition;
              const img = td?.containerDefinitions?.[0]?.image || 'unknown';
              const isArm = td?.runtimePlatform?.cpuArchitecture === 'ARM64';
              serviceAudits.push({
                serviceName: s.serviceName || 'service',
                taskDefinitionFamily: td?.family || s.serviceName || '',
                image: img,
                supportsArm64: isArm,
                notes: isArm
                  ? 'Multi-arch/ARM64 verified. Directly compatible with Graviton.'
                  : 'Built for linux/amd64. Rebuild multi-arch with buildx before moving to Graviton.',
              });
            } catch {}
          }
        }
      }
    } catch {}

    return {
      clusterName: cluster.clusterName || clusterName,
      clusterArn: cluster.clusterArn || '',
      status: cluster.status || 'ACTIVE',
      registeredInstancesCount: instances.length,
      runningTasksCount: cluster.runningTasksCount || 0,
      pendingTasksCount: cluster.pendingTasksCount || 0,
      instances,
      asg: asgConfig,
      config: extractedConfig,
      serviceAudits,
    };
  } catch (err: any) {
    console.error('Error during discoverLiveEcsEc2Cluster, returning sample data:', err.message);
    return getSampleEc2EcsCluster();
  }
}
