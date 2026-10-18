'use client';

import React, { useState } from 'react';
import { PullRequestCandidate, GitRepoConfig, PrDispatchResult } from '@/lib/gitops/types';
import { 
  GitPullRequest, 
  GitBranch, 
  CheckCircle2, 
  ArrowRight, 
  ExternalLink, 
  FileCode, 
  DollarSign, 
  Zap, 
  Lock, 
  ShieldCheck, 
  Terminal, 
  Sparkles, 
  Check, 
  Copy, 
  ChevronDown, 
  ChevronUp, 
  Github, 
  Loader2 
} from 'lucide-react';

interface GitOpsPrCenterProps {
  initialCandidates: PullRequestCandidate[];
  repoConfig?: GitRepoConfig;
}

export function GitOpsPrCenter({ initialCandidates, repoConfig }: GitOpsPrCenterProps) {
  const [candidates, setCandidates] = useState<PullRequestCandidate[]>(initialCandidates);
  const [selectedPrId, setSelectedPrId] = useState<string>(initialCandidates[0]?.id || '');
  const [activeView, setActiveView] = useState<'diff' | 'markdown'>('diff');
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [dispatchResults, setDispatchResults] = useState<Record<string, PrDispatchResult>>({});
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const selectedPr = candidates.find((c) => c.id === selectedPrId) || candidates[0];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleDispatchPr = async (candidateId: string) => {
    setDispatchingId(candidateId);
    try {
      const res = await fetch('/api/gitops/pull-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId, action: 'dispatch' }),
      });
      const data: PrDispatchResult = await res.json();
      if (data.success) {
        setDispatchResults((prev) => ({ ...prev, [candidateId]: data }));
        setCandidates((prev) =>
          prev.map((c) =>
            c.id === candidateId
              ? { ...c, status: 'dispatched', prUrl: data.prUrl, prNumber: data.prNumber }
              : c
          )
        );
      }
    } catch (e) {
      console.error('Failed to dispatch PR:', e);
    } finally {
      setDispatchingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-cyan-950/30 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1 rounded bg-cyan-500/20 text-cyan-400">
                <GitPullRequest className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Level 4 No-Ops Automation
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              GitOps Engine: Autonomous Infrastructure Pull Requests
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Transforms architectural findings into ready-to-merge Terraform Pull Requests with zero manual editing.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Connected Git Repository</span>
              <div className="text-xs font-mono font-bold text-cyan-400 flex items-center gap-1.5 mt-0.5">
                <Github className="w-3.5 h-3.5" />
                <span>{repoConfig ? `${repoConfig.owner}/${repoConfig.repo}` : 'acme-corp/infra-terraform'}</span>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <span className="text-[10px] uppercase font-bold text-emerald-400 block">Total PR Savings</span>
              <div className="text-base font-extrabold text-emerald-400">
                +${candidates.reduce((sum, c) => sum + c.monthlySavingsUsd, 0).toFixed(2)}/mo
              </div>
            </div>
          </div>
        </div>

        {/* PR Selection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-5">
          {candidates.map((pr) => {
            const isSelected = pr.id === selectedPrId;
            const dispatchResult = dispatchResults[pr.id];
            const isDispatched = pr.status === 'dispatched' || Boolean(dispatchResult);

            return (
              <button
                key={pr.id}
                onClick={() => setSelectedPrId(pr.id)}
                className={`p-3.5 rounded-xl text-left transition-all border flex flex-col justify-between ${
                  isSelected
                    ? 'bg-slate-800/90 border-cyan-500/60 shadow-md shadow-cyan-950/40'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {pr.service}
                    </span>
                    <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                      pr.safetyTier === 'Zero Downtime'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {pr.safetyTier}
                    </span>
                  </div>

                  <h4 className="text-xs font-semibold text-white line-clamp-2 leading-snug">
                    {pr.title}
                  </h4>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-400">
                    +${pr.monthlySavingsUsd.toFixed(2)}/mo
                  </span>
                  {isDispatched ? (
                    <span className="text-[10px] font-semibold text-cyan-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      PR #{pr.prNumber || dispatchResult?.prNumber}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500">Ready</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected PR Detail View */}
      {selectedPr && (
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Branch: {selectedPr.branchName}
                </span>
                <span className="text-xs text-slate-400">&bull;</span>
                <span className="text-xs text-slate-400">Target: {selectedPr.targetBranch}</span>
                <span className="text-xs text-slate-400">&bull;</span>
                <span className="text-xs font-semibold text-emerald-400">
                  +${selectedPr.monthlySavingsUsd.toFixed(2)}/mo (+${selectedPr.annualSavingsUsd.toFixed(2)}/yr)
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">{selectedPr.title}</h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex p-0.5 rounded-lg bg-slate-950 border border-slate-800">
                <button
                  onClick={() => setActiveView('diff')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                    activeView === 'diff' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" />
                  Unified Diff
                </button>
                <button
                  onClick={() => setActiveView('markdown')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                    activeView === 'markdown' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  PR Description
                </button>
              </div>

              {selectedPr.status === 'dispatched' || dispatchResults[selectedPr.id] ? (
                <a
                  href={selectedPr.prUrl || dispatchResults[selectedPr.id]?.prUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  View PR on GitHub
                  <ExternalLink className="w-3 h-3 ml-0.5" />
                </a>
              ) : (
                <button
                  onClick={() => handleDispatchPr(selectedPr.id)}
                  disabled={dispatchingId === selectedPr.id}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold shadow-sm shadow-cyan-950/50 transition-all inline-flex items-center gap-1.5"
                >
                  {dispatchingId === selectedPr.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Dispatching to Git...
                    </>
                  ) : (
                    <>
                      <GitPullRequest className="w-4 h-4" />
                      Dispatch PR to GitHub
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Unified Diff View */}
          {activeView === 'diff' && (
            <div className="space-y-4">
              {selectedPr.files.map((file, idx) => (
                <div key={idx} className="rounded-xl border border-slate-800 overflow-hidden bg-slate-950">
                  <div className="px-4 py-2.5 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="font-mono font-semibold text-slate-200">{file.filePath}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-emerald-400 font-mono">+{file.linesAdded} lines</span>
                      <span className="text-[11px] text-rose-400 font-mono">-{file.linesRemoved} lines</span>
                      <button
                        onClick={() => handleCopy(file.unifiedDiff, `diff-${idx}`)}
                        className="text-slate-400 hover:text-slate-200 flex items-center gap-1 text-[11px]"
                      >
                        {copiedText === `diff-${idx}` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy Diff
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <pre className="p-4 text-[11px] font-mono leading-relaxed overflow-x-auto text-slate-300">
                    {file.unifiedDiff.split('\n').map((line, lineIdx) => {
                      const isAdded = line.startsWith('+') && !line.startsWith('+++');
                      const isRemoved = line.startsWith('-') && !line.startsWith('---');
                      const isHeader = line.startsWith('@@') || line.startsWith('---') || line.startsWith('+++');

                      return (
                        <div
                          key={lineIdx}
                          className={`${
                            isAdded
                              ? 'bg-emerald-500/15 text-emerald-300 -mx-4 px-4 py-0.5'
                              : isRemoved
                              ? 'bg-rose-500/15 text-rose-300 -mx-4 px-4 py-0.5'
                              : isHeader
                              ? 'text-cyan-400 font-semibold'
                              : 'text-slate-400'
                          }`}
                        >
                          {line}
                        </div>
                      );
                    })}
                  </pre>
                </div>
              ))}
            </div>
          )}

          {/* PR Markdown Body View */}
          {activeView === 'markdown' && (
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 leading-relaxed font-sans space-y-3 whitespace-pre-wrap">
              {selectedPr.prBodyMarkdown}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
