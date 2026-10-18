process.env.NODE_ENV = 'test';

import assert from 'assert';
import { 
  inspectEc2Workload, 
  inspectEcrContainerManifest, 
  getFleetCompatibilitySummary 
} from '../src/lib/compatibility/runtime-inspector';

export async function runRuntimeCompatibilityTests() {
  console.log('\n--- Running ARM64 & Graviton Runtime Compatibility Tests ---');

  // Test 1: Pure Node.js Web API Certification (100% Ready)
  console.log('  Testing pure Node.js workload certification on ARM64...');
  {
    const result = inspectEc2Workload({
      resourceId: 'i-test-node-pure',
      resourceName: 'web-api-node',
      instanceType: 'm5.large',
      targetGravitonType: 'm7g.large',
      osDistribution: 'Ubuntu 22.04 LTS',
      primaryRuntime: 'nodejs',
      runtimeVersion: 'v20.12.0',
      installedPackages: ['express', 'pg', 'dotenv', 'ioredis', 'zod'],
      monthlySavingsUsd: 28.50,
    });

    assert.strictEqual(result.status, 'certified_arm64_ready', 'Pure Node.js must be certified_arm64_ready');
    assert.strictEqual(result.readinessScore, 100, 'Score must be 100%');
    assert.strictEqual(result.dependencies.length, 0, 'No blocker dependencies should be found');
    assert(result.recommendationSummary.includes('100% Graviton-Ready'), 'Recommendation must state 100% ready');
  }

  // Test 2: Node.js with Native C++ Addons (Requires Rebuild/Platform Flag)
  console.log('  Testing Node.js with native C++ binding (sharp / bcrypt)...');
  {
    const result = inspectEc2Workload({
      resourceId: 'i-test-node-native',
      resourceName: 'image-resizer-svc',
      instanceType: 'c5.xlarge',
      targetGravitonType: 'c7g.xlarge',
      osDistribution: 'Ubuntu 22.04 LTS',
      primaryRuntime: 'nodejs',
      runtimeVersion: 'v18.19.0',
      installedPackages: ['express', 'sharp', 'bcrypt'],
    });

    assert.strictEqual(result.status, 'requires_multiarch_build', 'Must require multiarch build for native addons');
    assert.strictEqual(result.readinessScore, 80, 'Score should reflect build requirements');
    assert(result.dependencies.length >= 2, 'Must detect sharp and bcrypt');
    const sharpDep = result.dependencies.find(d => d.name === 'sharp');
    assert(sharpDep, 'Must identify sharp');
    assert(sharpDep.commandFix?.includes('--cpu=arm64'), 'Must provide npm ARM64 command fix');
  }

  // Test 3: Python Workload with C-Extensions (psycopg2, numpy)
  console.log('  Testing Python workload with native C-extensions...');
  {
    const result = inspectEc2Workload({
      resourceId: 'i-test-python-worker',
      resourceName: 'ml-inference-worker',
      instanceType: 'c5.2xlarge',
      targetGravitonType: 'c7g.2xlarge',
      osDistribution: 'Amazon Linux 2023',
      primaryRuntime: 'python',
      runtimeVersion: 'Python 3.11',
      installedPackages: ['pandas', 'numpy', 'psycopg2', 'boto3'],
    });

    assert.strictEqual(result.status, 'requires_multiarch_build');
    const pgDep = result.dependencies.find(d => d.name === 'psycopg2');
    assert(pgDep, 'Must identify psycopg2');
    assert(pgDep.commandFix?.includes('psycopg2-binary'), 'Must recommend binary wheel');
  }

  // Test 4: Legacy Proprietary x86 ELF Binary (Blocker)
  console.log('  Testing legacy compiled x86 ELF binary detection...');
  {
    const result = inspectEc2Workload({
      resourceId: 'i-test-x86-elf',
      resourceName: 'legacy-proprietary-daemon',
      instanceType: 't3.xlarge',
      targetGravitonType: 't4g.xlarge',
      osDistribution: 'Ubuntu 20.04 LTS',
      primaryRuntime: 'native_binary',
      hasCustomX86ElfBinary: true,
    });

    assert.strictEqual(result.status, 'incompatible_x86_native', 'Must flag incompatible_x86_native');
    assert.strictEqual(result.readinessScore, 25, 'Readiness score must be low');
    const elfDep = result.dependencies.find(d => d.severity === 'blocker');
    assert(elfDep, 'Must have blocker severity dependency');
    assert(result.recommendationSummary.includes('Blocked by compiled x86 native binary'), 'Summary must mention blocker');
  }

  // Test 5: Java OpenJDK 21 HotSpot Microservice
  console.log('  Testing Java OpenJDK microservice compatibility...');
  {
    const result = inspectEc2Workload({
      resourceId: 'i-test-java-spring',
      resourceName: 'banking-core-java',
      instanceType: 'm5.2xlarge',
      targetGravitonType: 'm7g.2xlarge',
      osDistribution: 'Debian 12',
      primaryRuntime: 'java',
      runtimeVersion: 'OpenJDK 21',
      installedPackages: ['spring-boot-starter-web'],
    });

    assert.strictEqual(result.status, 'certified_arm64_ready');
    assert.strictEqual(result.readinessScore, 100);
  }

  // Test 6: ECR Multi-Arch Container Manifest (linux/arm64 Certified)
  console.log('  Testing ECR Multi-Arch container image manifest certification...');
  {
    const result = inspectEcrContainerManifest({
      serviceId: 'ecs-test-multiarch',
      serviceName: 'checkout-frontend-ecs',
      imageUri: '123456789012.dkr.ecr.us-east-1.amazonaws.com/checkout:v2.4.1',
      manifestJson: {
        schemaVersion: 2,
        mediaType: 'application/vnd.docker.distribution.manifest.list.v2+json',
        manifests: [
          { platform: { architecture: 'amd64', os: 'linux' } },
          { platform: { architecture: 'arm64', os: 'linux' } },
        ],
      },
    });

    assert.strictEqual(result.status, 'certified_arm64_ready', 'Multi-arch image must be certified ready');
    assert.strictEqual(result.hasMultiArchManifest, true, 'hasMultiArchManifest must be true');
    assert(result.availableArchitectures?.includes('arm64'), 'Must list arm64 architecture');
  }

  // Test 7: ECR Single-Arch x86 Manifest (Requires Docker Buildx)
  console.log('  Testing ECR Single-Arch x86 manifest flagging and buildx recipe...');
  {
    const result = inspectEcrContainerManifest({
      serviceId: 'ecs-test-singlearch',
      serviceName: 'mailer-service-ecs',
      imageUri: '123456789012.dkr.ecr.us-east-1.amazonaws.com/mailer:v1.1.0',
      manifestJson: {
        schemaVersion: 2,
        mediaType: 'application/vnd.docker.distribution.manifest.list.v2+json',
        manifests: [
          { platform: { architecture: 'amd64', os: 'linux' } },
        ],
      },
    });

    assert.strictEqual(result.status, 'requires_multiarch_build', 'Must require multiarch build');
    assert.strictEqual(result.hasMultiArchManifest, false, 'hasMultiArchManifest must be false');
    assert(result.buildxRemediationSnippet, 'Must include buildx remediation snippet');
    assert(result.buildxRemediationSnippet.includes('--platform linux/amd64,linux/arm64'), 'Must specify both architectures');
  }

  // Test 8: Fleet Compatibility Summary Compilation
  console.log('  Testing Fleet Compatibility Summary calculation...');
  {
    const summary = await getFleetCompatibilitySummary('test-tenant-01');
    assert(summary.totalWorkloadsScanned >= 6, 'Must scan fleet workloads');
    assert(summary.certifiedArm64ReadyCount >= 2, 'Must count certified ready');
    assert(summary.requiresBuildCount >= 2, 'Must count requires build');
    assert(summary.incompatibleCount >= 1, 'Must count incompatible');
    assert(summary.overallFleetReadinessPct > 50, 'Overall readiness should be realistic');
    assert(summary.totalGravitonSavingsMonthlyUsd > 100, 'Potential Graviton savings must be calculated');
  }

  console.log('✅ ARM64 & Graviton Runtime Compatibility: All tests passed successfully!\n');
}
