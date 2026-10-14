import {
  EcsService,
  EcsOptimization,
  EcsFleetSummary,
  EcsCpuArch,
} from './types';

// Fargate list pricing per hour (us-east-1)
const FARGATE_PRICING = {
  x86: {
    vCpuHour: 0.04048,
    memoryGbHour: 0.004445,
  },
  arm64: {
    vCpuHour: 0.03238, // 20% discount
    memoryGbHour: 0.00356, // 20% discount
  },
  spotDiscount: 0.70, // 70% discount on Fargate Spot
};

export function calculateMonthlyFargateCost(
  cpuUnits: number,
  memoryMb: number,
  arch: EcsCpuArch,
  desiredCount: number,
  spotRatio: number = 0
): number {
  const vCpu = cpuUnits / 1024;
  const memoryGb = memoryMb / 1024;
  const rates = arch === 'ARM64' ? FARGATE_PRICING.arm64 : FARGATE_PRICING.x86;

  const onDemandHourlyPerTask = (vCpu * rates.vCpuHour) + (memoryGb * rates.memoryGbHour);
  const spotHourlyPerTask = onDemandHourlyPerTask * (1 - FARGATE_PRICING.spotDiscount);

  const onDemandTasks = Math.round(desiredCount * (1 - spotRatio));
  const spotTasks = desiredCount - onDemandTasks;

  const totalHourly = (onDemandTasks * onDemandHourlyPerTask) + (spotTasks * spotHourlyPerTask);
  return Math.round(totalHourly * 730 * 100) / 100;
}

export function evaluateEcsOptimizations(service: EcsService): EcsOptimization {
  const recommendations: EcsOptimization['recommendations'] = [];
  const currentCpuUnits = parseInt(service.taskDefinition.cpu, 10);
  const currentMemoryMb = parseInt(service.taskDefinition.memory, 10);
  const currentCost = service.monthlyCostUsd;
  let residualMonthlyCost = currentCost;
  let effectiveCpuUnits = currentCpuUnits;
  let effectiveMemoryMb = currentMemoryMb;
  let effectiveArch: EcsCpuArch = service.taskDefinition.cpuArchitecture;

  // 1. Task Definition Rightsizing (CPU & Memory)
  // If peak CPU < 20% and peak Memory < 30%, downsize task tier
  if (service.telemetry.peakCpuPercent < 25 || service.telemetry.peakMemoryMb < (currentMemoryMb * 0.35)) {
    // Recommend safe target: halve CPU if under 20%, halve RAM if peak memory < 40% of allocated
    const recCpuUnits = currentCpuUnits >= 2048 && service.telemetry.peakCpuPercent < 25
      ? currentCpuUnits / 2
      : currentCpuUnits >= 1024 && service.telemetry.peakCpuPercent < 20
      ? 512
      : currentCpuUnits;

    const recMemoryMb = currentMemoryMb >= 4096 && service.telemetry.peakMemoryMb < 1500
      ? 2048
      : currentMemoryMb >= 2048 && service.telemetry.peakMemoryMb < 750
      ? 1024
      : currentMemoryMb;

    if (recCpuUnits !== currentCpuUnits || recMemoryMb !== currentMemoryMb) {
      const baselineCalculatedCost = calculateMonthlyFargateCost(
        currentCpuUnits,
        currentMemoryMb,
        service.taskDefinition.cpuArchitecture,
        service.desiredCount,
        service.capacityStrategy.currentSpotPercent / 100
      );
      const rightsizedMonthlyCost = calculateMonthlyFargateCost(
        recCpuUnits,
        recMemoryMb,
        service.taskDefinition.cpuArchitecture,
        service.desiredCount,
        service.capacityStrategy.currentSpotPercent / 100
      );
      const rightsizeReductionRatio = baselineCalculatedCost > 0
        ? Math.max(0, (baselineCalculatedCost - rightsizedMonthlyCost) / baselineCalculatedCost)
        : 0.50;
      const savings = Math.max(residualMonthlyCost * rightsizeReductionRatio, 0);

      if (savings > 10) {
        const stepSavingsPct = Math.round(rightsizeReductionRatio * 100);
        residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);
        effectiveCpuUnits = recCpuUnits;
        effectiveMemoryMb = recMemoryMb;

        recommendations.push({
          type: 'rightsize_task',
          title: `Rightsize Task Definition (${recCpuUnits / 1024} vCPU / ${recMemoryMb / 1024} GB)`,
          description: `Task currently requests ${currentCpuUnits / 1024} vCPU & ${currentMemoryMb / 1024} GB RAM, but CloudWatch telemetry shows peak CPU is ${service.telemetry.peakCpuPercent}% and peak memory is only ${service.telemetry.peakMemoryMb} MB. Downsizing preserves a 40% headroom buffer while saving ${stepSavingsPct}%.`,
          monthlySavingsUsd: Math.round(savings * 100) / 100,
          savingsPercent: stepSavingsPct,
          recommendedCpu: String(recCpuUnits),
          recommendedMemory: String(recMemoryMb),
          terraformHcl: `resource "aws_ecs_task_definition" "app" {\n  family                   = "${service.taskDefinition.family}"\n  cpu                      = "${recCpuUnits}"\n  memory                   = "${recMemoryMb}"\n  requires_compatibilities = ["FARGATE"]\n}`,
          cliCommand: `aws ecs register-task-definition \\\n  --family "${service.taskDefinition.family}" \\\n  --cpu "${recCpuUnits}" \\\n  --memory "${recMemoryMb}" \\\n  --requires-compatibilities FARGATE`,
        });
      }
    }
  }

  // 2. Graviton ARM64 Architecture Modernization (applied to residual cost after rightsizing)
  if (service.taskDefinition.cpuArchitecture === 'X86_64') {
    const savings = Math.max(residualMonthlyCost * 0.20, 0);
    residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);
    effectiveArch = 'ARM64';

    recommendations.push({
      type: 'graviton_arm64',
      title: 'Modernize Container Tasks to Graviton (ARM64)',
      description: `Switching runtime_platform to ARM64 delivers a 20% direct price reduction on Fargate compute and memory. Recompile docker image with --platform linux/arm64.`,
      monthlySavingsUsd: Math.round(savings * 100) / 100,
      savingsPercent: 20,
      recommendedArch: 'ARM64',
      terraformHcl: `resource "aws_ecs_task_definition" "app" {\n  runtime_platform {\n    operating_system_family = "LINUX"\n    cpu_architecture        = "ARM64" # 20% Graviton discount\n  }\n}`,
      cliCommand: `aws ecs update-service \\\n  --cluster "${service.clusterName}" \\\n  --service "${service.serviceName}" \\\n  --force-new-deployment`,
    });
  }

  // 3. Fargate Spot Capacity Provider Split (applied to residual cost after rightsizing & Graviton)
  if (service.capacityStrategy.currentSpotPercent < 50 && service.desiredCount >= 2) {
    // Keep 2 base tasks on On-Demand, route all remaining tasks to Spot (70% off)
    const targetSpotRatio = service.environment === 'production' ? 0.70 : 1.0;
    const preSpotCost = calculateMonthlyFargateCost(
      effectiveCpuUnits,
      effectiveMemoryMb,
      effectiveArch,
      service.desiredCount,
      service.capacityStrategy.currentSpotPercent / 100
    );
    const spotOptimizedCost = calculateMonthlyFargateCost(
      effectiveCpuUnits,
      effectiveMemoryMb,
      effectiveArch,
      service.desiredCount,
      targetSpotRatio
    );
    const spotDelta = Math.max(0, targetSpotRatio - (service.capacityStrategy.currentSpotPercent / 100));
    const spotReductionRatio = preSpotCost > 0
      ? Math.max(0, (preSpotCost - spotOptimizedCost) / preSpotCost)
      : spotDelta * 0.70;
    const savings = Math.max(residualMonthlyCost * spotReductionRatio, 0);
    const stepSavingsPct = Math.round(spotReductionRatio * 100);
    residualMonthlyCost = Math.max(0, residualMonthlyCost - savings);

    recommendations.push({
      type: 'fargate_spot',
      title: 'Enable Fargate Spot Strategy (70% Compute Discount)',
      description: `Configure a mixed capacity provider strategy with base = 2 on Fargate On-Demand (guaranteeing baseline SLA) and weight = 4 on Fargate Spot for burst tasks. Slashes horizontal task scaling bills by up to 70%.`,
      monthlySavingsUsd: Math.round(savings * 100) / 100,
      savingsPercent: stepSavingsPct,
      terraformHcl: `resource "aws_ecs_service" "app" {\n  capacity_provider_strategy {\n    capacity_provider = "FARGATE"\n    weight            = 1\n    base              = 2 # SLA baseline\n  }\n  capacity_provider_strategy {\n    capacity_provider = "FARGATE_SPOT"\n    weight            = 4 # 70% discount burst\n  }\n}`,
      cliCommand: `aws ecs update-service \\\n  --cluster "${service.clusterName}" \\\n  --service "${service.serviceName}" \\\n  --capacity-provider-strategy "capacityProvider=FARGATE,weight=1,base=2" "capacityProvider=FARGATE_SPOT,weight=4"`,
    });
  }

  const totalSavings = Math.min(
    currentCost,
    recommendations.reduce((acc, r) => acc + r.monthlySavingsUsd, 0)
  );

  return {
    serviceName: service.serviceName,
    clusterName: service.clusterName,
    currentMonthlyCostUsd: currentCost,
    recommendations,
    totalPotentialMonthlySavingsUsd: Math.round(totalSavings * 100) / 100,
  };
}

export function getSampleEcsFleet(): EcsService[] {
  return [
    {
      serviceArn: 'arn:aws:ecs:us-east-1:123456789012:service/prod-ecs-cluster/order-processing-api',
      serviceName: 'order-processing-api',
      clusterName: 'prod-ecs-cluster',
      environment: 'production',
      launchType: 'FARGATE',
      desiredCount: 6,
      runningCount: 6,
      taskDefinition: {
        family: 'order-api-task',
        revision: 14,
        cpu: '2048', // 2 vCPU
        memory: '8192', // 8 GB
        cpuArchitecture: 'X86_64',
      },
      telemetry: {
        peakCpuPercent: 18, // Over-provisioned CPU
        avgCpuPercent: 7,
        peakMemoryMb: 1250, // Over-provisioned RAM
        avgMemoryMb: 820,
      },
      capacityStrategy: {
        baseOnDemand: 6,
        spotWeight: 0,
        onDemandWeight: 1,
        currentSpotPercent: 0, // 0% Spot
      },
      monthlyCostUsd: 512.60,
      region: 'us-east-1',
    },
    {
      serviceArn: 'arn:aws:ecs:us-east-1:123456789012:service/prod-ecs-cluster/async-pdf-worker',
      serviceName: 'async-pdf-worker',
      clusterName: 'prod-ecs-cluster',
      environment: 'production',
      launchType: 'FARGATE',
      desiredCount: 8,
      runningCount: 8,
      taskDefinition: {
        family: 'pdf-worker-task',
        revision: 8,
        cpu: '1024', // 1 vCPU
        memory: '2048', // 2 GB
        cpuArchitecture: 'X86_64',
      },
      telemetry: {
        peakCpuPercent: 65,
        avgCpuPercent: 42,
        peakMemoryMb: 1400,
        avgMemoryMb: 980,
      },
      capacityStrategy: {
        baseOnDemand: 8,
        spotWeight: 0,
        onDemandWeight: 1,
        currentSpotPercent: 0, // Stateless worker running on 100% on-demand!
      },
      monthlyCostUsd: 288.42,
      region: 'us-east-1',
    },
    {
      serviceArn: 'arn:aws:ecs:us-east-1:123456789012:service/staging-ecs-cluster/staging-web-frontend',
      serviceName: 'staging-web-frontend',
      clusterName: 'staging-ecs-cluster',
      environment: 'staging',
      launchType: 'FARGATE',
      desiredCount: 4,
      runningCount: 4,
      taskDefinition: {
        family: 'staging-frontend-task',
        revision: 22,
        cpu: '1024',
        memory: '2048',
        cpuArchitecture: 'X86_64',
      },
      telemetry: {
        peakCpuPercent: 8,
        avgCpuPercent: 3,
        peakMemoryMb: 420,
        avgMemoryMb: 310,
      },
      capacityStrategy: {
        baseOnDemand: 4,
        spotWeight: 0,
        onDemandWeight: 1,
        currentSpotPercent: 0,
      },
      monthlyCostUsd: 144.21,
      region: 'us-east-1',
    },
    {
      serviceArn: 'arn:aws:ecs:us-east-1:123456789012:service/prod-ecs-cluster/notification-service',
      serviceName: 'notification-service',
      clusterName: 'prod-ecs-cluster',
      environment: 'production',
      launchType: 'FARGATE',
      desiredCount: 4,
      runningCount: 4,
      taskDefinition: {
        family: 'notify-task',
        revision: 5,
        cpu: '512',
        memory: '1024',
        cpuArchitecture: 'ARM64', // Already Graviton!
      },
      telemetry: {
        peakCpuPercent: 50,
        avgCpuPercent: 28,
        peakMemoryMb: 600,
        avgMemoryMb: 450,
      },
      capacityStrategy: {
        baseOnDemand: 1,
        spotWeight: 3,
        onDemandWeight: 1,
        currentSpotPercent: 75,
      },
      monthlyCostUsd: 26.50,
      region: 'us-east-1',
    },
  ];
}

export function calculateEcsSummary(fleet: EcsService[]): EcsFleetSummary {
  const totalSpend = fleet.reduce((acc, s) => acc + s.monthlyCostUsd, 0);
  const totalTasks = fleet.reduce((acc, s) => acc + s.desiredCount, 0);
  const gravitonCount = fleet.filter((s) => s.taskDefinition.cpuArchitecture === 'ARM64').length;
  const gravitonPct = Math.round((gravitonCount / fleet.length) * 100);

  const totalSpotTasks = fleet.reduce((acc, s) => acc + (s.desiredCount * (s.capacityStrategy.currentSpotPercent / 100)), 0);
  const spotPct = Math.round((totalSpotTasks / totalTasks) * 100);

  const allOptimizations = fleet.map(evaluateEcsOptimizations);
  const totalMonthlySavings = Math.min(
    totalSpend,
    allOptimizations.reduce(
      (acc, o) => acc + Math.min(o.totalPotentialMonthlySavingsUsd, o.currentMonthlyCostUsd),
      0
    )
  );

  return {
    totalServices: fleet.length,
    totalTasks,
    totalMonthlySpendUsd: Math.round(totalSpend * 100) / 100,
    gravitonAdoptionPercent: gravitonPct,
    fargateSpotAdoptionPercent: spotPct,
    potentialMonthlySavingsUsd: Math.round(totalMonthlySavings * 100) / 100,
    potentialAnnualSavingsUsd: Math.round(totalMonthlySavings * 12 * 100) / 100,
  };
}
