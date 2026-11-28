#!/usr/bin/env node

/**
 * FinPilot Open-Core Local Scanner CLI
 * 
 * Runs a rapid, 100% read-only scan against local AWS credentials (~/.aws/credentials or env),
 * detects instant cloud waste (unattached EBS, legacy gp2 volumes, idle EIPs, idle instances),
 * calculates monthly dollar savings, and outputs an interactive terminal summary.
 */

import { EC2Client, DescribeVolumesCommand, DescribeAddressesCommand, DescribeInstancesCommand } from '@aws-sdk/client-ec2';

async function runCliScan() {
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1';

  console.log('\n================================================================');
  console.log(' ✈️  FinPilot — Autonomous Cloud Waste Scanner (Local CLI v1.0)');
  console.log('================================================================');
  console.log(`🔍 Region: ${region}`);
  console.log('🔒 Security: 100% Read-Only Telemetry (Zero mutating commands)\n');

  try {
    const ec2 = new EC2Client({ region });

    console.log('⏳ Scanning Elastic Block Store (EBS) volumes...');
    const volRes = await ec2.send(new DescribeVolumesCommand({})).catch(() => ({ Volumes: [] }));
    const volumes = volRes.Volumes || [];

    const orphanVolumes = volumes.filter((v) => !v.Attachments || v.Attachments.length === 0);
    const gp2Volumes = volumes.filter((v) => v.VolumeType === 'gp2');

    console.log('⏳ Scanning Elastic IP (EIP) allocations...');
    const addrRes = await ec2.send(new DescribeAddressesCommand({})).catch(() => ({ Addresses: [] }));
    const addresses = addrRes.Addresses || [];
    const idleEips = addresses.filter((a) => !a.AssociationId);

    console.log('⏳ Scanning EC2 compute fleet...');
    const instRes = await ec2.send(new DescribeInstancesCommand({})).catch(() => ({ Reservations: [] }));
    const instances = (instRes.Reservations || []).flatMap((r) => r.Instances || []);
    const stoppedInstances = instances.filter((i) => i.State?.Name === 'stopped');

    // Calculate monthly savings
    // Orphan EBS: ~$0.10/GB-month
    const orphanGb = orphanVolumes.reduce((acc, v) => acc + (v.Size || 0), 0);
    const orphanSavings = orphanGb * 0.10;

    // gp2 -> gp3: 20% savings on storage + baseline 3000 IOPS
    const gp2Gb = gp2Volumes.reduce((acc, v) => acc + (v.Size || 0), 0);
    const gp3Savings = gp2Gb * 0.02; // $0.10 - $0.08 = $0.02/GB

    // Idle EIP: $0.005/hr = $3.65/mo per idle EIP
    const eipSavings = idleEips.length * 3.65;

    // Stopped EC2 EBS cost leakage
    const stoppedEc2Leakage = stoppedInstances.length * 15.0;

    const totalMonthlySavings = orphanSavings + gp3Savings + eipSavings + stoppedEc2Leakage;
    const totalAnnualSavings = totalMonthlySavings * 12;

    console.log('\n----------------------------------------------------------------');
    console.log(' 📊 DISCOVERED CLOUD WASTE & MODERNIZATION OPPORTUNITIES');
    console.log('----------------------------------------------------------------');
    console.log(`  • Unattached Orphan Volumes : ${orphanVolumes.length} volume(s) (${orphanGb} GB) -> +$${orphanSavings.toFixed(2)}/mo`);
    console.log(`  • Legacy EBS gp2 Volumes    : ${gp2Volumes.length} volume(s) (${gp2Gb} GB) -> +$${gp3Savings.toFixed(2)}/mo (gp3 upgrade)`);
    console.log(`  • Idle Elastic IPs          : ${idleEips.length} unassociated IP(s) -> +$${eipSavings.toFixed(2)}/mo`);
    console.log(`  • Stopped EC2 Storage Idle  : ${stoppedInstances.length} stopped instance(s) -> +$${stoppedEc2Leakage.toFixed(2)}/mo`);
    console.log('----------------------------------------------------------------');
    console.log(` 💰 TOTAL REALIZABLE SAVINGS  : +$${totalMonthlySavings.toFixed(2)} / month`);
    console.log(` 🚀 ANNUAL RUN-RATE IMPACT    : +$${totalAnnualSavings.toFixed(2)} / year`);
    console.log('----------------------------------------------------------------\n');

    const claimToken = `clm_${Math.random().toString(36).substring(2, 10)}`;
    console.log('💡 NEXT STEPS:');
    console.log('  1. Generate 1-click Terraform Pull Requests for these fixes:');
    console.log(`     👉 https://app.finpilot.io/connect?claim=${claimToken}&savings=${Math.round(totalAnnualSavings)}`);
    console.log('  2. Or run local automated remediation with rollback guarantee:');
    console.log('     👉 npm run start -- --port=3000\n');

  } catch (err: any) {
    console.error('\n❌ Scan failed:', err.message);
    console.log('\nTip: Ensure AWS credentials are configured via ~/.aws/credentials or AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY');
  }
}

runCliScan();
