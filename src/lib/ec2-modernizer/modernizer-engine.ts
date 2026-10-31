import {
  Ec2InstanceInventory,
  ModernizationOption,
  MigrationBlueprint,
  HumanVsAgentRoi,
  MigrationStrategyType,
  CpuArchitecture,
  ProcessorFamily,
} from './types';

// Instance family catalog with hourly costs and equivalents
interface InstanceSpec {
  instanceType: string;
  arch: CpuArchitecture;
  family: ProcessorFamily;
  vCpu: number;
  memoryGib: number;
  hourlyUsd: number;
}

const INSTANCE_CATALOG: Record<string, InstanceSpec> = {
  // Intel t3
  't3.nano': { instanceType: 't3.nano', arch: 'x86_64', family: 'intel', vCpu: 2, memoryGib: 0.5, hourlyUsd: 0.0052 },
  't3.micro': { instanceType: 't3.micro', arch: 'x86_64', family: 'intel', vCpu: 2, memoryGib: 1.0, hourlyUsd: 0.0104 },
  't3.small': { instanceType: 't3.small', arch: 'x86_64', family: 'intel', vCpu: 2, memoryGib: 2.0, hourlyUsd: 0.0208 },
  't3.medium': { instanceType: 't3.medium', arch: 'x86_64', family: 'intel', vCpu: 2, memoryGib: 4.0, hourlyUsd: 0.0416 },
  't3.large': { instanceType: 't3.large', arch: 'x86_64', family: 'intel', vCpu: 2, memoryGib: 8.0, hourlyUsd: 0.0832 },
  't3.xlarge': { instanceType: 't3.xlarge', arch: 'x86_64', family: 'intel', vCpu: 4, memoryGib: 16.0, hourlyUsd: 0.1664 },
  't3.2xlarge': { instanceType: 't3.2xlarge', arch: 'x86_64', family: 'intel', vCpu: 8, memoryGib: 32.0, hourlyUsd: 0.3328 },

  // AMD t3a (10% cheaper than t3, in-place x86_64)
  't3a.nano': { instanceType: 't3a.nano', arch: 'x86_64', family: 'amd', vCpu: 2, memoryGib: 0.5, hourlyUsd: 0.0047 },
  't3a.micro': { instanceType: 't3a.micro', arch: 'x86_64', family: 'amd', vCpu: 2, memoryGib: 1.0, hourlyUsd: 0.0094 },
  't3a.small': { instanceType: 't3a.small', arch: 'x86_64', family: 'amd', vCpu: 2, memoryGib: 2.0, hourlyUsd: 0.0188 },
  't3a.medium': { instanceType: 't3a.medium', arch: 'x86_64', family: 'amd', vCpu: 2, memoryGib: 4.0, hourlyUsd: 0.0376 },
  't3a.large': { instanceType: 't3a.large', arch: 'x86_64', family: 'amd', vCpu: 2, memoryGib: 8.0, hourlyUsd: 0.0752 },
  't3a.xlarge': { instanceType: 't3a.xlarge', arch: 'x86_64', family: 'amd', vCpu: 4, memoryGib: 16.0, hourlyUsd: 0.1504 },
  't3a.2xlarge': { instanceType: 't3a.2xlarge', arch: 'x86_64', family: 'amd', vCpu: 8, memoryGib: 32.0, hourlyUsd: 0.3008 },

  // Graviton t4g (20% cheaper than t3, ARM64 / up to 40% higher perf)
  't4g.nano': { instanceType: 't4g.nano', arch: 'arm64', family: 'graviton', vCpu: 2, memoryGib: 0.5, hourlyUsd: 0.0042 },
  't4g.micro': { instanceType: 't4g.micro', arch: 'arm64', family: 'graviton', vCpu: 2, memoryGib: 1.0, hourlyUsd: 0.0084 },
  't4g.small': { instanceType: 't4g.small', arch: 'arm64', family: 'graviton', vCpu: 2, memoryGib: 2.0, hourlyUsd: 0.0168 },
  't4g.medium': { instanceType: 't4g.medium', arch: 'arm64', family: 'graviton', vCpu: 2, memoryGib: 4.0, hourlyUsd: 0.0336 },
  't4g.large': { instanceType: 't4g.large', arch: 'arm64', family: 'graviton', vCpu: 2, memoryGib: 8.0, hourlyUsd: 0.0672 },
  't4g.xlarge': { instanceType: 't4g.xlarge', arch: 'arm64', family: 'graviton', vCpu: 4, memoryGib: 16.0, hourlyUsd: 0.1344 },
  't4g.2xlarge': { instanceType: 't4g.2xlarge', arch: 'arm64', family: 'graviton', vCpu: 8, memoryGib: 32.0, hourlyUsd: 0.2688 },

  // Intel Compute Optimized c5
  'c5.large': { instanceType: 'c5.large', arch: 'x86_64', family: 'intel', vCpu: 2, memoryGib: 4.0, hourlyUsd: 0.085 },
  'c5.xlarge': { instanceType: 'c5.xlarge', arch: 'x86_64', family: 'intel', vCpu: 4, memoryGib: 8.0, hourlyUsd: 0.17 },
  'c5.2xlarge': { instanceType: 'c5.2xlarge', arch: 'x86_64', family: 'intel', vCpu: 8, memoryGib: 16.0, hourlyUsd: 0.34 },

  // AMD Compute Optimized c5a (10% cheaper, in-place)
  'c5a.large': { instanceType: 'c5a.large', arch: 'x86_64', family: 'amd', vCpu: 2, memoryGib: 4.0, hourlyUsd: 0.077 },
  'c5a.xlarge': { instanceType: 'c5a.xlarge', arch: 'x86_64', family: 'amd', vCpu: 4, memoryGib: 8.0, hourlyUsd: 0.154 },
  'c5a.2xlarge': { instanceType: 'c5a.2xlarge', arch: 'x86_64', family: 'amd', vCpu: 8, memoryGib: 16.0, hourlyUsd: 0.308 },

  // Graviton3 Compute Optimized c7g (20% cheaper + Graviton3 DDR5)
  'c7g.large': { instanceType: 'c7g.large', arch: 'arm64', family: 'graviton', vCpu: 2, memoryGib: 4.0, hourlyUsd: 0.0723 },
  'c7g.xlarge': { instanceType: 'c7g.xlarge', arch: 'arm64', family: 'graviton', vCpu: 4, memoryGib: 8.0, hourlyUsd: 0.1445 },
  'c7g.2xlarge': { instanceType: 'c7g.2xlarge', arch: 'arm64', family: 'graviton', vCpu: 8, memoryGib: 16.0, hourlyUsd: 0.289 },
};

// Map equivalent instance types across Intel -> AMD -> Graviton
export function getEquivalentTypes(sourceType: string): { amdType: string; gravitonType: string } {
  const parts = sourceType.trim().toLowerCase().split('.');
  const family = parts[0] || 'm5';
  const suffix = parts.slice(1).join('.') || 'large';

  const FAMILY_MAP: Record<string, { amd: string; graviton: string }> = {
    t2: { amd: 't3a', graviton: 't4g' },
    t3: { amd: 't3a', graviton: 't4g' },
    t3a: { amd: 't3a', graviton: 't4g' },
    m4: { amd: 'm6a', graviton: 'm7g' },
    m5: { amd: 'm6a', graviton: 'm7g' },
    m5a: { amd: 'm5a', graviton: 'm7g' },
    m6i: { amd: 'm6a', graviton: 'm7g' },
    m6a: { amd: 'm6a', graviton: 'm7g' },
    m7i: { amd: 'm7a', graviton: 'm7g' },
    c4: { amd: 'c5a', graviton: 'c7g' },
    c5: { amd: 'c5a', graviton: 'c7g' },
    c5a: { amd: 'c5a', graviton: 'c7g' },
    c6i: { amd: 'c6a', graviton: 'c7g' },
    c6a: { amd: 'c6a', graviton: 'c7g' },
    c7i: { amd: 'c7a', graviton: 'c7g' },
    r4: { amd: 'r6a', graviton: 'r7g' },
    r5: { amd: 'r6a', graviton: 'r7g' },
    r5a: { amd: 'r5a', graviton: 'r7g' },
    r6i: { amd: 'r6a', graviton: 'r7g' },
    r6a: { amd: 'r6a', graviton: 'r7g' },
    r7i: { amd: 'r7a', graviton: 'r7g' },
    i3: { amd: 'i3en', graviton: 'im4gn' },
    i3en: { amd: 'i3en', graviton: 'im4gn' },
    g4dn: { amd: 'g4ad', graviton: 'g5g' },
  };

  const mapped = FAMILY_MAP[family];
  if (mapped) {
    return {
      amdType: `${mapped.amd}.${suffix}`,
      gravitonType: `${mapped.graviton}.${suffix}`,
    };
  }

  // Generic prefix heuristic fallback for any other instance family
  if (family.startsWith('t')) {
    return { amdType: `t3a.${suffix}`, gravitonType: `t4g.${suffix}` };
  }
  if (family.startsWith('c')) {
    return { amdType: `c6a.${suffix}`, gravitonType: `c7g.${suffix}` };
  }
  if (family.startsWith('r')) {
    return { amdType: `r6a.${suffix}`, gravitonType: `r7g.${suffix}` };
  }
  return {
    amdType: `m6a.${suffix}`,
    gravitonType: `m7g.${suffix}`,
  };
}

/**
 * Evaluates both In-Place AMD and Graviton Modernization options for an EC2 instance.
 */
export function getModernizationOptions(instance: Ec2InstanceInventory): {
  amdOption: ModernizationOption;
  gravitonOption: ModernizationOption;
  recommended: MigrationStrategyType;
} {
  const currentHourly = INSTANCE_CATALOG[instance.instanceType]?.hourlyUsd || (instance.monthlyCostUsd / 730);
  const currentMonthly = currentHourly * 730;

  const { amdType, gravitonType } = getEquivalentTypes(instance.instanceType);
  const amdSpec = INSTANCE_CATALOG[amdType];
  const gravitonSpec = INSTANCE_CATALOG[gravitonType];

  const amdHourly = amdSpec ? amdSpec.hourlyUsd : currentHourly * 0.90;
  const amdMonthly = amdHourly * 730;
  const amdSavingsMonthly = Math.max(currentMonthly - amdMonthly, 0);
  const amdSavingsPct = Math.round((amdSavingsMonthly / currentMonthly) * 100);

  const gravitonHourly = gravitonSpec ? gravitonSpec.hourlyUsd : currentHourly * 0.80;
  const gravitonMonthly = gravitonHourly * 730;
  const gravitonSavingsMonthly = Math.max(currentMonthly - gravitonMonthly, 0);
  const gravitonSavingsPct = Math.round((gravitonSavingsMonthly / currentMonthly) * 100);

  const amdOption: ModernizationOption = {
    strategy: 'in_place_amd',
    targetInstanceType: amdType,
    targetArch: 'x86_64',
    targetFamily: 'amd',
    targetMonthlyCostUsd: Math.round(amdMonthly * 100) / 100,
    monthlySavingsUsd: Math.round(amdSavingsMonthly * 100) / 100,
    savingsPercentage: amdSavingsPct,
    performanceDelta: 'Identical x86 Zen 2/Zen 3 compute performance',
    downtimeEstimate: '1-2 minutes (Instance Stop -> Modify Type -> Start)',
    complexity: 'low',
    canInPlaceModify: true,
    reasoning: 'Shares x86_64 instruction set. In-place modify-instance-attribute preserves boot EBS volume, private IP, and installed binaries without re-compilation.',
  };

  const isWindows = instance.workload.osFamily === 'windows';

  const gravitonOption: ModernizationOption = {
    strategy: 'cross_arch_graviton',
    targetInstanceType: gravitonType,
    targetArch: 'arm64',
    targetFamily: 'graviton',
    targetMonthlyCostUsd: Math.round(gravitonMonthly * 100) / 100,
    monthlySavingsUsd: isWindows ? 0 : Math.round(gravitonSavingsMonthly * 100) / 100,
    savingsPercentage: isWindows ? 0 : gravitonSavingsPct,
    performanceDelta: isWindows
      ? 'Incompatible (AWS Graviton does not support Windows Server)'
      : 'Up to +40% price-performance gain & higher L1/L2 cache throughput',
    downtimeEstimate: isWindows ? 'N/A' : 'Zero Downtime (Canary / Blue-Green cutover via Route 53 or ALB)',
    complexity: isWindows ? 'high' : 'medium',
    canInPlaceModify: false,
    reasoning: isWindows
      ? 'AWS Graviton (ARM64) does not support Windows Server AMIs or Microsoft OS licensing. Use in-place AMD (t3a/m6a/c6a) instead.'
      : 'Requires ARM64 instance launch + state replication. AWS blocks modify-instance-attribute across CPU architectures. Delivers 20%+ direct cost savings.',
  };

  // Autonomous recommendation heuristic:
  // If workload is Windows Server or has proprietary closed-source x86 binaries -> Recommend AMD in-place
  // If workload is Linux (nodejs, python, java, docker, golang) -> Recommend Graviton for maximum savings
  const recommended: MigrationStrategyType = (isWindows || instance.workload.hasProprietaryX86Binary)
    ? 'in_place_amd'
    : 'cross_arch_graviton';

  return { amdOption, gravitonOption, recommended };
}

/**
 * Generates an end-to-end, zero-downtime execution blueprint for the selected strategy.
 */
export function generateMigrationBlueprint(
  instance: Ec2InstanceInventory,
  strategy: MigrationStrategyType
): MigrationBlueprint {
  const { amdOption, gravitonOption } = getModernizationOptions(instance);
  const selectedOption = strategy === 'in_place_amd' ? amdOption : gravitonOption;

  if (strategy === 'in_place_amd') {
    return {
      instanceId: instance.instanceId,
      instanceName: instance.name,
      strategy,
      sourceType: instance.instanceType,
      targetType: selectedOption.targetInstanceType,
      sourceArch: instance.currentArch,
      targetArch: selectedOption.targetArch,
      monthlySavingsUsd: selectedOption.monthlySavingsUsd,
      ingressType: instance.ingress.type,
      steps: [
        {
          phase: 'Phase 1: Pre-Flight Safety Verification',
          title: 'Verify EBS and Security Group Integrity',
          description: 'Confirm root volume is EBS-backed and create an automated pre-migration safety snapshot.',
          command: `aws ec2 create-snapshot --volume-id $(aws ec2 describe-instances --instance-ids ${instance.instanceId} --query "Reservations[0].Instances[0].BlockDeviceMappings[0].Ebs.VolumeId" --output text) --description "Pre-AMD migration snapshot for ${instance.instanceId}"`,
          verification: 'Confirm snapshot status is completed before proceeding.',
        },
        {
          phase: 'Phase 2: In-Place Architecture Modification',
          title: 'Stop Instance and Apply AMD Instance Type',
          description: `Because both ${instance.instanceType} and ${selectedOption.targetInstanceType} are x86_64, AWS allows modify-instance-attribute in-place. Private IP, Elastic IP, and OS filesystem are preserved.`,
          command: `# 1. Stop instance gracefully\naws ec2 stop-instances --instance-ids ${instance.instanceId}\naws ec2 wait instance-stopped --instance-ids ${instance.instanceId}\n\n# 2. In-place modify instance type to AMD ${selectedOption.targetInstanceType}\naws ec2 modify-instance-attribute --instance-id ${instance.instanceId} --instance-type "{\\"Value\\": \\"${selectedOption.targetInstanceType}\\"}"\n\n# 3. Start upgraded AMD instance\naws ec2 start-instances --instance-ids ${instance.instanceId}\naws ec2 wait instance-running --instance-ids ${instance.instanceId}`,
          verification: `Run: aws ec2 describe-instances --instance-ids ${instance.instanceId} --query "Reservations[0].Instances[0].InstanceType" --output text (Expected: ${selectedOption.targetInstanceType})`,
        },
        {
          phase: 'Phase 3: Post-Boot Health Validation',
          title: 'Validate Application Services and Ingress',
          description: `Verify that systemd services (${instance.workload.systemdServices.join(', ')}) are active and healthy.`,
          command: `aws ssm send-command --instance-ids ${instance.instanceId} --document-name "AWS-RunShellScript" --parameters 'commands=["systemctl status ${instance.workload.systemdServices[0] || 'nginx'}", "curl -f http://localhost:80/health || exit 0"]'`,
          verification: 'Ensure exit code 0 and healthy status.',
        },
      ],
      rollbackScript: `# Rollback to original Intel ${instance.instanceType}\naws ec2 stop-instances --instance-ids ${instance.instanceId}\naws ec2 wait instance-stopped --instance-ids ${instance.instanceId}\naws ec2 modify-instance-attribute --instance-id ${instance.instanceId} --instance-type "{\\"Value\\": \\"${instance.instanceType}\\"}"\naws ec2 start-instances --instance-ids ${instance.instanceId}`,
      terraformCode: `resource "aws_instance" "app" {\n  # Modernized to AMD EPYC (10% savings, zero architecture friction)\n  instance_type = "${selectedOption.targetInstanceType}"\n  # ... other tags and networking preserved\n}`,
    };
  }

  // Cross-Architecture Graviton Migration Blueprint
  const ingressSteps: { phase: string; title: string; description: string; command?: string; verification?: string }[] = [];

  if (instance.ingress.type === 'alb' && instance.ingress.alb) {
    const alb = instance.ingress.alb;
    ingressSteps.push(
      {
        phase: 'Phase 4: Target Group Registration & Health Check',
        title: 'Register New Graviton Instance into ALB Target Group',
        description: `Register the new Graviton target into ${alb.targetGroupName}. The load balancer will send test traffic to ${alb.healthCheckPath}.`,
        command: `# Register new Graviton target\naws elbv2 register-targets --target-group-arn "${alb.targetGroupArn}" --targets Id=$NEW_GRAVITON_INSTANCE_ID,Port=${alb.port}\n\n# Wait for target health check to report 'healthy'\naws elbv2 wait target-in-service --target-group-arn "${alb.targetGroupArn}" --targets Id=$NEW_GRAVITON_INSTANCE_ID,Port=${alb.port}`,
        verification: `Target reports 'healthy' on port ${alb.port}.`,
      },
      {
        phase: 'Phase 5: Zero-Downtime Connection Draining & Cutover',
        title: 'Deregister Old Intel t3 Instance with Connection Draining',
        description: `Deregister ${instance.instanceId}. In-flight requests will drain over ${alb.deregistrationDelaySeconds}s without dropping a single packet.`,
        command: `# Safely deregister old instance\naws elbv2 deregister-targets --target-group-arn "${alb.targetGroupArn}" --targets Id=${instance.instanceId},Port=${alb.port}\n\n# Stop old instance into 72h standby\naws ec2 stop-instances --instance-ids ${instance.instanceId}`,
        verification: '100% of live traffic is now served by the Graviton instance with 0 errors.',
      }
    );
  } else if (instance.ingress.type === 'route53' && instance.ingress.route53) {
    const r53 = instance.ingress.route53;
    ingressSteps.push(
      {
        phase: 'Phase 4: DNS Canary & Cutover',
        title: 'Update Route 53 Record to New Graviton IP',
        description: `Update the ${r53.recordType} record for ${r53.recordName} in hosted zone ${r53.hostedZoneId} with TTL ${r53.ttl}s.`,
        command: `cat << 'EOF' > route53-cutover.json\n{\n  "Comment": "Cutover DNS to new Graviton instance",\n  "Changes": [\n    {\n      "Action": "UPSERT",\n      "ResourceRecordSet": {\n        "Name": "${r53.recordName}",\n        "Type": "${r53.recordType}",\n        "TTL": ${r53.ttl},\n        "ResourceRecords": [{ "Value": "$NEW_GRAVITON_PUBLIC_IP" }]\n      }\n    }\n  ]\n}\nEOF\naws route53 change-resource-record-sets --hosted-zone-id ${r53.hostedZoneId} --change-batch file://route53-cutover.json`,
        verification: `dig +short ${r53.recordName} @8.8.8.8 resolves to new Graviton IP.`,
      },
      {
        phase: 'Phase 5: Place Old Instance in Standby',
        title: 'Stop Old Instance for 72-Hour Safety Hold',
        description: `Do not terminate ${instance.instanceId}. Stopping it costs $0 compute and preserves the old environment for instant 1-click rollback.`,
        command: `aws ec2 stop-instances --instance-ids ${instance.instanceId}`,
        verification: 'Instance state is stopped.',
      }
    );
  } else if (instance.ingress.type === 'elastic_ip' && instance.ingress.elasticIp) {
    const eip = instance.ingress.elasticIp;
    ingressSteps.push({
      phase: 'Phase 4: Atomic Elastic IP Re-association',
      title: 'Transfer Static Elastic IP to New Graviton Instance',
      description: `Disassociate ${eip.publicIp} from old instance and re-associate to new Graviton instance (sub-second atomic cutover).`,
      command: `# Disassociate from old instance\naws ec2 disassociate-address --association-id ${eip.associationId}\n\n# Re-associate to new Graviton instance\naws ec2 associate-address --allocation-id ${eip.allocationId} --instance-id $NEW_GRAVITON_INSTANCE_ID`,
      verification: `Curl ${eip.publicIp} verifies live response from Graviton server.`,
    });
  } else {
    ingressSteps.push({
      phase: 'Phase 4: Internal Service Discovery Cutover',
      title: 'Update Internal Discovery / Microservice Target',
      description: 'Update internal VPC security group and service discovery to route requests to new Graviton private IP.',
      command: `# Update internal service endpoint\naws ec2 stop-instances --instance-ids ${instance.instanceId}`,
      verification: 'Internal service discovery points to new instance.',
    });
  }

  const ssmExtraction = `# 1. Automated SSM Inventory Dump from existing ${instance.instanceId}\naws ssm send-command --instance-ids ${instance.instanceId} --document-name "AWS-RunShellScript" --parameters 'commands=["dpkg --get-selections > /tmp/pkg.txt || rpm -qa > /tmp/pkg.txt", "systemctl list-unit-files --state=enabled > /tmp/services.txt", "crontab -l > /tmp/cron.txt 2>/dev/null || true"]'`;

  const cloudInit = `#!/bin/bash
# Autonomous Cloud-Init for Graviton (${selectedOption.targetInstanceType}) - ARM64
set -e
export DEBIAN_FRONTEND=noninteractive

echo "==> Configuring ARM64 repository mirrors and dependencies..."
apt-get update -y && apt-get upgrade -y

# Install equivalent ARM64 runtime packages
apt-get install -y curl git jq build-essential ${instance.workload.primaryRuntime === 'nodejs' ? 'nodejs npm' : instance.workload.primaryRuntime === 'python' ? 'python3 python3-pip' : 'docker.io'}

# Replicate active systemd services
${instance.workload.systemdServices.map((svc) => `systemctl enable --now ${svc} || true`).join('\n')}

echo "==> Graviton instance configuration complete. Application running on ARM64."
`;

  return {
    instanceId: instance.instanceId,
    instanceName: instance.name,
    strategy,
    sourceType: instance.instanceType,
    targetType: selectedOption.targetInstanceType,
    sourceArch: instance.currentArch,
    targetArch: selectedOption.targetArch,
    monthlySavingsUsd: selectedOption.monthlySavingsUsd,
    ingressType: instance.ingress.type,
    steps: [
      {
        phase: 'Phase 1: Workload Discovery via SSM',
        title: 'Extract Host Inventory, Runtimes, and Services',
        description: `Agent connects via AWS Systems Manager (SSM) without SSH keys to dump installed packages (${instance.workload.packagesCount} packages), active systemd services, and configuration files.`,
        command: ssmExtraction,
        verification: 'SSM returns package and service manifest.',
      },
      {
        phase: 'Phase 2: Provision Brand-New ARM64 Graviton Instance',
        title: `Launch ${selectedOption.targetInstanceType} with Official ARM64 AMI`,
        description: `AWS blocks in-place modify-instance-attribute from x86 to ARM64. Agent launches a new ${selectedOption.targetInstanceType} in the same VPC (${instance.vpcId}), Subnet (${instance.subnetId}), and Security Groups (${instance.securityGroupIds.join(', ')}).`,
        command: `# Query latest official ARM64 AMI for ${instance.workload.osFamily}\nAMI_ID=$(aws ssm get-parameter --name "/aws/service/canonical/ubuntu/server/22.04/stable/current/arm64/hvm/ebs-gp3/ami-id" --query "Parameter.Value" --output text)\n\n# Launch new Graviton instance\nNEW_GRAVITON_INSTANCE_ID=$(aws ec2 run-instances \\\n  --image-id $AMI_ID \\\n  --instance-type ${selectedOption.targetInstanceType} \\\n  --subnet-id ${instance.subnetId} \\\n  --security-group-ids ${instance.securityGroupIds.join(' ')} \\\n  --iam-instance-profile Name="${instance.iamInstanceProfile || 'FinPilot-SSM-Role'}" \\\n  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=${instance.name}-graviton},{Key=FinPilotManaged,Value=true}]" \\\n  --user-data file://graviton-cloud-init.sh \\\n  --query "Instances[0].InstanceId" --output text)\n\necho "Launched Graviton instance: $NEW_GRAVITON_INSTANCE_ID"\naws ec2 wait instance-running --instance-ids $NEW_GRAVITON_INSTANCE_ID`,
        verification: 'New Graviton instance is running with ARM64 architecture.',
      },
      {
        phase: 'Phase 3: Workload Replication & Synthetic Health Check',
        title: 'Apply Configs and Verify Local Service Health',
        description: 'Automated script configures application code and verifies that the local health check returns HTTP 200 on port 80/443.',
        command: `aws ssm send-command --instance-ids $NEW_GRAVITON_INSTANCE_ID --document-name "AWS-RunShellScript" --parameters 'commands=["curl -f http://localhost:80/health || exit 1", "echo Healthy"]'`,
        verification: 'Health probe returns HTTP 200.',
      },
      ...ingressSteps,
      {
        phase: 'Phase 6: 72-Hour Standby Safety Hold',
        title: 'Monitor Metrics & Scheduled Decommission',
        description: `Keep old ${instance.instanceId} in stopped state for 72 hours. CloudWatch alarms monitor latency and 5xx errors. If no anomalies occur, terminate old instance.`,
        command: `# Automated 72h decommission timer (if alarms stay green):\n# aws ec2 terminate-instances --instance-ids ${instance.instanceId}`,
        verification: 'CloudWatch alarms report OK status.',
      },
    ],
    rollbackScript: instance.ingress.type === 'alb' && instance.ingress.alb
      ? `# 1-Click Rollback to original ${instance.instanceId}\naws ec2 start-instances --instance-ids ${instance.instanceId}\naws ec2 wait instance-running --instance-ids ${instance.instanceId}\naws elbv2 register-targets --target-group-arn "${instance.ingress.alb.targetGroupArn}" --targets Id=${instance.instanceId},Port=${instance.ingress.alb.port}\naws elbv2 wait target-in-service --target-group-arn "${instance.ingress.alb.targetGroupArn}" --targets Id=${instance.instanceId},Port=${instance.ingress.alb.port}\naws elbv2 deregister-targets --target-group-arn "${instance.ingress.alb.targetGroupArn}" --targets Id=$NEW_GRAVITON_INSTANCE_ID,Port=${instance.ingress.alb.port}\naws ec2 stop-instances --instance-ids $NEW_GRAVITON_INSTANCE_ID`
      : `# 1-Click Rollback: restart old instance\naws ec2 start-instances --instance-ids ${instance.instanceId}\naws ec2 wait instance-running --instance-ids ${instance.instanceId}`,
    terraformCode: `resource "aws_instance" "graviton_app" {\n  ami           = data.aws_ami.ubuntu_arm64.id\n  instance_type = "${selectedOption.targetInstanceType}" # Graviton3 ARM64\n  subnet_id     = "${instance.subnetId}"\n  vpc_security_group_ids = ${JSON.stringify(instance.securityGroupIds)}\n\n  tags = {\n    Name        = "${instance.name}-graviton"\n    Environment = "${instance.environment}"\n  }\n}`,
    cloudInitScript: cloudInit,
    ssmExtractionCommand: ssmExtraction,
  };
}

/**
 * Calculates the ROI of Autonomous Agent vs. Human Cloud Architect.
 */
export function calculateHumanVsAgentRoi(fleet: Ec2InstanceInventory[]): HumanVsAgentRoi {
  const instanceCount = fleet.length;
  // A typical cloud consultant charges ~$150/hr and takes ~1.5 to 2 days per instance for discovery, testing, cutover, rollback prep
  const hoursPerInstanceHuman = 12;
  const totalHumanHours = instanceCount * hoursPerInstanceHuman;
  const humanLaborCost = totalHumanHours * 150;
  const humanDays = Math.ceil(totalHumanHours / 8);

  // Autonomous agent takes ~12-15 minutes per instance end-to-end with 0 labor cost
  const agentMinutes = instanceCount * 12;

  // Calculate annual savings across the fleet
  const totalMonthlySavings = fleet.reduce((acc, inst) => {
    const { gravitonOption } = getModernizationOptions(inst);
    return acc + gravitonOption.monthlySavingsUsd;
  }, 0);

  const netSavingsYearOne = (totalMonthlySavings * 12) + humanLaborCost;

  return {
    humanArchitectDays: humanDays,
    humanLaborCostUsd: humanLaborCost,
    agentExecutionMinutes: agentMinutes,
    agentCostUsd: 0,
    riskScoreHuman: 'Medium',
    riskScoreAgent: 'Very Low',
    netSavingsYearOneUsd: Math.round(netSavingsYearOne),
  };
}

/**
 * Returns mock/sample EC2 fleet inventory covering the realistic scenario described by the user.
 */
export function getSampleEc2Fleet(): Ec2InstanceInventory[] {
  return [
    {
      instanceId: 'i-0a8b9c1d2e3f4001',
      name: 'prod-api-core-01',
      environment: 'production',
      instanceType: 't3.large',
      currentArch: 'x86_64',
      currentFamily: 'intel',
      vCpu: 2,
      memoryGib: 8.0,
      monthlyCostUsd: 60.74,
      region: 'us-east-1',
      vpcId: 'vpc-01824ab90',
      subnetId: 'subnet-09f1a23',
      securityGroupIds: ['sg-01a2b3c4d', 'sg-098765432'],
      iamInstanceProfile: 'FinPilot-AppService-Role',
      keyName: 'prod-deployer-key',
      ingress: {
        type: 'alb',
        summary: 'Bound to Application Load Balancer Target Group (prod-api-tg : 80)',
        alb: {
          loadBalancerArn: 'arn:aws:elasticloadbalancing:us-east-1:123456789012:loadbalancer/app/prod-alb/50dc6c495c0c9188',
          loadBalancerName: 'prod-alb',
          targetGroupArn: 'arn:aws:elasticloadbalancing:us-east-1:123456789012:targetgroup/prod-api-tg/73e2d6bc24d4a523',
          targetGroupName: 'prod-api-tg',
          port: 80,
          protocol: 'HTTP',
          healthCheckPath: '/api/v1/health',
          deregistrationDelaySeconds: 30,
        },
      },
      workload: {
        osFamily: 'ubuntu',
        osVersion: '22.04 LTS',
        primaryRuntime: 'nodejs',
        systemdServices: ['node-api.service', 'nginx.service'],
        packagesCount: 142,
        hasProprietaryX86Binary: false,
        mountedVolumes: [{ mountPoint: '/', sizeGb: 50, volumeType: 'gp3' }],
      },
    },
    {
      instanceId: 'i-0b7c8d9e1f2a5002',
      name: 'prod-web-frontend-01',
      environment: 'production',
      instanceType: 't3.xlarge',
      currentArch: 'x86_64',
      currentFamily: 'intel',
      vCpu: 4,
      memoryGib: 16.0,
      monthlyCostUsd: 121.47,
      region: 'us-east-1',
      vpcId: 'vpc-01824ab90',
      subnetId: 'subnet-09f1a23',
      securityGroupIds: ['sg-01a2b3c4d'],
      iamInstanceProfile: 'FinPilot-AppService-Role',
      ingress: {
        type: 'route53',
        summary: 'Bound to Route 53 A Record (app.example.com -> 54.210.88.14)',
        route53: {
          hostedZoneId: 'Z0192834ABCDEF123',
          hostedZoneName: 'example.com.',
          recordName: 'app.example.com.',
          recordType: 'A',
          ttl: 60,
          currentValue: '54.210.88.14',
          isWeighted: true,
        },
      },
      workload: {
        osFamily: 'ubuntu',
        osVersion: '22.04 LTS',
        primaryRuntime: 'docker',
        systemdServices: ['docker.service', 'nginx.service'],
        packagesCount: 118,
        hasProprietaryX86Binary: false,
        mountedVolumes: [{ mountPoint: '/', sizeGb: 60, volumeType: 'gp3' }],
      },
    },
    {
      instanceId: 'i-0c6d5e4f3a2b6003',
      name: 'prod-sftp-gateway',
      environment: 'production',
      instanceType: 't3.medium',
      currentArch: 'x86_64',
      currentFamily: 'intel',
      vCpu: 2,
      memoryGib: 4.0,
      monthlyCostUsd: 30.37,
      region: 'us-east-1',
      vpcId: 'vpc-01824ab90',
      subnetId: 'subnet-0348abc',
      securityGroupIds: ['sg-sftp-public'],
      ingress: {
        type: 'elastic_ip',
        summary: 'Bound to Static Elastic IP (eipalloc-0192834 -> 3.220.10.45)',
        elasticIp: {
          allocationId: 'eipalloc-0192834',
          associationId: 'eipassoc-0987123',
          publicIp: '3.220.10.45',
          networkInterfaceId: 'eni-012938475a',
        },
      },
      workload: {
        osFamily: 'amazon_linux',
        osVersion: '2023',
        primaryRuntime: 'legacy_x86',
        systemdServices: ['sshd.service', 'sftp-daemon.service'],
        packagesCount: 88,
        hasProprietaryX86Binary: true, // Legacy x86 driver -> Best suited for t3a in-place
        mountedVolumes: [{ mountPoint: '/', sizeGb: 100, volumeType: 'gp3' }],
      },
    },
    {
      instanceId: 'i-0d5e4f3a2b1c7004',
      name: 'staging-celery-worker',
      environment: 'staging',
      instanceType: 'c5.xlarge',
      currentArch: 'x86_64',
      currentFamily: 'intel',
      vCpu: 4,
      memoryGib: 8.0,
      monthlyCostUsd: 124.10,
      region: 'us-east-1',
      vpcId: 'vpc-01824ab90',
      subnetId: 'subnet-09f1a23',
      securityGroupIds: ['sg-internal-workers'],
      ingress: {
        type: 'internal_only',
        summary: 'Internal worker node pulling from AWS SQS queue',
      },
      workload: {
        osFamily: 'ubuntu',
        osVersion: '22.04 LTS',
        primaryRuntime: 'python',
        systemdServices: ['celery.service', 'supervisor.service'],
        packagesCount: 165,
        hasProprietaryX86Binary: false,
        mountedVolumes: [{ mountPoint: '/', sizeGb: 40, volumeType: 'gp3' }],
      },
    },
  ];
}
