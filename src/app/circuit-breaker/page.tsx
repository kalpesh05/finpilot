import React from 'react';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { getCircuitBreakerSummary } from '@/lib/circuit-breaker/circuit-breaker-engine';
import { CircuitBreakerCard } from '@/components/CircuitBreakerCard';
import { PageHeader } from '@/components/PageHeader';
import { ShieldAlert, ArrowRight, Radio, Bell } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function CircuitBreakerPage() {
  const tenant = await getOrCreateDefaultTenant();
  const summary = await getCircuitBreakerSummary(tenant.id);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Autonomous Emergency Sentinel"
        badgeIcon={<ShieldAlert className="w-3.5 h-3.5 text-rose-400" />}
        badgeVariant="rose"
        title="Real-Time Runaway Spend Circuit Breaker"
        description="Continuous 5-minute AWS CloudWatch metric watchdog. Automatically triggers emergency quarantine for recursive Lambda storms, rogue GPU cryptominers, and compromised IAM tokens in under 30 seconds."
        rightWidget={
          <div className="flex items-center gap-2">
            <Link
              href="/canary"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <Radio className="w-3.5 h-3.5 text-indigo-400" />
              <span>Canary Watcher</span>
            </Link>
            <Link
              href="/alerts"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-sm transition-all flex items-center gap-1.5"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Incident Alerts</span>
            </Link>
          </div>
        }
      />

      <CircuitBreakerCard initialSummary={summary} />
    </div>
  );
}
