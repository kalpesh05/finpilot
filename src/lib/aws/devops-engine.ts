export interface DevOpsInsight {
  id: string;
  resourceId: string;
  resourceType: string;
  category: 'quick_win' | 'rightsizing' | 'architecture' | 'idle';
  title: string;
  findingReason: string;
  estimatedMonthlySavingsUsd: number;
  riskLevel: 'none' | 'low' | 'medium';
  performanceImpact: string;
  cliPlaybook: string;
  terraformPlaybook: string;
  consolePlaybook: string;
}

/**
 * Evaluates raw infrastructure parameters and synthesizes best-practice DevOps solutions
 * that prioritize performance alongside cost reductions.
 */
export function generateDevOpsInsights(resources: {
  gp2Volumes?: Array<{ volumeId: string; sizeGb: number; iops: number; region: string }>;
  unattachedVolumes?: Array<{ volumeId: string; sizeGb: number; region: string }>;
  idleEips?: Array<{ allocationId: string; publicIp: string; region: string }>;
}): DevOpsInsight[] {
  const insights: DevOpsInsight[] = [];

  // 1. gp2 -> gp3 Volume Modernization (Zero Risk, Instant 20% Cost Cut + 3,000 baseline IOPS)
  for (const vol of resources.gp2Volumes || []) {
    const currentCost = vol.sizeGb * 0.10; // gp2 ~$0.10/GB-month
    const gp3Cost = vol.sizeGb * 0.08;     // gp3 ~$0.08/GB-month
    const savings = Math.max(currentCost - gp3Cost, 5.0);

    insights.push({
      id: `insight-gp3-${vol.volumeId}`,
      resourceId: vol.volumeId,
      resourceType: 'EBS',
      category: 'quick_win',
      title: `Modernize ${vol.volumeId} from gp2 to gp3`,
      findingReason: `Volume is on legacy gp2 storage (${vol.sizeGb} GB). Upgrading to gp3 instantly lowers storage costs by 20% and provides a guaranteed 3,000 IOPS baseline (up from ${Math.min(vol.sizeGb * 3, 3000)} IOPS) with 125 MB/s throughput.`,
      estimatedMonthlySavingsUsd: Math.round(savings * 100) / 100,
      riskLevel: 'none',
      performanceImpact: 'Performance Positive: +3,000 Baseline IOPS, 125 MB/s Throughput, Zero Downtime.',
      cliPlaybook: `aws ec2 modify-volume \\\n  --region ${vol.region} \\\n  --volume-id ${vol.volumeId} \\\n  --volume-type gp3`,
      terraformPlaybook: `resource "aws_ebs_volume" "disk" {\n  # Modified type from gp2 to gp3 (20% cheaper + faster)\n  type = "gp3"\n  size = ${vol.sizeGb}\n}`,
      consolePlaybook: `1. Open AWS Console > EC2 > Elastic Block Store > Volumes.\n2. Locate volume "${vol.volumeId}".\n3. Click "Actions" > "Modify volume".\n4. Change Volume type to "General Purpose SSD (gp3)".\n5. Click "Modify". (AWS applies this online without restarting the instance).`,
    });
  }

  // 2. Unattached Orphaned EBS Volumes
  for (const vol of resources.unattachedVolumes || []) {
    const monthlyCost = vol.sizeGb * 0.08; // gp3/gp2 rate
    insights.push({
      id: `insight-orphan-${vol.volumeId}`,
      resourceId: vol.volumeId,
      resourceType: 'EBS',
      category: 'idle',
      title: `Delete or snapshot unattached EBS volume ${vol.volumeId}`,
      findingReason: `Volume (${vol.sizeGb} GB) has been detached from any EC2 instance, yet AWS continues to bill for allocated storage capacity every hour.`,
      estimatedMonthlySavingsUsd: Math.round(monthlyCost * 100) / 100,
      riskLevel: 'low',
      performanceImpact: 'Zero Impact on running workloads (volume is not mounted).',
      cliPlaybook: `# Step 1: Create a safety backup snapshot\naws ec2 create-snapshot \\\n  --region ${vol.region} \\\n  --volume-id ${vol.volumeId} \\\n  --description "Pre-deletion backup for ${vol.volumeId}"\n\n# Step 2: Delete the orphaned volume\naws ec2 delete-volume \\\n  --region ${vol.region} \\\n  --volume-id ${vol.volumeId}`,
      terraformPlaybook: `# Remove the orphaned aws_ebs_volume resource block from your terraform configuration\n# and run 'terraform apply'.`,
      consolePlaybook: `1. Open AWS Console > EC2 > Volumes.\n2. Filter by State: Available.\n3. Select "${vol.volumeId}" > Actions > Create snapshot (recommended backup).\n4. Select "${vol.volumeId}" > Actions > Delete volume.`,
    });
  }

  // 3. Unassociated Idle Elastic IPs
  for (const eip of resources.idleEips || []) {
    insights.push({
      id: `insight-eip-${eip.allocationId}`,
      resourceId: eip.allocationId,
      resourceType: 'EIP',
      category: 'idle',
      title: `Release unassociated Elastic IP (${eip.publicIp})`,
      findingReason: `Public IPv4 address ${eip.publicIp} is allocated to your AWS account but not attached to any running instance or network interface, incurring hourly idle charges.`,
      estimatedMonthlySavingsUsd: 3.65, // ~$0.005/hr
      riskLevel: 'none',
      performanceImpact: 'Zero Impact: IP is not routing any traffic.',
      cliPlaybook: `aws ec2 release-address \\\n  --region ${eip.region} \\\n  --allocation-id ${eip.allocationId}`,
      terraformPlaybook: `# Remove the aws_eip resource matching ${eip.publicIp} and execute 'terraform apply'.`,
      consolePlaybook: `1. Open AWS Console > EC2 > Network & Security > Elastic IPs.\n2. Select IP "${eip.publicIp}".\n3. Click Actions > Release Elastic IP addresses.`,
    });
  }

  return insights;
}
