export type EcsLaunchType = 'FARGATE' | 'EC2';
export type EcsCpuArch = 'X86_64' | 'ARM64';

export interface EcsTaskDefSpec {
  family: string;
  revision: number;
  cpu: string; // e.g. "2048" = 2 vCPU
  memory: string; // e.g. "8192" = 8 GB
  cpuArchitecture: EcsCpuArch;
}

export interface EcsTelemetry {
  peakCpuPercent: number;
  avgCpuPercent: number;
  peakMemoryMb: number;
  avgMemoryMb: number;
}

export interface EcsCapacityStrategy {
  baseOnDemand: number;
  spotWeight: number;
  onDemandWeight: number;
  currentSpotPercent: number;
}

export interface EcsService {
  serviceArn: string;
  serviceName: string;
  clusterName: string;
  environment: 'production' | 'staging' | 'development';
  launchType: EcsLaunchType;
  desiredCount: number;
  runningCount: number;
  taskDefinition: EcsTaskDefSpec;
  telemetry: EcsTelemetry;
  capacityStrategy: EcsCapacityStrategy;
  monthlyCostUsd: number;
  region: string;
}

export interface EcsOptimization {
  serviceName: string;
  clusterName: string;
  currentMonthlyCostUsd: number;
  recommendations: {
    type: 'rightsize_task' | 'fargate_spot' | 'graviton_arm64';
    title: string;
    description: string;
    monthlySavingsUsd: number;
    savingsPercent: number;
    recommendedCpu?: string;
    recommendedMemory?: string;
    recommendedArch?: EcsCpuArch;
    terraformHcl: string;
    cliCommand: string;
  }[];
  totalPotentialMonthlySavingsUsd: number;
}

export interface EcsFleetSummary {
  totalServices: number;
  totalTasks: number;
  totalMonthlySpendUsd: number;
  gravitonAdoptionPercent: number;
  fargateSpotAdoptionPercent: number;
  potentialMonthlySavingsUsd: number;
  potentialAnnualSavingsUsd: number;
}
