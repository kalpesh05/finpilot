#!/usr/bin/env node

/**
 * FinPilot CLI — Autonomous Cloud Waste Scanner & Instant FinOps Optimizer
 * 
 * 100% Read-Only, Zero-Credential-Storage Local Cloud Auditor.
 * 
 * Usage:
 *   npx finpilot-aws-cli scan [--demo] [--region <region>] [--json] [--profile <profile>] [--app-url <url>] [--no-links]
 *   npx finpilot-aws-cli evaluate --plan <plan.json> [--budget <max_usd>]
 *   npx finpilot-aws-cli version
 */

const fs = require('fs');
const path = require('path');

const VERSION = '1.0.4';

// ANSI color helpers
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
};

function parseArgs(args) {
  const options = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        options[key] = next;
        i++;
      } else {
        options[key] = true;
      }
    } else {
      options._.push(arg);
    }
  }
  return options;
}

function printHelp() {
  console.log(`
${c.bold}${c.cyan}✈️  FinPilot CLI${c.reset} — Autonomous Cloud Waste Scanner (v${VERSION})

${c.bold}USAGE:${c.reset}
  $ ${c.green}npx finpilot-aws-cli${c.reset} [command] [options]

${c.bold}COMMANDS:${c.reset}
  ${c.yellow}scan${c.reset}               Scan AWS account for orphaned disks, gp2 volumes, idle EIPs, and stopped servers (default)
  ${c.yellow}evaluate${c.reset}           Analyze a Terraform plan JSON for cost deltas & budget gatekeeping
  ${c.yellow}version${c.reset}            Display current CLI version
  ${c.yellow}help${c.reset}               Show this help message

${c.bold}OPTIONS:${c.reset}
  ${c.dim}--demo${c.reset}              Run offline with sample AWS data (no AWS credentials needed)
  ${c.dim}--region <region>${c.reset}   Target AWS region (default: AWS_REGION or us-east-1)
  ${c.dim}--profile <name>${c.reset}    AWS credential profile to use
  ${c.dim}--endpoint <url>${c.reset}    Optional custom AWS endpoint URL
  ${c.dim}--app-url <url>${c.reset}     FinPilot web app URL for optional UI links (default: https://finpilot-blush.vercel.app)
  ${c.dim}--no-links${c.reset}          Omit web app links from terminal output
  ${c.dim}--json${c.reset}              Output raw JSON instead of styled terminal UI
  ${c.dim}--plan <path>${c.reset}       Path to terraform plan JSON file (for evaluate)
  ${c.dim}--budget <usd>${c.reset}      Max allowable monthly cost delta before failure (for evaluate)

${c.bold}EXAMPLES:${c.reset}
  $ npx finpilot-aws-cli scan --demo
  $ npx finpilot-aws-cli scan
  $ npx finpilot-aws-cli scan --region eu-west-1 --json
  $ npx finpilot-aws-cli evaluate --plan tfplan.json --budget 200
`);
}

function getDemoData() {
  const fourMonthsAgo = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000);
  return {
    volumes: [
      { VolumeId: 'vol-0a1b2c3d4e5f00001', Size: 150, VolumeType: 'gp2', Attachments: [] },
      { VolumeId: 'vol-0a1b2c3d4e5f00002', Size: 200, VolumeType: 'gp2', Attachments: [{ InstanceId: 'i-0demo000000000001' }] },
      { VolumeId: 'vol-0a1b2c3d4e5f00003', Size: 300, VolumeType: 'gp3', Attachments: [{ InstanceId: 'i-0demo000000000002' }] },
    ],
    addresses: [
      { AllocationId: 'eipalloc-0demo000000000001', AssociationId: null },
      { AllocationId: 'eipalloc-0demo000000000002', AssociationId: null },
    ],
    instances: [
      { InstanceId: 'i-0demo000000000001', State: { Name: 'running' } },
      { InstanceId: 'i-0demo000000000002', State: { Name: 'stopped' } },
    ],
    snapshots: [
      { SnapshotId: 'snap-0demo000000000001', VolumeSize: 500, StartTime: fourMonthsAgo },
      { SnapshotId: 'snap-0demo000000000002', VolumeSize: 250, StartTime: fourMonthsAgo },
    ],
  };
}

async function runScan(opts) {
  const region = opts.region || process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1';
  const isJson = !!opts.json;
  const isDemo = !!opts.demo;
  const showLinks = !opts['no-links'];

  if (opts.profile) {
    process.env.AWS_PROFILE = opts.profile;
  }

  if (!isJson) {
    console.log(`\n${c.bold}${c.cyan}================================================================${c.reset}`);
    console.log(`${c.bold}${c.cyan} ✈️  FinPilot — Autonomous Cloud Waste Scanner (v${VERSION})${c.reset}`);
    console.log(`${c.bold}${c.cyan}================================================================${c.reset}`);
    if (isDemo) {
      console.log(`${c.yellow}🧪 Mode     : DEMO (Offline sample AWS data — no credentials used)${c.reset}`);
    }
    console.log(`${c.dim}🔍 Region   :${c.reset} ${region}`);
    console.log(`${c.dim}🔒 Security :${c.reset} ${c.green}100% Read-Only Telemetry (Zero mutating commands)${c.reset}\n`);
    console.log(`${c.dim}⏳ Auditing AWS compute, storage, snapshots, and networking layers...${c.reset}`);
  }

  try {
    let volumes = [];
    let addresses = [];
    let instances = [];
    let snapshots = [];

    if (isDemo) {
      const demo = getDemoData();
      volumes = demo.volumes;
      addresses = demo.addresses;
      instances = demo.instances;
      snapshots = demo.snapshots;
    } else {
      const {
        EC2Client,
        DescribeVolumesCommand,
        DescribeAddressesCommand,
        DescribeInstancesCommand,
        DescribeSnapshotsCommand,
      } = require('@aws-sdk/client-ec2');
      const clientConfig = { region };
      if (opts.endpoint) {
        clientConfig.endpoint = opts.endpoint;
      }
      const ec2Client = new EC2Client(clientConfig);

      const [volRes, addrRes, instRes, snapRes] = await Promise.all([
        ec2Client.send(new DescribeVolumesCommand({})),
        ec2Client.send(new DescribeAddressesCommand({})),
        ec2Client.send(new DescribeInstancesCommand({})),
        ec2Client.send(new DescribeSnapshotsCommand({ OwnerIds: ['self'] })),
      ]);

      volumes = volRes.Volumes || [];
      addresses = addrRes.Addresses || [];
      instances = (instRes.Reservations || []).flatMap((r) => r.Instances || []);
      snapshots = snapRes.Snapshots || [];
    }

    const orphanVolumes = volumes.filter((v) => !v.Attachments || v.Attachments.length === 0);
    const gp2Volumes = volumes.filter((v) => v.VolumeType === 'gp2');
    const idleEips = addresses.filter((a) => !a.AssociationId);
    const stoppedInstances = instances.filter((i) => i.State && i.State.Name === 'stopped');

    const ninetyDaysAgoMs = Date.now() - 90 * 24 * 60 * 60 * 1000;
    const oldSnapshots = snapshots.filter((s) => s.StartTime && new Date(s.StartTime).getTime() < ninetyDaysAgoMs);

    // Financial estimations
    // Orphan EBS: ~$0.10/GB-month
    const orphanGb = orphanVolumes.reduce((acc, v) => acc + (v.Size || 0), 0);
    const orphanSavings = Math.round(orphanGb * 0.10 * 100) / 100;

    // gp2 -> gp3: $0.02/GB-month ($0.10 - $0.08)
    const gp2Gb = gp2Volumes.reduce((acc, v) => acc + (v.Size || 0), 0);
    const gp3Savings = Math.round(gp2Gb * 0.02 * 100) / 100;

    // Idle EIP: $0.005/hr = $3.65/mo per idle EIP
    const eipSavings = Math.round(idleEips.length * 3.65 * 100) / 100;

    // Stopped EC2 attached EBS storage cost (~$0.08/GB-month)
    const stoppedIds = new Set(stoppedInstances.map((i) => i.InstanceId));
    const stoppedEbsVolumes = volumes.filter(
      (v) => v.Attachments && v.Attachments.some((a) => stoppedIds.has(a.InstanceId))
    );
    const stoppedEbsGb = stoppedEbsVolumes.reduce((acc, v) => acc + (v.Size || 0), 0);
    const stoppedEc2Leakage = Math.round(stoppedEbsGb * 0.08 * 100) / 100;

    // Old EBS Snapshots (>90 days): ~$0.05/GB-month
    const oldSnapshotGb = oldSnapshots.reduce((acc, s) => acc + (s.VolumeSize || 0), 0);
    const oldSnapshotSavings = Math.round(oldSnapshotGb * 0.05 * 100) / 100;

    const totalMonthlySavings =
      Math.round((orphanSavings + gp3Savings + eipSavings + stoppedEc2Leakage + oldSnapshotSavings) * 100) / 100;
    const totalAnnualSavings = Math.round(totalMonthlySavings * 12 * 100) / 100;

    const appBaseUrl = (opts['app-url'] || process.env.FINPILOT_APP_URL || 'https://finpilot-blush.vercel.app').replace(/\/+$/, '');
    const claimToken = `clm_${Math.random().toString(36).substring(2, 10)}`;
    const claimUrl = `${appBaseUrl}/connect?claim=${claimToken}&savings=${Math.round(totalAnnualSavings)}&region=${region}`;

    if (isJson) {
      console.log(JSON.stringify({
        version: VERSION,
        demo: isDemo,
        region,
        scannedAt: new Date().toISOString(),
        summary: {
          totalMonthlySavingsUsd: totalMonthlySavings,
          totalAnnualSavingsUsd: totalAnnualSavings,
          ...(showLinks ? { claimUrl } : {}),
        },
        findings: {
          orphanEbsVolumes: {
            count: orphanVolumes.length,
            totalGb: orphanGb,
            monthlySavingsUsd: orphanSavings,
            resourceIds: orphanVolumes.map((v) => v.VolumeId),
          },
          legacyGp2Volumes: {
            count: gp2Volumes.length,
            totalGb: gp2Gb,
            monthlySavingsUsd: gp3Savings,
            resourceIds: gp2Volumes.map((v) => v.VolumeId),
          },
          idleElasticIps: {
            count: idleEips.length,
            monthlySavingsUsd: eipSavings,
            allocationIds: idleEips.map((a) => a.AllocationId),
          },
          stoppedInstances: {
            count: stoppedInstances.length,
            attachedEbsGb: stoppedEbsGb,
            monthlySavingsUsd: stoppedEc2Leakage,
            instanceIds: stoppedInstances.map((i) => i.InstanceId),
          },
          oldEbsSnapshots: {
            count: oldSnapshots.length,
            totalGb: oldSnapshotGb,
            monthlySavingsUsd: oldSnapshotSavings,
            snapshotIds: oldSnapshots.map((s) => s.SnapshotId),
          },
        },
      }, null, 2));
      return;
    }

    const formatIds = (ids) => {
      if (!ids || ids.length === 0) return '';
      const preview = ids.slice(0, 5).join(', ');
      return ids.length > 5 ? `${preview}, +${ids.length - 5} more` : preview;
    };

    console.log(`\n${c.bold}----------------------------------------------------------------${c.reset}`);
    console.log(` ${c.bold}📊 DISCOVERED CLOUD WASTE & MODERNIZATION OPPORTUNITIES${c.reset}`);
    console.log(`${c.bold}----------------------------------------------------------------${c.reset}`);
    console.log(`  • Unattached Orphan Volumes : ${c.bold}${orphanVolumes.length}${c.reset} volume(s) (${orphanGb} GB)  ${c.green}+$${orphanSavings.toFixed(2)}/mo${c.reset}`);
    if (orphanVolumes.length > 0) console.log(`    ${c.dim}IDs: ${formatIds(orphanVolumes.map((v) => v.VolumeId))}${c.reset}`);
    console.log(`  • Legacy EBS gp2 Volumes    : ${c.bold}${gp2Volumes.length}${c.reset} volume(s) (${gp2Gb} GB)  ${c.green}+$${gp3Savings.toFixed(2)}/mo${c.reset} (gp3 upgrade)`);
    if (gp2Volumes.length > 0) console.log(`    ${c.dim}IDs: ${formatIds(gp2Volumes.map((v) => v.VolumeId))}${c.reset}`);
    console.log(`  • Idle Elastic IPs          : ${c.bold}${idleEips.length}${c.reset} unassociated IP(s)       ${c.green}+$${eipSavings.toFixed(2)}/mo${c.reset}`);
    if (idleEips.length > 0) console.log(`    ${c.dim}IDs: ${formatIds(idleEips.map((a) => a.AllocationId))}${c.reset}`);
    console.log(`  • Stopped EC2 Storage Idle  : ${c.bold}${stoppedInstances.length}${c.reset} instance(s) (${stoppedEbsGb} GB EBS) ${c.green}+$${stoppedEc2Leakage.toFixed(2)}/mo${c.reset}`);
    if (stoppedInstances.length > 0) console.log(`    ${c.dim}IDs: ${formatIds(stoppedInstances.map((i) => i.InstanceId))}${c.reset}`);
    console.log(`  • Old EBS Snapshots (>90d)  : ${c.bold}${oldSnapshots.length}${c.reset} snapshot(s) (${oldSnapshotGb} GB) ${c.green}+$${oldSnapshotSavings.toFixed(2)}/mo${c.reset}`);
    if (oldSnapshots.length > 0) console.log(`    ${c.dim}IDs: ${formatIds(oldSnapshots.map((s) => s.SnapshotId))}${c.reset}`);
    console.log(`----------------------------------------------------------------`);
    console.log(` ${c.bold}💰 TOTAL REALIZABLE SAVINGS  : ${c.green}${c.bold}+$${totalMonthlySavings.toFixed(2)} / month${c.reset}`);
    console.log(` ${c.bold}🚀 ANNUAL RUN-RATE IMPACT    : ${c.green}${c.bold}+$${totalAnnualSavings.toFixed(2)} / year${c.reset}`);
    console.log(`----------------------------------------------------------------\n`);

    if (showLinks) {
      console.log(`${c.bold}💡 NEXT STEPS (100% Free & Open-Source):${c.reset}`);
      console.log(`  • Explore in FinPilot Web UI (or self-host via Docker):`);
      console.log(`    ${c.cyan}${claimUrl}${c.reset}`);
      console.log(`  • ${c.dim}Tip: Pass --no-links to omit this URL in CI/terminal logs.${c.reset}\n`);
    }

  } catch (err) {
    if (isJson) {
      console.error(JSON.stringify({ error: err.message }));
      process.exit(1);
    }
    console.error(`\n${c.red}❌ Scan failed:${c.reset} ${err.message}`);
    console.log(`\n${c.dim}Tip: Verify your AWS credentials via ~/.aws/credentials, AWS_PROFILE, or AWS_ACCESS_KEY_ID.${c.reset}\n`);
    process.exit(1);
  }
}

async function runEvaluate(opts) {
  const planPath = opts.plan;
  const budgetLimit = opts.budget ? parseFloat(opts.budget) : 200;

  if (!planPath) {
    console.error(`${c.red}Error:${c.reset} --plan <path> is required for evaluate command.`);
    process.exit(1);
  }

  if (!fs.existsSync(planPath)) {
    console.error(`${c.red}Error:${c.reset} Plan file not found: ${planPath}`);
    process.exit(1);
  }

  let planData;
  try {
    const raw = fs.readFileSync(planPath, 'utf8');
    planData = JSON.parse(raw);
  } catch (err) {
    console.error(`${c.red}Error:${c.reset} Invalid JSON in plan file: ${err.message}`);
    process.exit(1);
  }

  const resourceChanges = planData.resource_changes || [];
  let createdCount = 0;
  let deletedCount = 0;
  let updatedCount = 0;
  let deltaUsd = 0;

  for (const rc of resourceChanges) {
    const actions = rc.change ? rc.change.actions : [];
    if (actions.includes('create')) {
      createdCount++;
      deltaUsd += estimateCost(rc.type, rc.change && rc.change.after);
    } else if (actions.includes('delete')) {
      deletedCount++;
      deltaUsd -= estimateCost(rc.type, rc.change && rc.change.before);
    } else if (actions.includes('update')) {
      updatedCount++;
    }
  }

  const passed = deltaUsd <= budgetLimit;
  const icon = passed ? '✅' : '🛑';
  const deltaColor = deltaUsd > 0 ? c.yellow : c.green;

  console.log(`\n${c.bold}================================================================${c.reset}`);
  console.log(`${c.bold} ✈️  FinPilot CI/CD Cost Guard — Terraform Plan Evaluation${c.reset}`);
  console.log(`${c.bold}================================================================${c.reset}`);
  console.log(`  Resources Created : ${c.bold}${createdCount}${c.reset}`);
  console.log(`  Resources Updated : ${c.bold}${updatedCount}${c.reset}`);
  console.log(`  Resources Deleted : ${c.bold}${deletedCount}${c.reset}`);
  console.log(`  Monthly Delta     : ${deltaColor}${c.bold}${deltaUsd >= 0 ? '+' : ''}$${deltaUsd.toFixed(2)}/mo${c.reset}`);
  console.log(`  Budget Ceiling    : $${budgetLimit.toFixed(2)}/mo`);
  console.log(`  Status            : ${passed ? c.green + 'PASSED' : c.red + 'BLOCKED (Exceeds Policy)'}${c.reset}`);
  console.log(`================================================================\n`);

  if (!passed) {
    console.error(`${c.red}${icon} FinOps Policy Gate Failed:${c.reset} PR increases monthly cloud spend by $${deltaUsd.toFixed(2)}/mo, exceeding the $${budgetLimit.toFixed(2)}/mo team limit.`);
    process.exit(1);
  }
}

function estimateCost(type, spec) {
  if (!spec) return 0;
  if (type === 'aws_instance') {
    return 730 * 0.05; // ~$36.50/mo baseline
  }
  if (type === 'aws_ebs_volume') {
    const size = spec.size || 50;
    return size * 0.08;
  }
  if (type === 'aws_nat_gateway') {
    return 32.85;
  }
  return 10.0;
}

// Main CLI dispatch
async function main() {
  const args = process.argv.slice(2);
  const opts = parseArgs(args);
  const command = opts._[0] || 'scan';

  if (opts.help || command === 'help' || args.includes('-h') || args.includes('--help')) {
    printHelp();
    return;
  }

  if (opts.version || command === 'version' || args.includes('-v') || args.includes('--version')) {
    console.log(`v${VERSION}`);
    return;
  }

  switch (command) {
    case 'scan':
      await runScan(opts);
      break;
    case 'evaluate':
      await runEvaluate(opts);
      break;
    default:
      console.error(`${c.red}Unknown command:${c.reset} ${command}`);
      printHelp();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(`Unexpected CLI Error: ${err.message}`);
  process.exit(1);
});
