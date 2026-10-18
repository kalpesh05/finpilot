import React from 'react';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getFleetCompatibilitySummary } from '@/lib/compatibility/runtime-inspector';
import { RuntimeCompatibilityCard } from '@/components/RuntimeCompatibilityCard';
import { PageHeader } from '@/components/PageHeader';
import { Cpu, ArrowRight, GitPullRequest, Server } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function CompatibilityPage() {
  const tenant = await getOrCreateDefaultTenant();
  const summary = await getFleetCompatibilitySummary(tenant.id);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Autonomous Architecture Guard"
        badgeIcon={<Cpu className="w-3.5 h-3.5 text-emerald-400" />}
        badgeVariant="emerald"
        title="ARM64 & Graviton Runtime Compatibility Scanner"
        description="Verify workload runtime binaries, native C/C++ extensions, and Docker OCI manifests before cutting over to AWS Graviton3. Guarantees 0 architecture crashes and unlocks up to 25% compute savings."
        rightWidget={
          <div className="flex items-center gap-2">
            <Link
              href="/ec2-autopilot"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              <span>EC2 Modernizer</span>
            </Link>
            <Link
              href="/gitops"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all flex items-center gap-1.5"
            >
              <GitPullRequest className="w-3.5 h-3.5" />
              <span>GitOps PR Center</span>
            </Link>
          </div>
        }
      />

      <RuntimeCompatibilityCard initialSummary={summary} />
    </div>
  );
}
