export type CpuArchitecture = 'x86_64' | 'arm64';
export type ProcessorFamily = 'intel' | 'amd' | 'graviton';
export type MigrationStrategyType = 'in_place_amd' | 'cross_arch_graviton' | 'already_optimized';

export type IngressType = 'route53' | 'alb' | 'nlb' | 'elastic_ip' | 'internal_only';

export interface Route53Binding {
  hostedZoneId: string;
  hostedZoneName: string;
  recordName: string;
  recordType: 'A' | 'AAAA' | 'CNAME';
  ttl: number;
  currentValue: string;
  isWeighted?: boolean;
}

export interface AlbBinding {
  loadBalancerArn: string;
  loadBalancerName: string;
  targetGroupArn: string;
  targetGroupName: string;
  port: number;
  protocol: string;
  healthCheckPath: string;
  deregistrationDelaySeconds: number;
}

export interface ElasticIpBinding {
  allocationId: string;
  associationId: string;
  publicIp: string;
  networkInterfaceId: string;
}

export interface IngressConfig {
  type: IngressType;
  route53?: Route53Binding;
  alb?: AlbBinding;
  elasticIp?: ElasticIpBinding;
  summary: string;
}

export interface WorkloadProfile {
  osFamily: 'ubuntu' | 'amazon_linux' | 'debian' | 'rhel';
  osVersion: string;
  primaryRuntime: 'nodejs' | 'python' | 'java' | 'golang' | 'docker' | 'legacy_x86';
  systemdServices: string[];
  packagesCount: number;
  hasProprietaryX86Binary: boolean;
  mountedVolumes: { mountPoint: string; sizeGb: number; volumeType: string }[];
}

export interface Ec2InstanceInventory {
  instanceId: string;
  name: string;
  environment: 'production' | 'staging' | 'development';
  instanceType: string;
  currentArch: CpuArchitecture;
  currentFamily: ProcessorFamily;
  vCpu: number;
  memoryGib: number;
  monthlyCostUsd: number;
  region: string;
  vpcId: string;
  subnetId: string;
  securityGroupIds: string[];
  iamInstanceProfile?: string;
  keyName?: string;
  ingress: IngressConfig;
  workload: WorkloadProfile;
  tags?: Record<string, string>;
}

export interface ModernizationOption {
  strategy: MigrationStrategyType;
  targetInstanceType: string;
  targetArch: CpuArchitecture;
  targetFamily: ProcessorFamily;
  targetMonthlyCostUsd: number;
  monthlySavingsUsd: number;
  savingsPercentage: number;
  performanceDelta: string;
  downtimeEstimate: string;
  complexity: 'low' | 'medium' | 'high';
  canInPlaceModify: boolean;
  reasoning: string;
}

export interface MigrationBlueprint {
  instanceId: string;
  instanceName: string;
  strategy: MigrationStrategyType;
  sourceType: string;
  targetType: string;
  sourceArch: CpuArchitecture;
  targetArch: CpuArchitecture;
  monthlySavingsUsd: number;
  ingressType: IngressType;
  steps: {
    phase: string;
    title: string;
    description: string;
    command?: string;
    verification?: string;
  }[];
  rollbackScript: string;
  terraformCode: string;
  cloudInitScript?: string;
  ssmExtractionCommand?: string;
}

export interface HumanVsAgentRoi {
  humanArchitectDays: number;
  humanLaborCostUsd: number;
  agentExecutionMinutes: number;
  agentCostUsd: number;
  riskScoreHuman: 'High' | 'Medium';
  riskScoreAgent: 'Very Low';
  netSavingsYearOneUsd: number;
}
