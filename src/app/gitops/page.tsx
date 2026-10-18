import React from 'react';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getGitOpsSummary } from '@/lib/gitops/pr-orchestrator';
import { GitOpsPrCenter } from '@/components/GitOpsPrCenter';
import { PageHeader } from '@/components/PageHeader';
import { GitPullRequest, ArrowRight, ShieldCheck, Zap, FileCode } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function GitOpsPage() {
  const tenant = await getOrCreateDefaultTenant();
  const summary = await getGitOpsSummary(tenant.id);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Autonomous GitOps"
        badgeIcon={<GitPullRequest className="w-3.5 h-3.5" />}
        badgeVariant="indigo"
        title="GitOps Pull Request Center"
        description="Eliminate manual Infrastructure-as-Code editing. FinPilot converts verified cloud optimizations into atomic, ready-to-merge GitHub Pull Requests with built-in rollback guarantees."
        rightWidget={
          <div className="flex items-center gap-2">
            <Link
              href="/iac"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <FileCode className="w-3.5 h-3.5 text-cyan-400" />
              <span>Shift-Left IaC Guard</span>
            </Link>
            <Link
              href="/reports"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all flex items-center gap-1.5"
            >
              <span>View Audit Report</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        }
      />

      <GitOpsPrCenter
        initialCandidates={summary.candidates}
        repoConfig={summary.connectedRepo}
      />
    </div>
  );
}
