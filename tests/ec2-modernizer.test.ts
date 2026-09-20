import {
  getSampleEc2Fleet,
  getModernizationOptions,
  generateMigrationBlueprint,
  calculateHumanVsAgentRoi,
  getEquivalentTypes,
} from '../src/lib/ec2-modernizer/modernizer-engine';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function runEc2ModernizerTests() {
  console.log('  🧪 Running EC2 Modernizer & Graviton Migration Autopilot Tests...');

  // 1. Validate Equivalent Type Mappings
  const t3Equiv = getEquivalentTypes('t3.large');
  assert(t3Equiv.amdType === 't3a.large', `Expected t3a.large, got ${t3Equiv.amdType}`);
  assert(t3Equiv.gravitonType === 't4g.large', `Expected t4g.large, got ${t3Equiv.gravitonType}`);

  const c5Equiv = getEquivalentTypes('c5.xlarge');
  assert(c5Equiv.amdType === 'c5a.xlarge', `Expected c5a.xlarge, got ${c5Equiv.amdType}`);
  assert(c5Equiv.gravitonType === 'c7g.xlarge', `Expected c7g.xlarge, got ${c5Equiv.gravitonType}`);
  console.log('    ✓ Equivalent instance mapping across Intel, AMD, and Graviton validated');

  // 2. Validate Fleet Inventory & Decision Heuristic
  const fleet = getSampleEc2Fleet();
  assert(fleet.length >= 4, 'Expected at least 4 test instances in sample fleet');

  // Instance 1: Standard Web API behind ALB (Ubuntu, Node.js) -> Should recommend Graviton
  const instAlb = fleet.find((i) => i.ingress.type === 'alb');
  assert(!!instAlb, 'ALB instance must exist');
  const optAlb = getModernizationOptions(instAlb!);
  assert(optAlb.amdOption.canInPlaceModify === true, 'AMD must support in-place modification');
  assert(optAlb.gravitonOption.canInPlaceModify === false, 'Graviton must NOT allow in-place modification');
  assert(optAlb.amdOption.targetArch === 'x86_64', 'AMD target architecture must be x86_64');
  assert(optAlb.gravitonOption.targetArch === 'arm64', 'Graviton target architecture must be arm64');
  assert(optAlb.recommended === 'cross_arch_graviton', 'Node.js app without proprietary binaries should recommend Graviton');
  console.log('    ✓ In-place AMD vs Cross-Architecture Graviton option evaluator validated');

  // Instance 3: SFTP Gateway with proprietary x86 binary -> Should recommend AMD in-place
  const instLegacy = fleet.find((i) => i.workload.hasProprietaryX86Binary);
  assert(!!instLegacy, 'Instance with legacy x86 binary must exist');
  const optLegacy = getModernizationOptions(instLegacy!);
  assert(optLegacy.recommended === 'in_place_amd', 'Workload with proprietary x86 binary must recommend in-place AMD');
  console.log('    ✓ Proprietary x86 binary fallback to in-place AMD validated');

  // 3. Validate Blueprint Generation for ALB Ingress
  const albBlueprint = generateMigrationBlueprint(instAlb!, 'cross_arch_graviton');
  assert(albBlueprint.strategy === 'cross_arch_graviton', 'Blueprint strategy must match');
  assert(albBlueprint.steps.some((s) => s.phase.includes('Phase 4: Target Group Registration')), 'Must include ALB Target Group registration');
  assert(albBlueprint.steps.some((s) => s.phase.includes('Phase 5: Zero-Downtime Connection Draining')), 'Must include ALB connection draining');
  assert(albBlueprint.rollbackScript.includes('register-targets'), 'Rollback script must re-register old target');
  console.log('    ✓ ALB target group zero-downtime cutover and rollback blueprint validated');

  // 4. Validate Blueprint Generation for Route 53 Ingress
  const instR53 = fleet.find((i) => i.ingress.type === 'route53');
  assert(!!instR53, 'Route 53 instance must exist');
  const r53Blueprint = generateMigrationBlueprint(instR53!, 'cross_arch_graviton');
  assert(r53Blueprint.steps.some((s) => s.title.includes('Update Route 53 Record')), 'Must include Route 53 DNS record cutover');
  assert(r53Blueprint.steps.some((s) => s.command?.includes('route53 change-resource-record-sets')), 'Command must invoke route53 change-resource-record-sets');
  console.log('    ✓ Route 53 DNS cutover blueprint validated');

  // 5. Validate Blueprint Generation for In-Place AMD
  const amdBlueprint = generateMigrationBlueprint(instAlb!, 'in_place_amd');
  assert(amdBlueprint.strategy === 'in_place_amd', 'Blueprint strategy must be in_place_amd');
  assert(amdBlueprint.steps.some((s) => s.command?.includes('modify-instance-attribute')), 'In-place AMD must use modify-instance-attribute');
  console.log('    ✓ In-place AMD modify-instance-attribute blueprint validated');

  // 6. Validate ROI Benchmark (Human Architect vs FinPilot Agent)
  const roi = calculateHumanVsAgentRoi(fleet);
  assert(roi.humanArchitectDays > 0, 'Human architect days must be > 0');
  assert(roi.humanLaborCostUsd > 1000, 'Human labor cost must exceed $1000');
  assert(roi.agentExecutionMinutes < 120, 'Agent execution should be under 2 hours for fleet');
  assert(roi.netSavingsYearOneUsd > 2000, 'Net year one savings should exceed $2000');
  console.log('    ✓ Human Architect vs FinPilot Agent ROI economics validated');
}
