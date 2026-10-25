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

export interface EcsEc2ContainerInstance {
  ec2InstanceId: string;
  containerInstanceArn: string;
  status: 'ACTIVE' | 'DRAINING' | 'INACTIVE';
  runningTasksCount: number;
  pendingTasksCount: number;
  cpuRemaining: number;
  memoryRemaining: number;
  instanceType: string;
  availabilityZone: string;
  registeredAt?: string;
}

export interface EcsExtractedConfig {
  configType: 'LAUNCH_CONFIGURATION' | 'LAUNCH_TEMPLATE';
  configName: string;
  amiId: string;
  instanceType: string;
  iamInstanceProfileArn?: string;
  securityGroupIds: string[];
  userDataScript?: string;
  keyName?: string;
  ebsVolumeSizeGb: number;
  ebsVolumeType: string;
}

export interface EcsAsgConfig {
  asgName: string;
  asgArn?: string;
  minSize: number;
  maxSize: number;
  desiredCapacity: number;
  currentInstanceIds: string[];
}

export interface EcsEc2ClusterDiscovery {
  clusterName: string;
  clusterArn: string;
  status: string;
  registeredInstancesCount: number;
  runningTasksCount: number;
  pendingTasksCount: number;
  instances: EcsEc2ContainerInstance[];
  asg?: EcsAsgConfig;
  config?: EcsExtractedConfig;
  serviceAudits?: GravitonDockerAuditItem[];
}

export interface EcsModernizationStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
  details?: string;
  completedAt?: string;
}

export interface GravitonDockerAuditItem {
  serviceName: string;
  taskDefinitionFamily: string;
  image: string;
  supportsArm64: boolean;
  notes: string;
}

export interface EcsModernizationBlueprint {
  clusterName: string;
  clusterArn: string;
  currentInstanceCount: number;
  currentInstanceType: string;
  currentArch: 'Intel' | 'AMD' | 'Graviton';
  currentMonthlyCostUsd: number;

  // Phase 1: AMD Drop-in
  targetAmdInstanceType: string;
  targetAmdMonthlyCostUsd: number;
  amdMonthlySavingsUsd: number;
  amdSavingsPercent: number;

  // Phase 2: Graviton ARM64
  targetGravitonInstanceType: string;
  targetGravitonMonthlyCostUsd: number;
  gravitonMonthlySavingsUsd: number;
  gravitonSavingsPercent: number;

  hasLegacyLaunchConfig: boolean;
  isAmdPhaseComplete?: boolean;
  isPureFargate?: boolean;
  steps: EcsModernizationStep[];
  rollbackPlan: string[];

  gravitonReadiness: {
    isReady: boolean;
    blockers: string[];
    dockerImageAudits: GravitonDockerAuditItem[];
  };
}
