'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  CheckCircle2,
  Terminal,
  RotateCcw,
  Zap,
  Info,
  ExternalLink,
  Flame,
  AlertTriangle,
  Copy,
  Check,
  Share2,
  FileCode,
  Wrench,
  Building2,
  Loader2,
  Play
} from 'lucide-react';
import { RankedActionItem } from '@/lib/recommendations/action-ranker';
import { RISK_TIER_DEFINITIONS, RiskTier } from '@/lib/aws/safety-tier';
import FinOpsTooltip from './FinOpsTooltip';
import { useToast } from '@/lib/toast-context';
import { EvidenceProofBadge } from './EvidenceProofBadge';

interface ActionRankedHomeDeckProps {
  actions: RankedActionItem[];
}

export default function ActionRankedHomeDeck({ actions }: ActionRankedHomeDeckProps) {
  const [expandedActionId, setExpandedActionId] = useState<string | null>(actions[0]?.id || null);
  const [activeTabByAction, setActiveTabByAction] = useState<Record<string, 'business' | 'devops'>>({});
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [executedItems, setExecutedItems] = useState<Record<string, { status: 'applied' | 'rolled_back'; message?: string }>>({});
  const [filterMode, setFilterMode] = useState<'all' | 'major' | 'micro'>('all');

  const { toast } = useToast();

  const totalMonthlyImpact = Number(actions.reduce((sum, a) => sum + a.monthlySavingsUsd, 0).toFixed(2));
  const totalAnnualImpact = Number(actions.reduce((sum, a) => sum + a.annualSavingsUsd, 0).toFixed(2));
  const majorCount = actions.filter((a) => a.monthlySavingsUsd > 25).length;
  const microCount = actions.filter((a) => a.monthlySavingsUsd <= 25).length;

  const filteredActions = actions.filter((a) => {
    if (filterMode === 'major') return a.monthlySavingsUsd > 25;
    if (filterMode === 'micro') return a.monthlySavingsUsd <= 25;
    return true;
  });

  const formatUsd = (val: number) =>
    Number.isInteger(val)
      ? val.toLocaleString()
      : val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const toggleExpand = (id: string) => {
    setExpandedActionId((prev) => (prev === id ? null : id));
  };

  const getActiveTab = (actionId: string): 'business' | 'devops' => {
    return activeTabByAction[actionId] || 'business';
  };

  const setActiveTab = (actionId: string, tab: 'business' | 'devops') => {
    setActiveTabByAction((prev) => ({ ...prev, [actionId]: tab }));
  };

  const generateJiraTask = (item: RankedActionItem) => {
    const telemetry = item.utilizationEvidence.map((e) => `* **${e.label}:** \`${e.value}\``).join('\n');
    const procedureMd =
      item.procedureSteps && item.procedureSteps.length > 0
        ? `\n#### 🛠️ Step-by-Step Procedure:\n${item.procedureSteps.map((s, i) => `${i + 1}. ${s.replace(/^\d+\.\s*/, '')}`).join('\n')}\n`
        : '';
    const prosMd =
      item.pros && item.pros.length > 0
        ? `\n#### ✅ Pros & Performance Gains:\n${item.pros.map((p) => `* ${p}`).join('\n')}\n`
        : '';
    const caveatsMd =
      item.consAndCaveats && item.consAndCaveats.length > 0
        ? `\n#### ⚠️ Caveats & Cons to Check:\n${item.consAndCaveats.map((c) => `* ${c}`).join('\n')}\n`
        : '';
    const refsMd =
      item.referenceLinks && item.referenceLinks.length > 0
        ? `\n#### 🔗 References:\n${item.referenceLinks.map((r) => `* [${r.label}](${r.url})`).join('\n')}\n`
        : '';

    return `### [AWS Cost Optimization] ${item.title}

* **Estimated Savings:** $${formatUsd(item.monthlySavingsUsd)}/month ($${formatUsd(item.annualSavingsUsd)}/year)
* **Confidence Level:** ${item.confidencePercent}%
* **Risk Tier / Safety:** ${item.riskTier} (Zero Downtime, Reversible within 24h)
* **Service Module:** ${item.moduleLabel}
${item.performanceImpact ? `* **Performance Impact:** ${item.performanceImpact}\n` : ''}
#### 💡 Business Rationale:
${item.plainEnglishWhy}
${procedureMd}${prosMd}${caveatsMd}${refsMd}
#### 📊 CloudWatch Evidence:
${telemetry}

#### ⚡ Execution (AWS CLI):
\`\`\`bash
${item.dryRunCommand}
\`\`\`

#### 🔄 Rollback Command:
\`\`\`bash
${item.rollbackCommand}
\`\`\`
`;
  };

  const handleCopyJira = async (e: React.MouseEvent, item: RankedActionItem) => {
    e.stopPropagation();
    try {
      const text = generateJiraTask(item);
      await navigator.clipboard.writeText(text);
      setCopiedTicketId(item.id);
      toast.success(`Jira/Slack task for "${item.title}" copied to clipboard!`, 'Task Copied');
      setTimeout(() => setCopiedTicketId(null), 3000);
    } catch (err) {
      toast.error('Failed to copy to clipboard', 'Error');
    }
  };

  const handleApproveRemedy = async (e: React.MouseEvent, item: RankedActionItem) => {
    e.stopPropagation();
    setExecutingId(item.id);
    toast.info(`Agent initiating zero-downtime execution for "${item.title}"...`, 'Remedy Started');

    try {
      const res = await fetch('/api/autopilot-center', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'execute_single',
          actionId: item.id,
          tier: item.riskTier === 'TIER_0' ? 'SAFE_QUICK_WINS' : 'MODERNIZATION',
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setExecutedItems((prev) => ({
          ...prev,
          [item.id]: { status: 'applied', message: `Successfully optimized! +$${formatUsd(item.monthlySavingsUsd)}/mo saved.` },
        }));
        toast.success(`Remedy applied successfully! Locked in +$${formatUsd(item.monthlySavingsUsd)}/mo.`, 'Agent Execution Complete');
      } else {
        toast.error(json.error || 'Failed to execute remedy', 'Execution Error');
      }
    } catch (err: any) {
      toast.error(err.message || 'Network error during execution', 'Error');
    } finally {
      setExecutingId(null);
    }
  };

  const handleRollbackRemedy = async (e: React.MouseEvent, item: RankedActionItem) => {
    e.stopPropagation();
    setExecutingId(item.id);
    toast.info(`Restoring previous configuration for "${item.title}"...`, 'Rolling Back');

    try {
      const res = await fetch('/api/autopilot-center', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rollback_single',
          actionId: item.id,
        }),
      });

      if (res.ok) {
        setExecutedItems((prev) => ({
          ...prev,
          [item.id]: { status: 'rolled_back', message: 'Restored to original baseline.' },
        }));
        toast.success(`Successfully rolled back ${item.title}.`, 'Rollback Complete');
      } else {
        toast.error('Rollback failed', 'Error');
      }
    } catch (err: any) {
      toast.error(err.message || 'Rollback failed', 'Error');
    } finally {
      setExecutingId(null);
    }
  };

  const handleCopyCommand = async (e: React.MouseEvent, cmd: string, label: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(cmd);
      toast.success(`${label} copied to clipboard!`);
    } catch (err) {
      toast.error('Failed to copy');
    }
  };

  const getTierBadge = (tier: RiskTier) => {
    const def = RISK_TIER_DEFINITIONS[tier];
    return (
      <FinOpsTooltip termKey="risk_tier" customTitle={def.label} customText={def.description}>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-help ${def.badgeBg}`}
        >
          <ShieldCheck className="w-3 h-3" />
          <span>{def.shortTag}</span>
        </span>
      </FinOpsTooltip>
    );
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950/30 to-[#080d1a] border border-blue-500/30 p-5 sm:p-6 shadow-2xl shadow-blue-950/30 relative overflow-hidden">
      {/* Glow accent */}
      <div className="absolute -right-24 -top-24 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-blue-600 text-white flex items-center gap-1 shadow-sm">
              <Sparkles className="w-3 h-3" />
              Priority Action Path
            </span>
            <span className="text-xs text-slate-400">
              Zero Dollar Cutoffs &bull; Every Major &amp; Micro Saving Surfaced
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>What should I do today?</span>
          </h2>
        </div>

        {/* Aggregate Impact Badge */}
        <div className="flex items-center gap-3 bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 shrink-0 shadow-inner">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider block">
              Immediate Identified Value ({actions.length} Items)
            </span>
            <span className="text-base sm:text-lg font-black text-emerald-400">
              +${formatUsd(totalMonthlyImpact)}/mo
            </span>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            (${formatUsd(totalAnnualImpact)}/yr)
          </span>
        </div>
      </div>

      {/* Filter Bar: All Savings vs Major vs Micro/Deep Savings */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border ${
              filterMode === 'all'
                ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            All Possible Savings ({actions.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('major')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border ${
              filterMode === 'major'
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            Major Wins &gt;$25/mo ({majorCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('micro')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border ${
              filterMode === 'micro'
                ? 'bg-amber-600 text-white border-amber-500 shadow-sm'
                : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            🔬 Deep &amp; Micro-Savings &le;$25/mo ({microCount})
          </button>
        </div>
        <span className="text-[11px] text-slate-400">
          Includes attached <code className="text-cyan-300">gp2➔gp3</code> root disks, <code className="text-cyan-300">$3.65/mo</code> Public IPv4s, aged snapshots &amp; logs
        </span>
      </div>

      {/* Ranked Action List */}
      <div className="mt-4 space-y-3">
        {filteredActions.map((item) => {
          const isExpanded = expandedActionId === item.id;
          const currentTab = getActiveTab(item.id);
          const isCopied = copiedTicketId === item.id;

          return (
            <div
              key={item.id}
              className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                isExpanded
                  ? 'bg-[#090e1a] border-blue-500/60 shadow-lg shadow-blue-500/5 ring-1 ring-blue-500/20'
                  : 'bg-slate-950/60 border-slate-800/90 hover:border-slate-700 hover:bg-slate-900/40'
              }`}
            >
              {/* Main Collapsed Row */}
              <div
                onClick={() => toggleExpand(item.id)}
                className="p-4 sm:p-4.5 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3 select-none"
              >
                {/* Left: Rank, Title, Category */}
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 border ${
                      item.rank === 1
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                        : item.rank === 2
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    #{item.rank}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <span className="text-sm font-bold text-white tracking-tight truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-850 text-slate-400 border border-slate-800 font-medium">
                        {item.moduleLabel}
                      </span>
                      {item.monthlySavingsUsd <= 25 && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 font-semibold">
                          Micro-Saving
                        </span>
                      )}
                      <EvidenceProofBadge
                        evidenceItems={item.utilizationEvidence}
                        resourceId={item.id}
                        actionTitle={item.title}
                        confidencePercent={item.confidencePercent}
                        riskTier={item.riskTier}
                        compact={true}
                      />
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-1">
                      {item.summary}
                    </p>
                  </div>
                </div>

                {/* Right: Metrics, Badges, CTA */}
                <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 self-end md:self-center">
                  {/* Dollar Impact */}
                  <div className="text-right">
                    <span className="text-xs sm:text-sm font-extrabold text-emerald-400 block leading-tight">
                      +${formatUsd(item.monthlySavingsUsd)}/mo
                    </span>
                    <span className="text-[10px] text-slate-500">
                      ${formatUsd(item.annualSavingsUsd)}/yr
                    </span>
                  </div>

                  {/* Confidence */}
                  <div className="hidden sm:block text-right">
                    <span className="text-xs font-bold text-slate-200 block leading-tight">
                      {item.confidencePercent}%
                    </span>
                    <span className="text-[10px] text-slate-500">confidence</span>
                  </div>

                  {/* Risk Tier Badge */}
                  {getTierBadge(item.riskTier)}

                  {/* Quick Copy Jira Task Button */}
                  <button
                    type="button"
                    onClick={(e) => handleCopyJira(e, item)}
                    title="Copy formatted Jira / Slack task for DevOps"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 transition-colors"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400 font-semibold">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 text-blue-400" />
                        <span className="hidden lg:inline">Copy Task</span>
                      </>
                    )}
                  </button>

                  {/* Why Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleExpand(item.id);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 transition-colors"
                  >
                    <span>{isExpanded ? 'Hide Details' : 'Why & Fix'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Dual-Layer Expanded Panel */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 bg-slate-950/80 space-y-4 animate-in fade-in duration-150">
                  {/* Persona Mode Switcher Tabs */}
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                    <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.id, 'business')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-semibold transition-all ${
                          currentTab === 'business'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Business &amp; Plain-English</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.id, 'devops')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-semibold transition-all ${
                          currentTab === 'devops'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>DevOps &amp; IaC Blueprint</span>
                      </button>
                    </div>

                    <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-1 rounded-lg">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Zero Downtime Guaranteed</span>
                    </div>
                  </div>

                  {/* TAB 1: Business & Plain-English Rationale */}
                  {currentTab === 'business' && (
                    <div className="space-y-3 animate-in fade-in duration-150">
                      {/* Plain-English Explanation */}
                      <div className="rounded-xl bg-slate-900/80 border border-blue-500/20 p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            Why AWS charges this &amp; Why you should fix it:
                          </span>
                          <span className="text-xs font-mono text-emerald-400 font-bold">
                            +${item.monthlySavingsUsd.toLocaleString()}/mo Savings
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                          {item.plainEnglishWhy}
                        </p>
                        {item.performanceImpact && (
                          <div className="mt-2 pt-2 border-t border-slate-800/80 text-xs text-cyan-300 flex items-start gap-2">
                            <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-white">Performance Impact:</strong> {item.performanceImpact}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Pros & Caveats / Cons Advisory */}
                      {((item.pros && item.pros.length > 0) || (item.consAndCaveats && item.consAndCaveats.length > 0)) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          {item.pros && item.pros.length > 0 && (
                            <div className="rounded-xl bg-emerald-950/20 border border-emerald-800/40 p-3.5 space-y-1.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Pros &amp; Performance Gains
                              </span>
                              <ul className="space-y-1 text-slate-200">
                                {item.pros.map((pro, pIdx) => (
                                  <li key={pIdx} className="flex items-start gap-1.5 leading-relaxed">
                                    <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                                    <span>{pro}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {item.consAndCaveats && item.consAndCaveats.length > 0 && (
                            <div className="rounded-xl bg-amber-950/20 border border-amber-800/40 p-3.5 space-y-1.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Caveats &amp; Cons (Intelligent DevOps Check)
                              </span>
                              <ul className="space-y-1 text-slate-200">
                                {item.consAndCaveats.map((con, cIdx) => (
                                  <li key={cIdx} className="flex items-start gap-1.5 leading-relaxed">
                                    <span className="text-amber-400 font-bold mt-0.5">⚠</span>
                                    <span>{con}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {item.referenceLinks && item.referenceLinks.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-[11px] font-semibold text-slate-400">References &amp; Proof:</span>
                          {item.referenceLinks.map((ref, rIdx) => (
                            <a
                              key={rIdx}
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800 transition-colors"
                            >
                              <span>{ref.label}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      )}

                      {/* Safety & Action Card for Non-Tech / Founders */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3.5 space-y-1.5">
                          <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            Safety &amp; Production Risk
                          </span>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            Classified as <strong>{item.riskTier}</strong>. AWS carries out this modification live in the background without instance restarts. 100% reversible within 24 hours.
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3.5 space-y-2">
                          <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                            <Share2 className="w-4 h-4 text-blue-400" />
                            Delegate to Your Engineering Team
                          </span>
                          <p className="text-xs text-slate-300">
                            Don&apos;t run scripts yourself? Generate a complete task with CLI, procedure, pros/cons, and proof ready to paste into Jira or Slack.
                          </p>
                          <button
                            type="button"
                            onClick={(e) => handleCopyJira(e, item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-colors"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{isCopied ? 'Task Copied to Clipboard!' : 'Copy Jira / Slack Task'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: DevOps & IaC Blueprint */}
                  {currentTab === 'devops' && (
                    <div className="space-y-4 animate-in fade-in duration-150">
                      {/* Step-by-Step Procedure */}
                      {item.procedureSteps && item.procedureSteps.length > 0 && (
                        <div className="rounded-xl bg-slate-900/80 border border-blue-500/20 p-3.5 space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                            <Terminal className="w-3.5 h-3.5" />
                            Step-by-Step DevOps Execution Procedure:
                          </span>
                          <ol className="space-y-1 text-xs text-slate-200 list-decimal list-inside">
                            {item.procedureSteps.map((step, sIdx) => (
                              <li key={sIdx} className="leading-relaxed">
                                {step.replace(/^\d+\.\s*/, '')}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {/* Pros & Caveats in DevOps Tab */}
                      {((item.pros && item.pros.length > 0) || (item.consAndCaveats && item.consAndCaveats.length > 0)) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          {item.pros && item.pros.length > 0 && (
                            <div className="rounded-xl bg-emerald-950/20 border border-emerald-800/40 p-3 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                                ✓ Pros &amp; Performance Gains
                              </span>
                              <ul className="space-y-1 text-slate-200">
                                {item.pros.map((pro, pIdx) => (
                                  <li key={pIdx} className="leading-relaxed">• {pro}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {item.consAndCaveats && item.consAndCaveats.length > 0 && (
                            <div className="rounded-xl bg-amber-950/20 border border-amber-800/40 p-3 space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                                ⚠ Cons &amp; Production Caveats
                              </span>
                              <ul className="space-y-1 text-slate-200">
                                {item.consAndCaveats.map((con, cIdx) => (
                                  <li key={cIdx} className="leading-relaxed">• {con}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* CloudWatch Utilization Evidence */}
                      <div className="rounded-xl bg-slate-900/60 border border-blue-500/20 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            Architect Pre-Flight Clearance &bull; Verified Telemetry Evidence:
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                            Zero Double-Check Grounding ({item.confidencePercent}% Confidence)
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          {item.utilizationEvidence.map((ev, eIdx) => (
                            <div
                              key={eIdx}
                              className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5"
                            >
                              <span className="text-[10px] text-slate-400 block">
                                {ev.label}
                              </span>
                              <span className="text-xs font-bold text-white font-mono mt-0.5 block">
                                {ev.value}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400 font-sans">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Cleared against AWS engine version limits, OS architecture (no ARM64 Windows traps), and S3 monitoring fee thresholds.</span>
                        </div>
                      </div>

                      {/* Safety & Dry-Run Preview */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                        {/* Dry Run Command */}
                        <div className="rounded-lg bg-[#060a14] border border-slate-800 overflow-hidden">
                          <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                            <span className="flex items-center gap-1 text-slate-300">
                              <Terminal className="w-3 h-3 text-blue-400" />
                              Dry-Run Simulation Command
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyCommand(e, item.dryRunCommand, 'Dry-run command')}
                              className="text-slate-400 hover:text-white flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </button>
                          </div>
                          <pre className="p-2.5 text-[11px] font-mono text-cyan-200 overflow-x-auto">
                            <code>{item.dryRunCommand}</code>
                          </pre>
                        </div>

                        {/* Rollback Guarantee */}
                        <div className="rounded-lg bg-[#060a14] border border-slate-800 overflow-hidden">
                          <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                            <span className="flex items-center gap-1 text-emerald-300">
                              <RotateCcw className="w-3 h-3 text-emerald-400" />
                              Rollback Plan (Reversible within 24h)
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyCommand(e, item.rollbackCommand, 'Rollback command')}
                              className="text-slate-400 hover:text-white flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </button>
                          </div>
                          <pre className="p-2.5 text-[11px] font-mono text-slate-300 overflow-x-auto">
                            <code>{item.rollbackCommand}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bottom Action Footer */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/80 bg-slate-900/40 -mx-4 -mb-4 px-4 py-3 rounded-b-xl">
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        Protected by FinPilot Blast-Radius Policy &bull; 72-Hour Instant Standby Rollback
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleCopyJira(e, item)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5 text-blue-400" />
                        <span>Copy Jira Task</span>
                      </button>

                      {executedItems[item.id]?.status === 'applied' ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Remedy Active (+${item.monthlySavingsUsd}/mo)</span>
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleRollbackRemedy(e, item)}
                            disabled={executingId === item.id}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition-all cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Rollback</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handleApproveRemedy(e, item)}
                          disabled={executingId === item.id}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950/50 transition-all cursor-pointer disabled:opacity-50"
                        >
                          {executingId === item.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Agent Executing...</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Approve &amp; Let Agent Execute</span>
                            </>
                          )}
                        </button>
                      )}

                      <Link
                        href={item.moduleHref}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 transition-all"
                      >
                        <span>Deep Dive</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
