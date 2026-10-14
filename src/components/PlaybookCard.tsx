'use client';

import React, { useState, useEffect } from 'react';
import {
  Zap,
  Check,
  Copy,
  Terminal,
  FileCode,
  Sliders,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { ActionButton } from '@/components/ActionButton';
import { CodeBlock } from '@/components/CodeBlock';
import { useToast } from '@/lib/toast-context';

export interface PlaybookProps {
  id: string;
  resourceId: string;
  resourceType: string;
  title?: string;
  category: string;
  riskLevel: string;
  estimatedMonthlySavingsUsd: number;
  findingReason: string;
  devopsRationale?: string;
  performanceImpact?: string;
  blastRadius?: string;
  procedureSteps?: string[];
  pros?: string[];
  consAndCaveats?: string[];
  referenceLinks?: Array<{ label: string; url: string }>;
  cliPlaybook?: string | null;
  terraformPlaybook?: string | null;
  consolePlaybook?: string | null;
}

export type PlaybookStatus = 'open' | 'in_progress' | 'implemented' | 'dismissed';

export interface PlaybookCardProps {
  item: PlaybookProps;
  status?: PlaybookStatus;
  onStatusChange?: (id: string, status: PlaybookStatus) => void;
}

export default function PlaybookCard({ item, status = 'open', onStatusChange }: PlaybookCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'cli' | 'terraform' | 'console'>('cli');
  const [currentStatus, setCurrentStatus] = useState<PlaybookStatus>(status);

  // Sync internal state if prop changes
  useEffect(() => {
    setCurrentStatus(status);
  }, [status]);

  // 1-Click Remediation State
  const [remediating, setRemediating] = useState(false);
  const [remediated, setRemediated] = useState(status === 'implemented');
  const [remediationMsg, setRemediationMsg] = useState<string | null>(null);
  const [remediationError, setRemediationError] = useState<string | null>(null);

  const { toast } = useToast();
  const annualSavings = Math.round(item.estimatedMonthlySavingsUsd * 12);

  const handleStatusUpdate = (newStatus: PlaybookStatus) => {
    setCurrentStatus(newStatus);
    if (newStatus === 'implemented') {
      setRemediated(true);
    }
    if (onStatusChange) {
      onStatusChange(item.id, newStatus);
    }
    toast.info(`Playbook marked as ${newStatus.replace('_', ' ')}.`, 'Status Updated');
  };

  const handleApplyFix = async () => {
    setRemediating(true);
    setRemediationError(null);
    try {
      const res = await fetch('/api/remediate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recommendationId: item.id }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        const errMsg = data.error || 'Remediation failed';
        setRemediationError(errMsg);
        toast.error(errMsg, 'Remediation Failed');
      } else {
        const msg = data.result?.message || 'Resource upgraded successfully!';
        setRemediated(true);
        handleStatusUpdate('implemented');
        setRemediationMsg(msg);
        toast.success(msg, 'Fix Applied');
      }
    } catch (err: any) {
      const errMsg = err.message || 'Error executing remediation';
      setRemediationError(errMsg);
      toast.error(errMsg, 'Remediation Error');
    } finally {
      setRemediating(false);
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'quick_win':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <Zap className="w-3 h-3 text-emerald-400" />
            <span>Zero-Downtime Quick Win</span>
          </span>
        );
      case 'idle':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <span>Zombie / Idle Resource</span>
          </span>
        );
      case 'high_availability':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <ShieldCheck className="w-3 h-3 text-cyan-400" />
            <span>High Availability (HA/DR)</span>
          </span>
        );
      case 'security':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <ShieldCheck className="w-3 h-3 text-rose-400" />
            <span>Security & Guardrails</span>
          </span>
        );
      case 'observability':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <Sliders className="w-3 h-3 text-indigo-400" />
            <span>Observability & Hygiene</span>
          </span>
        );
      case 'architecture':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
            <Sparkles className="w-3 h-3 text-blue-400" />
            <span>Architecture Modernization</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/15 text-purple-400 border border-purple-500/30">
            <Sliders className="w-3 h-3 text-purple-400" />
            <span>Rightsizing</span>
          </span>
        );
    }
  };

  const getRiskBadge = (riskLevel: string) => {
    switch (riskLevel) {
      case 'none':
        return (
          <span className="text-[11px] font-medium text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
            Zero Downtime
          </span>
        );
      case 'low':
        return (
          <span className="text-[11px] font-medium text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-800/60">
            Low Risk (Reboot Req.)
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-medium text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">
            Maintenance Window
          </span>
        );
    }
  };

  const currentSnippet =
    activeTab === 'cli'
      ? item.cliPlaybook || '# No CLI command provided'
      : activeTab === 'terraform'
      ? item.terraformPlaybook || '# No Terraform snippet provided'
      : item.consolePlaybook || 'No console guide provided';

  const getStatusBadge = (s: PlaybookStatus) => {
    switch (s) {
      case 'implemented':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" />
            <span>Implemented</span>
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span>In Progress</span>
          </span>
        );
      case 'dismissed':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-500 border border-slate-700">
            <span>Dismissed</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/25">
            <span>Open</span>
          </span>
        );
    }
  };

  return (
    <div className={`border rounded-xl overflow-hidden transition-all duration-200 ${
      currentStatus === 'dismissed'
        ? 'opacity-60 hover:opacity-100 bg-slate-900/40 border-slate-800/60'
        : currentStatus === 'implemented' || remediated
        ? 'border-emerald-500/50 bg-emerald-950/10'
        : currentStatus === 'in_progress'
        ? 'border-amber-500/40 bg-amber-950/10'
        : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
    }`}>
      <div className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {getCategoryBadge(item.category)}
              {getRiskBadge(item.riskLevel)}
              {getStatusBadge(currentStatus)}
              <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                {item.resourceType}: {item.resourceId}
              </span>
            </div>
            {item.title && (
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                {item.title}
              </h3>
            )}
            <p className={`text-sm leading-relaxed font-normal ${
              currentStatus === 'dismissed' ? 'line-through text-slate-500' : 'text-slate-300'
            }`}>
              {item.findingReason}
            </p>

            {item.performanceImpact && (
              <div className="text-xs text-cyan-300 bg-cyan-950/30 border border-cyan-800/40 rounded-lg px-3 py-1.5 flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <span><strong className="text-white">Performance &amp; Architecture Impact:</strong> {item.performanceImpact}</span>
              </div>
            )}

            {remediationMsg && (
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-800/50">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{remediationMsg}</span>
              </div>
            )}

            {remediationError && (
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-rose-950/60 text-rose-300 border border-rose-800/50">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>{remediationError}</span>
              </div>
            )}
          </div>

          <div className="flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-start pl-0 sm:pl-4 sm:border-l border-slate-800 min-w-[140px]">
            <div>
              <span className={`text-xl font-bold ${
                currentStatus === 'dismissed' ? 'line-through text-slate-500' : 'text-emerald-400'
              }`}>
                ${item.estimatedMonthlySavingsUsd.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400"> /mo</span>
            </div>
            <span className="text-xs text-slate-500 mt-0.5">
              ${annualSavings.toLocaleString()} /yr saved
            </span>
          </div>
        </div>

        {/* Action Bar */}
        <div className="mt-4 pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-3 text-xs text-slate-400">
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              <span>Zero Downtime &bull; Procedure, Pros &amp; Caveats Included</span>
            </div>

            {/* Implementation Status Selector */}
            <div className="flex items-center space-x-1.5 pl-3 border-l border-slate-800">
              <span className="hidden sm:inline text-[11px] text-slate-500">Status:</span>
              <select
                value={currentStatus}
                onChange={(e) => handleStatusUpdate(e.target.value as PlaybookStatus)}
                className="bg-slate-800/80 border border-slate-700 hover:border-slate-600 text-slate-200 text-xs rounded-md px-2 py-1 outline-none focus:ring-1 focus:ring-blue-500 font-medium cursor-pointer"
                aria-label="Change implementation status"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="implemented">Implemented</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* 1-Click Autopilot Fix Button */}
            {item.category === 'quick_win' && !remediated && currentStatus !== 'implemented' && (
              <ActionButton
                variant="emerald"
                size="sm"
                loading={remediating}
                success={remediated}
                icon={<Zap className="w-3.5 h-3.5" />}
                onClick={handleApplyFix}
              >
                {remediating ? 'Applying Fix...' : 'Apply Fix Now (1-Click)'}
              </ActionButton>
            )}

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center space-x-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
            >
              <span>{isExpanded ? 'Hide Procedure, Pros/Cons & Code' : 'View Procedure, Pros/Cons & Code'}</span>
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded Code & DevOps Advisory Drawer */}
      {isExpanded && (
        <div className="bg-slate-950 border-t border-slate-800 p-5 space-y-4 animate-in fade-in duration-200">
          {/* Step-by-Step Procedure */}
          {item.procedureSteps && item.procedureSteps.length > 0 && (
            <div className="rounded-xl bg-slate-900/80 border border-blue-500/20 p-3.5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" />
                <span>Step-by-Step DevOps Execution Procedure</span>
              </div>
              <ol className="space-y-1.5 text-xs text-slate-200 list-decimal list-inside">
                {item.procedureSteps.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {step.replace(/^\d+\.\s*/, '')}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Pros & Caveats Grid */}
          {((item.pros && item.pros.length > 0) || (item.consAndCaveats && item.consAndCaveats.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {item.pros && item.pros.length > 0 && (
                <div className="rounded-xl bg-emerald-950/20 border border-emerald-800/40 p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Pros, Savings &amp; Performance Gains</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-200">
                    {item.pros.map((pro, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.consAndCaveats && item.consAndCaveats.length > 0 && (
                <div className="rounded-xl bg-amber-950/20 border border-amber-800/40 p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Cons, Caveats &amp; Production Guardrails</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-200">
                    {item.consAndCaveats.map((con, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="text-amber-400 font-bold mt-0.5">⚠</span>
                        <span>{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* External Reference Citations */}
          {item.referenceLinks && item.referenceLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
              <span className="text-[11px] font-semibold text-slate-400">Industry References:</span>
              {item.referenceLinks.map((ref, idx) => (
                <a
                  key={idx}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800 transition-colors"
                >
                  <span>{ref.label}</span>
                  <span>↗</span>
                </a>
              ))}
            </div>
          )}

          <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
            <button
              onClick={() => setActiveTab('cli')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'cli'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>AWS CLI</span>
            </button>

            <button
              onClick={() => setActiveTab('terraform')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'terraform'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Terraform IaC</span>
            </button>

            <button
              onClick={() => setActiveTab('console')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'console'
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>AWS Console Guide</span>
            </button>
          </div>

          <CodeBlock
            code={currentSnippet}
            language={activeTab === 'terraform' ? 'hcl' : activeTab === 'cli' ? 'bash' : 'markdown'}
            showCopy={true}
          />
        </div>
      )}
    </div>
  );
}
