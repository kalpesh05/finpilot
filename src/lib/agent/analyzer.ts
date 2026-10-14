export interface ServerTelemetryPayload {
  token: string;
  hostname: string;
  os: string;
  kernel: string;
  uptimeSeconds: number;
  publicIp?: string;
  provider?: string;
  monthlyCostEstimatedUsd?: number;
  cpu: {
    cores: number;
    usagePercent: number;
    loadAvg1m: number;
    loadAvg5m: number;
    loadAvg15m: number;
  };
  memory: {
    totalMb: number;
    usedMb: number;
    freeMb: number;
    usagePercent: number;
  };
  disk: {
    totalGb: number;
    usedGb: number;
    freeGb: number;
    usagePercent: number;
  };
  topProcesses?: Array<{
    pid: number;
    name: string;
    cpuPercent: number;
    memoryMb: number;
  }>;
}

export interface ServerWasteAnalysis {
  hostname: string;
  publicIp?: string;
  provider: string;
  currentEstimatedMonthlyCostUsd: number;
  isZombieServer: boolean;
  isOverprovisioned: boolean;
  cpuUsagePct: number;
  memoryUsagePct: number;
  diskUsagePct: number;
  recommendedAction: string;
  recommendedTarget: string;
  recommendedMonthlyCostUsd: number;
  projectedMonthlySavingsUsd: number;
  savingsPercentage: number;
  plainEnglishReason: string;
  remediationSnippet: string;
}

// In-memory registry of connected non-AWS servers (persists across API calls during runtime)
let registeredServers: Map<string, ServerTelemetryPayload> = new Map();

// Seed initial sample servers so the UI is immediately demonstrative on first view
function seedDefaultServers() {
  if (registeredServers.size === 0) {
    registeredServers.set('hetzner-qa-cluster-01', {
      token: 'demo_token',
      hostname: 'hetzner-qa-cluster-01',
      os: 'Ubuntu 24.04 LTS (x86_64)',
      kernel: '6.8.0-31-generic',
      uptimeSeconds: 864000,
      publicIp: '159.69.142.10',
      provider: 'Hetzner Cloud',
      monthlyCostEstimatedUsd: 68.0,
      cpu: { cores: 4, usagePercent: 3.2, loadAvg1m: 0.15, loadAvg5m: 0.12, loadAvg15m: 0.08 },
      memory: { totalMb: 16384, usedMb: 1840, freeMb: 14544, usagePercent: 11.2 },
      disk: { totalGb: 160, usedGb: 22, freeGb: 138, usagePercent: 13.7 },
      topProcesses: [
        { pid: 1042, name: 'dockerd', cpuPercent: 1.1, memoryMb: 420 },
        { pid: 1489, name: 'redis-server', cpuPercent: 0.4, memoryMb: 95 },
      ],
    });

    registeredServers.set('do-staging-api-nyc', {
      token: 'demo_token',
      hostname: 'do-staging-api-nyc',
      os: 'Debian 12 Bookworm',
      kernel: '6.1.0-21-amd64',
      uptimeSeconds: 1240000,
      publicIp: '165.227.88.42',
      provider: 'DigitalOcean Droplet',
      monthlyCostEstimatedUsd: 96.0,
      cpu: { cores: 8, usagePercent: 1.4, loadAvg1m: 0.08, loadAvg5m: 0.05, loadAvg15m: 0.02 },
      memory: { totalMb: 32768, usedMb: 2450, freeMb: 30318, usagePercent: 7.5 },
      disk: { totalGb: 240, usedGb: 34, freeGb: 206, usagePercent: 14.1 },
      topProcesses: [
        { pid: 812, name: 'nginx', cpuPercent: 0.2, memoryMb: 110 },
        { pid: 940, name: 'node', cpuPercent: 0.8, memoryMb: 380 },
      ],
    });
  }
}

seedDefaultServers();

export function recordServerTelemetry(payload: ServerTelemetryPayload) {
  registeredServers.set(payload.hostname, payload);
}

export function getRegisteredServers(): ServerTelemetryPayload[] {
  return Array.from(registeredServers.values());
}

/**
 * Analyzes telemetry and generates surgical right-sizing and waste remediation recommendations
 */
export function analyzeServerWaste(server: ServerTelemetryPayload): ServerWasteAnalysis {
  const currentCost = server.monthlyCostEstimatedUsd || 75.0;
  const isZombie = server.cpu.usagePercent < 2.0 && server.memory.usagePercent < 10.0;
  const isOverprovisioned = server.memory.usagePercent < 25.0 && server.cpu.usagePercent < 15.0;

  let recommendedAction = 'Maintain current sizing';
  let recommendedTarget = server.provider || 'Current Provider';
  let recommendedCost = currentCost;
  let plainEnglish = 'Server resources are appropriately matched to active load.';
  let remediationSnippet = '# No optimization needed at current utilization.';

  if (isZombie) {
    recommendedAction = 'Terminate or Schedule Nightly Auto-Sleep';
    recommendedTarget = 'Decommission Zombie Node';
    recommendedCost = 0;
    plainEnglish = `This node is idling at ${server.cpu.usagePercent}% CPU and ${server.memory.usagePercent}% RAM. It has no meaningful active workload. Terminating it saves 100% of the cost.`;
    remediationSnippet = `# Backup configs and terminate node to save $${currentCost}/mo immediately`;
  } else if (isOverprovisioned) {
    recommendedAction = 'Downsize to Lightweight Spec or Hetzner VPS';
    if (server.memory.usedMb <= 2867) {
      recommendedTarget = 'Hetzner CPX21 (3 vCPU, 4GB RAM) or AWS Lightsail';
      recommendedCost = 14.50;
    } else {
      const targetRamGb = Math.max(8, Math.ceil((server.memory.usedMb / 0.6) / 1024));
      const targetVcpu = Math.max(4, Math.ceil(targetRamGb / 2));
      recommendedTarget = `Right-sized VPS (${targetVcpu} vCPU, ${targetRamGb}GB RAM)`;
      recommendedCost = Math.min(currentCost * 0.25, Math.max(24.50, targetRamGb * 2.5));
    }
    plainEnglish = `Allocated ${server.memory.totalMb / 1024} GB RAM, but workload only consumes ${(server.memory.usedMb / 1024).toFixed(1)} GB (${server.memory.usagePercent}%). Downsizing preserves identical performance while cutting spend by ${(100 - (recommendedCost / currentCost * 100)).toFixed(0)}%.`;
    remediationSnippet = `# Downsize VPS tier to match actual baseline of ${Math.ceil((server.memory.usedMb / 0.6) / 1024)}GB RAM`;
  }

  const monthlySavings = Math.max(currentCost - recommendedCost, 0);
  const savingsPct = currentCost > 0 ? Math.round((monthlySavings / currentCost) * 100) : 0;

  return {
    hostname: server.hostname,
    publicIp: server.publicIp,
    provider: server.provider || 'Bare Metal / VPS',
    currentEstimatedMonthlyCostUsd: Math.round(currentCost * 100) / 100,
    isZombieServer: isZombie,
    isOverprovisioned,
    cpuUsagePct: Math.round(server.cpu.usagePercent * 10) / 10,
    memoryUsagePct: Math.round(server.memory.usagePercent * 10) / 10,
    diskUsagePct: Math.round(server.disk.usagePercent * 10) / 10,
    recommendedAction,
    recommendedTarget,
    recommendedMonthlyCostUsd: Math.round(recommendedCost * 100) / 100,
    projectedMonthlySavingsUsd: Math.round(monthlySavings * 100) / 100,
    savingsPercentage: savingsPct,
    plainEnglishReason: plainEnglish,
    remediationSnippet,
  };
}

export function getFleetWasteSummary() {
  const servers = getRegisteredServers();
  const analyses = servers.map(analyzeServerWaste);

  const totalCurrentMonthlyCost = analyses.reduce((sum, a) => sum + a.currentEstimatedMonthlyCostUsd, 0);
  const totalProjectedSavings = analyses.reduce((sum, a) => sum + a.projectedMonthlySavingsUsd, 0);
  const zombieCount = analyses.filter((a) => a.isZombieServer).length;
  const overprovisionedCount = analyses.filter((a) => a.isOverprovisioned).length;

  return {
    totalServersConnected: servers.length,
    zombieCount,
    overprovisionedCount,
    totalCurrentMonthlyCost: Math.round(totalCurrentMonthlyCost * 100) / 100,
    totalProjectedSavingsMonthly: Math.round(totalProjectedSavings * 100) / 100,
    totalProjectedSavingsAnnual: Math.round(totalProjectedSavings * 12 * 100) / 100,
    servers: analyses,
  };
}
