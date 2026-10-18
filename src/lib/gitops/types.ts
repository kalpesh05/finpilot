/**
 * FinPilot Autonomous GitOps Engine - Type Definitions
 * 
 * Defines the core schemas for connecting to GitHub/GitLab repositories,
 * analyzing Infrastructure-as-Code (Terraform / OpenTofu), generating atomic
 * code patches, and managing closed-loop Pull Requests.
 */

export type GitProvider = 'github' | 'gitlab';

export interface GitRepoConfig {
  id: string;
  provider: GitProvider;
  owner: string;
  repo: string;
  defaultBranch: string;
  iacPath: string; // e.g., "terraform/" or "infra/"
  isConnected: boolean;
  repoUrl: string;
  autoMergeSafePrs: boolean;
  lastSyncedAt?: string;
}

export interface HclFilePatch {
  filePath: string;
  action: 'modify' | 'create' | 'delete';
  originalCode: string;
  modifiedCode: string;
  unifiedDiff: string;
  linesAdded: number;
  linesRemoved: number;
  explanation: string;
}

export type PrSafetyTier = 'Zero Downtime' | 'Low Risk (Staging First)' | 'Planned Window';

export interface PullRequestCandidate {
  id: string;
  title: string;
  branchName: string;
  targetBranch: string;
  service: string;
  category: 'Day 1 (Instant Wins)' | 'Week 1 (Controlled Upgrades)' | 'Month 1 (Strategic Commitments)';
  safetyTier: PrSafetyTier;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  affectedResources: string[];
  files: HclFilePatch[];
  prBodyMarkdown: string;
  status: 'draft' | 'ready_to_dispatch' | 'dispatched' | 'merged' | 'rejected';
  prUrl?: string;
  prNumber?: number;
  commitSha?: string;
  dispatchedAt?: string;
  canSafelyAutoMerge: boolean;
}

export interface GitOpsSummary {
  connectedRepo?: GitRepoConfig;
  totalCandidatePrs: number;
  totalMonthlySavingsUsd: number;
  totalAnnualSavingsUsd: number;
  candidates: PullRequestCandidate[];
}

export interface PrDispatchResult {
  success: boolean;
  prCandidateId: string;
  provider: GitProvider;
  repo: string;
  branchName: string;
  prNumber: number;
  prUrl: string;
  commitSha: string;
  message: string;
  dispatchedAt: string;
}
