'use client';

import React, { useState } from 'react';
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

export interface PlaybookProps {
  id: string;
  resourceId: string;
  resourceType: string;
  category: string;
  riskLevel: string;
  estimatedMonthlySavingsUsd: number;
  findingReason: string;
  cliPlaybook?: string | null;
  terraformPlaybook?: string | null;
  consolePlaybook?: string | null;
}

export default function PlaybookCard({ item }: { item: PlaybookProps }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'cli' | 'terraform' | 'console'>('cli');
  const [copied, setCopied] = useState(false);

  // 1-Click Remediation State
  const [remediating, setRemediating] = useState(false);
  const [remediated, setRemediated] = useState(false);
  const [remediationMsg, setRemediationMsg] = useState<string | null>(null);
  const [remediationError, setRemediationError] = useState<string | null>(null);

  const annualSavings = Math.round(item.estimatedMonthlySavingsUsd * 12);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
        setRemediationError(data.error || 'Remediation failed');
      } else {
        setRemediated(true);
        setRemediationMsg(data.result?.message || 'Resource upgraded successfully!');
      }
    } catch (err: any) {
      setRemediationError(err.message || 'Error executing remediation');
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

  return (
    <div className={`bg-slate-900/90 border rounded-xl overflow-hidden transition-all duration-200 ${
      remediated ? 'border-emerald-500/50 bg-emerald-950/10' : 'border-slate-800 hover:border-slate-700'
    }`}>
      <div className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {getCategoryBadge(item.category)}
              {getRiskBadge(item.riskLevel)}
              <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                {item.resourceType}: {item.resourceId}
              </span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed font-normal">
              {item.findingReason}
            </p>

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
              <span className="text-xl font-bold text-emerald-400">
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
          <div className="flex items-center space-x-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Zero Downtime &bull; Verified Playbook</span>
          </div>

          <div className="flex items-center space-x-2">
            {/* 1-Click Autopilot Fix Button */}
            {item.category === 'quick_win' && !remediated && (
              <button
                onClick={handleApplyFix}
                disabled={remediating}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow transition-all"
              >
                {remediating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Zap className="w-3.5 h-3.5 text-emerald-200" />
                )}
                <span>{remediating ? 'Applying Fix...' : 'Apply Fix Now (1-Click)'}</span>
              </button>
            )}

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center space-x-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
            >
              <span>{isExpanded ? 'Hide Code' : 'View Code & CLI'}</span>
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded Code Drawer */}
      {isExpanded && (
        <div className="bg-slate-950 border-t border-slate-800 p-5 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center space-x-2">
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

            <button
              onClick={() => handleCopy(currentSnippet)}
              className="flex items-center space-x-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <pre className="p-4 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed">
            <code>{currentSnippet}</code>
          </pre>
        </div>
      )}
    </div>
  );
}
