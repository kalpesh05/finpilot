import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { analyzeTagAllocations } from '@/lib/aws/tag-analyzer';
import {
  Tags,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  Layers,
  AlertTriangle,
  FolderKanban,
  Users,
  Server,
  ArrowRight
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import SubNavTabs from '@/components/SubNavTabs';
import { Tag } from 'lucide-react';

const TAG_SUB_TABS = [
  { label: 'Tag Allocation & Chargeback', href: '/tags', iconName: 'Tags' },
  { label: 'PR Tag Enforcer Bot', href: '/tag-enforcer', iconName: 'Tag', badge: 'PR Bot', badgeColor: 'indigo' as const },
];

export const revalidate = 30;

export default async function TagAllocationPage() {
  let snapshots: any[] = [];
  try {
    const tenant = await getOrCreateDefaultTenant();
    if (tenant?.id) {
      snapshots = await db.costDailySnapshot.findMany({
        where: { tenantId: tenant.id },
      });
    }
  } catch (err) {
    console.error('Error fetching snapshots in TagAllocationPage:', err);
  }

  const totalMonthlySpend =
    snapshots.length > 0
      ? snapshots.reduce((acc, curr) => acc + curr.amountUsd, 0)
      : 14250.0;
  const audit = analyzeTagAllocations(totalMonthlySpend);

  return (
    <div className="space-y-8 tabular-nums">
      {/* Hero Header */}
      <PageHeader
        badge="FinOps Chargeback & Governance"
        badgeIcon={<Tags className="w-3.5 h-3.5" />}
        badgeVariant="blue"
        title="Tag-Based Cost Allocation & Unit Economics"
        description="Slice and dice your AWS infrastructure spend by Environment, Project, and Team tags. Identify untagged ghost resources leaking cloud budget without team accountability."
        rightWidget={
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 min-w-[220px] text-right space-y-1 shrink-0">
            <span className="text-xs text-slate-500 uppercase font-semibold block">
              Tagging Governance Score
            </span>
            <div className="text-3xl font-extrabold text-white flex items-center justify-end space-x-2 tabular-nums">
              <span className={audit.governanceScorePercent >= 70 ? 'text-emerald-400' : 'text-amber-400'}>
                {audit.governanceScorePercent}%
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block tabular-nums">
              ${audit.untaggedSpendUsd.toLocaleString()} untagged monthly spend
            </span>
          </div>
        }
      />

      {/* Tags Sub-Navigation Hub */}
      <SubNavTabs tabs={TAG_SUB_TABS} />

      {/* Untagged Infrastructure Warnings */}
      {audit.untaggedWarnings.length > 0 && (
        <div className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-5 space-y-3">
          <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            <span>Untagged Ghost Infrastructure Detected</span>
          </div>
          <p className="text-xs text-slate-300">
            Resources running without required cost allocation tags accumulate spend without team attribution.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {audit.untaggedWarnings.map((warn) => (
              <div
                key={warn.serviceName + warn.resourceType}
                className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{warn.serviceName}</span>
                  <span className="font-mono text-amber-400 font-bold">
                    ~${warn.estimatedMonthlySpend}/mo
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">{warn.resourceType}</div>
                <p className="text-[11px] text-slate-300 leading-normal pt-1">
                  {warn.recommendation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tag Dimensions Breakdown (Environment, Project, Team) */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Cost Allocation by Tag Dimension</h2>
            <p className="text-xs text-slate-400">Attributed monthly spend across your primary organization tags</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {audit.dimensions.map((dim) => (
            <div
              key={dim.tagKey}
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  {dim.tagKey === 'Environment' ? (
                    <Server className="w-4 h-4 text-emerald-400" />
                  ) : dim.tagKey === 'Project' ? (
                    <FolderKanban className="w-4 h-4 text-blue-400" />
                  ) : (
                    <Users className="w-4 h-4 text-purple-400" />
                  )}
                  <h3 className="text-sm font-bold text-white">{dim.tagKey}</h3>
                </div>
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
                  {dim.coveragePercent}% Tagged
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden flex">
                {dim.values.map((v, i) => (
                  <div
                    key={v.tagValue}
                    style={{ width: `${v.percentage}%` }}
                    className={
                      v.tagValue === '(untagged)'
                        ? 'bg-rose-500/60'
                        : i === 0
                        ? 'bg-blue-500'
                        : i === 1
                        ? 'bg-indigo-500'
                        : 'bg-emerald-500'
                    }
                    title={`${v.tagValue}: ${v.percentage}%`}
                  />
                ))}
              </div>

              {/* Values List */}
              <div className="space-y-2">
                {dim.values.map((v) => (
                  <div
                    key={v.tagValue}
                    className="flex items-center justify-between text-xs py-1 px-2 rounded hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center space-x-2 truncate max-w-[160px]">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          v.tagValue === '(untagged)' ? 'bg-rose-400' : 'bg-blue-400'
                        }`}
                      />
                      <span
                        className={`truncate font-medium ${
                          v.tagValue === '(untagged)' ? 'text-rose-400 italic' : 'text-slate-200'
                        }`}
                      >
                        {v.tagValue}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-mono font-bold text-white">
                        ${v.spendUsd.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500 ml-1.5">
                        ({v.percentage}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
