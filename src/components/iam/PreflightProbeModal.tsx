'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Terminal,
  Activity,
  Layers,
  Server,
  Zap,
} from 'lucide-react';
import { PreflightReport, PreflightProbeItem } from '@/lib/aws/preflight-probe';

interface PreflightProbeModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: PreflightReport | null;
  loading: boolean;
  onRetry: () => void;
  onProceed: () => void;
}

export default function PreflightProbeModal({
  isOpen,
  onClose,
  report,
  loading,
  onRetry,
  onProceed,
}: PreflightProbeModalProps) {
  const [expandedProbeId, setExpandedProbeId] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Live Pre-Flight AWS Permission Sentinel
                {report && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      report.overallSuccess
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {report.overallSuccess ? '100% Validated' : `${report.scorePercent}% Passed`}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Probing 6 AWS services in real time before onboarding account.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
              <div className="text-sm font-semibold text-slate-200">Executing live AWS service probes...</div>
              <p className="text-xs text-slate-500">Testing STS trust policy, Cost Explorer, EC2, RDS, S3, & CloudWatch</p>
            </div>
          ) : report ? (
            <>
              {/* Account Meta Bar */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Target Account</span>
                  <span className="font-mono font-semibold text-slate-200">{report.accountId}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Operating Region</span>
                  <span className="font-mono font-semibold text-slate-200">{report.region}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Total Probe Latency</span>
                  <span className="font-mono font-semibold text-cyan-300">{report.totalDurationMs} ms</span>
                </div>
              </div>

              {/* Probes Checklist */}
              <div className="space-y-2">
                {report.probes.map((probe) => {
                  const isExpanded = expandedProbeId === probe.id;
                  const isPassed = probe.status === 'passed';
                  const isWarning = probe.status === 'warning';

                  return (
                    <div
                      key={probe.id}
                      className={`rounded-xl border transition-all ${
                        isPassed
                          ? 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                          : isWarning
                          ? 'bg-amber-950/20 border-amber-500/30'
                          : 'bg-rose-950/20 border-rose-500/40'
                      }`}
                    >
                      <div
                        onClick={() => setExpandedProbeId(isExpanded ? null : probe.id)}
                        className="p-3.5 flex items-center justify-between cursor-pointer select-none"
                      >
                        <div className="flex items-center space-x-3">
                          {isPassed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          ) : isWarning ? (
                            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                          )}

                          <div>
                            <div className="font-semibold text-white flex items-center gap-2">
                              <span>{probe.service}</span>
                              <code className="text-[10px] text-slate-500 font-mono font-normal">
                                {probe.requiredAction}
                              </code>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">{probe.details}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <span className="text-[10px] font-mono text-slate-500">{probe.latencyMs}ms</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {/* Expandable Fix Drawer */}
                      {isExpanded && probe.fixSnippet && (
                        <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-800/60 space-y-2 text-[11px] bg-slate-950/40">
                          <div className="flex items-center justify-between text-amber-300 font-semibold">
                            <span>🔧 1-Click Fix: {probe.fixSnippet.action}</span>
                            <button
                              onClick={() => handleCopy(probe.fixSnippet!.awsCliCommand, probe.id)}
                              className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-white"
                            >
                              {copiedCmd === probe.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedCmd === probe.id ? 'Copied CLI Command' : 'Copy CLI Command'}</span>
                            </button>
                          </div>

                          <div className="p-2 rounded bg-black/60 font-mono text-[10px] text-slate-300 overflow-x-auto border border-slate-800">
                            {probe.fixSnippet.awsCliCommand}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-slate-400">No probe report available.</div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <button
            onClick={onRetry}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-Run Pre-Flight Probes
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-slate-400 hover:text-white text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onProceed}
              disabled={loading || report?.probesFailed! > 0}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition-all disabled:opacity-50"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Confirm & Save Connection
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
