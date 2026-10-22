import {
  getSampleEcsFleet,
  evaluateEcsOptimizations,
  calculateEcsSummary,
  calculateMonthlyFargateCost,
} from '../src/lib/ecs/ecs-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runEcsAutopilotTests() {
  console.log('  🧪 Running Amazon ECS & AWS Fargate Autopilot Tests...');

  // 1. Fargate cost model & Graviton / Spot pricing
  const onDemandX86 = calculateMonthlyFargateCost(1024, 2048, 'X86_64', 1, 0);
  const onDemandArm = calculateMonthlyFargateCost(1024, 2048, 'ARM64', 1, 0);
  assert(onDemandArm < onDemandX86, 'ARM64 Graviton task must be cheaper than x86');
  const discountArm = Math.round(((onDemandX86 - onDemandArm) / onDemandX86) * 100);
  assert(discountArm >= 18 && discountArm <= 22, 'Graviton discount must be ~20%');

  const spotCost = calculateMonthlyFargateCost(1024, 2048, 'X86_64', 1, 1.0);
  const spotDiscount = Math.round(((onDemandX86 - spotCost) / onDemandX86) * 100);
  assert(spotDiscount === 70, 'Fargate spot discount must be 70%');
  console.log('    ✓ Fargate compute models (x86, ARM64 Graviton, and Spot) validated');

  // 2. Fleet sample evaluation
  const fleet = getSampleEcsFleet();
  assert(fleet.length >= 4, 'Expected >= 4 sample services');

  // 3. Task definition rightsizing for over-provisioned service
  const orderApi = fleet.find((s) => s.serviceName === 'order-processing-api');
  assert(!!orderApi, 'Order processing API service must exist');
  const optOrder = evaluateEcsOptimizations(orderApi!);
  const rightsizeRec = optOrder.recommendations.find((r) => r.type === 'rightsize_task');
  assert(!!rightsizeRec, 'Must recommend task rightsizing when peak CPU/RAM is low');
  assert(parseInt(rightsizeRec!.recommendedCpu!, 10) < parseInt(orderApi!.taskDefinition.cpu, 10), 'Recommended CPU must be downsized');
  assert(parseInt(rightsizeRec!.recommendedMemory!, 10) < parseInt(orderApi!.taskDefinition.memory, 10), 'Recommended Memory must be downsized');
  console.log('    ✓ Task definition CPU/RAM telemetry rightsizing validated');

  // 4. Fargate Spot recommendation for stateless worker fleet
  const workerSvc = fleet.find((s) => s.serviceName === 'async-pdf-worker');
  assert(!!workerSvc, 'PDF worker service must exist');
  const optWorker = evaluateEcsOptimizations(workerSvc!);
  const spotRec = optWorker.recommendations.find((r) => r.type === 'fargate_spot');
  assert(!!spotRec, 'Must recommend Fargate Spot for stateless worker running on on-demand');
  assert(spotRec!.savingsPercent >= 40, 'Spot savings should exceed 40%');
  console.log('    ✓ Fargate Spot capacity provider strategy validated');

  // 5. Fleet summary aggregation
  const summary = calculateEcsSummary(fleet);
  assert(summary.totalServices === fleet.length, 'Total services count must match');
  assert(summary.potentialMonthlySavingsUsd > 150, 'Potential monthly savings must exceed $150');
  console.log('    ✓ ECS & Fargate fleet summary metrics validated');

  // 6. EC2 Cluster Modernizer & Legacy Launch Config Conversion
  const {
    getSampleEc2EcsCluster,
    getModernizationTargets,
    generateModernizationBlueprint,
    detectCpuArchitecture,
  } = await import('../src/lib/ecs/ecs-asg-modernizer');

  const ec2Cluster = getSampleEc2EcsCluster();
  assert(ec2Cluster.instances.length === 3, 'Must discover 3 EC2 container instances');
  assert(ec2Cluster.config?.configType === 'LAUNCH_CONFIGURATION', 'Must detect legacy Launch Configuration');
  assert(ec2Cluster.config?.userDataScript?.includes('ECS_CLUSTER'), 'Must extract UserData with ECS cluster binding');

  const targets = getModernizationTargets('t3.large');
  assert(targets.amdTarget === 't3a.large', 'AMD target for t3.large must be t3a.large');
  assert(targets.gravitonTarget === 't4g.large', 'Graviton target for t3.large must be t4g.large');
  assert(detectCpuArchitecture('t3.large') === 'Intel', 't3.large must be detected as Intel');
  assert(detectCpuArchitecture('t3a.large') === 'AMD', 't3a.large must be detected as AMD');
  assert(detectCpuArchitecture('t4g.large') === 'Graviton', 't4g.large must be detected as Graviton');

  const blueprint = generateModernizationBlueprint(ec2Cluster);
  assert(blueprint.hasLegacyLaunchConfig === true, 'Blueprint must flag legacy launch configuration');
  assert(blueprint.targetAmdInstanceType === 't3a.large', 'Target AMD must match t3a.large');
  assert(blueprint.amdSavingsPercent >= 9, 'AMD savings percent must be ~10%');
  assert(blueprint.gravitonSavingsPercent >= 18, 'Graviton savings percent must be ~20%');
  assert(blueprint.steps.length >= 7, 'Blueprint must generate end-to-end rolling drain checklist');
  assert(blueprint.rollbackPlan.length >= 3, 'Blueprint must provide zero-downtime rollback safety plan');
  assert(blueprint.gravitonReadiness.dockerImageAudits.length > 0, 'Must audit Docker images for Graviton multi-arch readiness');
  console.log('    ✓ ECS EC2 Auto-discovery, Launch Config converter & AMD/Graviton blueprint validated');
}
