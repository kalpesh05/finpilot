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
}
