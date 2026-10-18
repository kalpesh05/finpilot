/**
 * FinPilot ARM64 & Graviton Runtime Compatibility Types
 * 
 * Defines schemas for inspecting application runtimes, native C/C++ binary dependencies,
 * shared objects (.so), and Docker/OCI multi-arch container image manifests
 * before executing zero-downtime Graviton modernizations.
 */

export type CompatibilityStatus = 
  | 'certified_arm64_ready' 
  | 'requires_multiarch_build' 
  | 'incompatible_x86_native' 
  | 'pending_inspection';

export type RuntimeEnvironment = 
  | 'nodejs' 
  | 'python' 
  | 'java' 
  | 'golang' 
  | 'dotnet' 
  | 'ruby' 
  | 'docker_container' 
  | 'native_binary' 
  | 'unknown';

export interface BinaryDependency {
  name: string;
  version?: string;
  isNativeX86Only: boolean;
  severity: 'low' | 'medium' | 'high' | 'blocker';
  issueDescription: string;
  remediationAdvice: string;
  commandFix?: string;
}

export interface CompatibilityInspectionResult {
  resourceId: string;
  resourceName: string;
  resourceType: 'ec2_instance' | 'ecs_service' | 'ecr_image';
  currentInstanceType?: string;
  targetGravitonType?: string;
  osDistribution: string; // e.g. Ubuntu 22.04, Amazon Linux 2023, Debian 12
  primaryRuntime: RuntimeEnvironment;
  runtimeVersion?: string;
  status: CompatibilityStatus;
  readinessScore: number; // 0 - 100%
  dependencies: BinaryDependency[];
  hasMultiArchManifest?: boolean;
  availableArchitectures?: string[]; // ['amd64', 'arm64']
  monthlySavingsUsd: number;
  inspectedAt: string;
  recommendationSummary: string;
  buildxRemediationSnippet?: string;
}

export interface FleetCompatibilitySummary {
  totalWorkloadsScanned: number;
  certifiedArm64ReadyCount: number;
  requiresBuildCount: number;
  incompatibleCount: number;
  overallFleetReadinessPct: number;
  totalGravitonSavingsMonthlyUsd: number;
  inspections: CompatibilityInspectionResult[];
}
