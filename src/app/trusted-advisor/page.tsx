'use client';

import React, { useState, useEffect } from 'react';
import {
  Award,
  ShieldCheck,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Gauge,
  Layers,
  Terminal,
  FileCode,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Info,
  Shield,
  Zap,
  Activity,
  Server,
  Database,
  Lock,
  ChevronRight,
  Sparkles,
  Sliders,
} from 'lucide-react';
import {
  TrustedAdvisorSummary,
  TrustedAdvisorCheck,
  ServiceQuotaItem,
  TrustedAdvisorPillar,
} from '@/lib/trusted-advisor/types';

export default function TrustedAdvisorPage() {
  const [data, setData] = useState<TrustedAdvisorSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'checks' | 'quotas' | 'playbooks'>('checks');
  const [selectedPillar, setSelectedPillar] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCheck, setSelectedCheck] = useState<TrustedAdvisorCheck | null>(null);
  const [simulatedTier, setSimulatedTier] = useState<'business_enterprise' | 'basic_developer'>('business_enterprise');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadData(simulatedTier);
  }, [simulatedTier]);

  async function loadData(tier: 'business_enterprise' | 'basic_developer') {
    setLoading(true);
    try {
      const res = await fetch(`/api/trusted-advisor?tier=${tier}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
        if (!selectedCheck && json.checks && json.checks.length > 0) {
          setSelectedCheck(json.checks[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load Trusted Advisor data:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const filteredChecks = (data?.checks || []).filter((c) => {
    if (selectedPillar !== 'all' && c.category !== selectedPillar) return false;
    if (selectedStatus !== 'all' && c.status !== selectedStatus) return false;
    return true;
  });

  const getPillarIcon = (pillar: TrustedAdvisorPillar) => {
    switch (pillar) {
      case 'cost_optimizing':
        return <DollarSign className="w-4 h-4 text-emerald-400" />;
      case 'security':
        return <Shield className="w-4 h-4 text-purple-400" />;
      case 'fault_tolerance':
        return <Activity className="w-4 h-4 text-blue-400" />;
      case 'performance':
        return <Zap className="w-4 h-4 text-amber-400" />;
      case 'service_limits':
        return <Gauge className="w-4 h-4 text-cyan-400" />;
      default:
        return <Award className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ok':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Passed
          </span>
        );
      case 'warning':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Warning
          </span>
        );
      case 'error':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center gap-1">
            <XCircle className="w-3 h-3" /> Action Required
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-500/10 border border-slate-500/30 text-slate-400">
            N/A
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                AWS Trusted Advisor & Service Quota Sentinel
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Official AWS 5-pillar architectural audits, recoverable cost leaks, security posture checks, and proactive Service Quota exhaustion radar.
              </p>
              {data?.awsAccountId && (
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    AWS Account: {data.awsAccountName || 'Active Account'} ({data.awsAccountId})
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Support Tier Simulator Switcher */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setSimulatedTier('business_enterprise')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                simulatedTier === 'business_enterprise'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Enterprise Tier
            </button>
            <button
              onClick={() => setSimulatedTier('basic_developer')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                simulatedTier === 'basic_developer'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Basic Tier
            </button>
          </div>

          <button
            onClick={() => loadData(simulatedTier)}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/60 hover:bg-slate-800 text-slate-200 text-sm font-medium transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Support Tier Banner Alert */}
      {data?.supportTier.tier === 'basic_developer' ? (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <span className="font-semibold text-white">Basic / Developer Support Tier Detected: </span>
            {data.supportTier.note}{' '}
            <a
              href="https://aws.amazon.com/premiumsupport/plans/"
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 underline font-semibold hover:text-amber-300 inline-flex items-center gap-1 ml-1"
            >
              View AWS Support Plans <ExternalLink className="w-3.5 h-3.5 inline" />
            </a>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <span className="font-semibold text-white">Direct AWS Trusted Advisor API Connected: </span>
            {data?.supportTier.note}
          </div>
        </div>
      )}

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Advisor Health Score</span>
            <Award className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight flex items-baseline gap-2">
            {data?.overallScore ?? '--'}
            <span className="text-xs font-normal text-slate-400">/ 100</span>
          </div>
          <div className="text-xs text-emerald-400 mt-2 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Strong Governance Posture
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Potential Savings</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-emerald-400 tracking-tight">
            ${(data?.totalPotentialSavingsUsd ?? 0).toFixed(2)}
            <span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <div className="text-xs text-slate-400 mt-2">
            ${((data?.totalPotentialSavingsUsd ?? 0) * 12).toFixed(0)}/yr recoverable waste
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Critical Actions</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-bold text-rose-400 tracking-tight">
            {data?.checksError ?? 0}
          </div>
          <div className="text-xs text-rose-400 mt-2 font-medium">
            Port 22 open & Single-AZ DB
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Warnings</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold text-amber-400 tracking-tight">
            {data?.checksWarning ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            Idle EC2 & unattached EBS
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Quotas At Risk</span>
            <Gauge className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight">
            {data?.quotasAtRiskCount ?? 0}
          </div>
          <div className="text-xs text-cyan-400 mt-2 font-medium">
            EC2 vCPUs at 90.6% limit
          </div>
        </div>
      </div>

      {/* 5-Pillar Scoreboard Cards */}
      {data?.pillars && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Object.values(data.pillars).map((p) => {
            const isSelected = selectedPillar === p.pillar;
            return (
              <button
                key={p.pillar}
                onClick={() => setSelectedPillar(isSelected ? 'all' : p.pillar)}
                className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                  isSelected
                    ? 'bg-slate-900 border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                    : 'bg-slate-900/40 border-slate-800 hover:bg-slate-900/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    {getPillarIcon(p.pillar)}
                    <span className="text-xs font-bold text-slate-200 leading-none">
                      {p.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {p.passed}/{p.total}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px]">
                  {p.error > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 font-semibold">
                      {p.error} Red
                    </span>
                  )}
                  {p.warning > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-semibold">
                      {p.warning} Yellow
                    </span>
                  )}
                  {p.error === 0 && p.warning === 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold">
                      100% Passed
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-6">
        <button
          onClick={() => setActiveTab('checks')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'checks'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Award className="w-4 h-4" />
          Trusted Advisor Checks ({filteredChecks.length})
        </button>
        <button
          onClick={() => setActiveTab('quotas')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'quotas'
              ? 'border-cyan-500 text-cyan-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Gauge className="w-4 h-4" />
          Service Quotas Exhaustion Radar ({data?.serviceQuotas.length ?? 0})
        </button>
        <button
          onClick={() => setActiveTab('playbooks')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'playbooks'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Terminal className="w-4 h-4" />
          Zero-Downtime Playbooks
        </button>
      </div>

      {/* TAB 1: TRUSTED ADVISOR CHECKS */}
      {activeTab === 'checks' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/40 p-3.5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Status:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'error', label: 'Action Required' },
                { id: 'warning', label: 'Warning' },
                { id: 'ok', label: 'Passed' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setSelectedStatus(st.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    selectedStatus === st.id
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400">
              Showing <span className="font-bold text-white">{filteredChecks.length}</span> checks
            </div>
          </div>

          {/* Master-Detail Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Checks List (Left 5 Cols) */}
            <div className="lg:col-span-5 space-y-3">
              {filteredChecks.map((chk) => {
                const isSelected = selectedCheck?.id === chk.id;
                return (
                  <div
                    key={chk.id}
                    onClick={() => setSelectedCheck(chk)}
                    className={`p-4 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? 'bg-slate-900 border-emerald-500/80 shadow-lg shadow-emerald-950/20 ring-1 ring-emerald-500/40'
                        : 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-900/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        {getPillarIcon(chk.category)}
                        <span className="text-xs font-semibold text-slate-300 capitalize">
                          {chk.category.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {getStatusBadge(chk.status)}
                    </div>

                    <h3 className="text-sm font-semibold text-white leading-snug">
                      {chk.name}
                    </h3>

                    <div className="flex items-center justify-between text-xs text-slate-400 mt-2.5 pt-2.5 border-t border-slate-800/60">
                      <span>
                        {chk.resourcesSummary.flagged} flagged resource{chk.resourcesSummary.flagged !== 1 ? 's' : ''}
                      </span>
                      {chk.estimatedMonthlySavingsUsd && chk.estimatedMonthlySavingsUsd > 0 ? (
                        <span className="text-emerald-400 font-semibold">
                          +${chk.estimatedMonthlySavingsUsd.toFixed(2)}/mo savings
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Check Detail & Playbook Drawer (Right 7 Cols) */}
            <div className="lg:col-span-7">
              {selectedCheck ? (
                <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
                  <div className="border-b border-slate-800 pb-4">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        {getPillarIcon(selectedCheck.category)}
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 capitalize">
                          {selectedCheck.category.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {getStatusBadge(selectedCheck.status)}
                    </div>

                    <h2 className="text-lg font-bold text-white leading-snug">
                      {selectedCheck.name}
                    </h2>
                    <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                      {selectedCheck.description}
                    </p>

                    {selectedCheck.estimatedMonthlySavingsUsd ? (
                      <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Estimated Recoverable Savings: ${selectedCheck.estimatedMonthlySavingsUsd.toFixed(2)} / month (${(selectedCheck.estimatedMonthlySavingsUsd * 12).toFixed(0)} / year)
                      </div>
                    ) : null}
                  </div>

                  {/* Flagged Resources List */}
                  {selectedCheck.flaggedResources.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-blue-400" />
                        Flagged Resources ({selectedCheck.flaggedResources.length})
                      </h3>
                      <div className="space-y-2">
                        {selectedCheck.flaggedResources.map((res, i) => (
                          <div
                            key={i}
                            className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-mono font-bold text-cyan-300 mr-2">
                                {res.id}
                              </span>
                              <span className="text-slate-400 font-mono text-[11px]">
                                ({res.region})
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {res.details.map((det, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 font-mono text-[11px]"
                                >
                                  {det}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Remediation Playbook */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-emerald-400" />
                      1-Click Remediation Playbook
                    </h3>
                    <p className="text-xs text-slate-300">
                      {selectedCheck.remediationPlaybook.summary}
                    </p>

                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span className="font-mono text-emerald-400 flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5" /> AWS CLI Command
                        </span>
                        <button
                          onClick={() =>
                            copyToClipboard(
                              selectedCheck.remediationPlaybook.cliSnippet,
                              `cli-${selectedCheck.id}`
                            )
                          }
                          className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 transition"
                        >
                          {copiedId === `cli-${selectedCheck.id}` ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="text-xs text-slate-300 font-mono overflow-x-auto whitespace-pre p-2 bg-slate-900/60 rounded-lg">
                        {selectedCheck.remediationPlaybook.cliSnippet}
                      </pre>
                    </div>

                    {selectedCheck.remediationPlaybook.terraformSnippet && (
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span className="font-mono text-blue-400 flex items-center gap-1.5">
                            <FileCode className="w-3.5 h-3.5" /> Terraform HCL Fix
                          </span>
                          <button
                            onClick={() =>
                              copyToClipboard(
                                selectedCheck.remediationPlaybook.terraformSnippet!,
                                `tf-${selectedCheck.id}`
                              )
                            }
                            className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 transition"
                          >
                            {copiedId === `tf-${selectedCheck.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Copy
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="text-xs text-slate-300 font-mono overflow-x-auto whitespace-pre p-2 bg-slate-900/60 rounded-lg">
                          {selectedCheck.remediationPlaybook.terraformSnippet}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-slate-400">
                  Select a check to inspect flagged resources and view remediation playbooks.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SERVICE QUOTA RADAR */}
      {activeTab === 'quotas' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-200 text-sm flex items-start gap-3">
            <Gauge className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">AWS Service Quotas Exhaustion Radar: </span>
              Continuously measures resource usage against regional account limits. Quotas crossing 80% generate early warning alerts, allowing you to submit 1-click increase requests before provisioning failures impact production workloads.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(data?.serviceQuotas || []).map((quota) => (
              <div
                key={quota.quotaCode}
                className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      {quota.quotaCode} • {quota.serviceCode.toUpperCase()}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                        quota.status === 'critical'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : quota.status === 'approaching_limit'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      }`}
                    >
                      {quota.utilizationPercent}% Utilized
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{quota.quotaName}</h3>
                  <div className="text-xs text-slate-400 mt-0.5">{quota.serviceName}</div>

                  {/* Utilization Progress Bar */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-slate-300">
                        Current: <span className="font-bold text-white">{quota.currentValue.toLocaleString()}</span> {quota.unit}
                      </span>
                      <span className="text-slate-400">
                        Limit: <span className="font-bold text-slate-200">{quota.limitValue.toLocaleString()}</span> {quota.unit}
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          quota.status === 'critical'
                            ? 'bg-rose-500'
                            : quota.status === 'approaching_limit'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, quota.utilizationPercent)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 1-Click Request Increase Command */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono text-emerald-400">Request Quota Increase:</span>
                    <button
                      onClick={() => copyToClipboard(quota.cliIncreaseCommand, `quota-${quota.quotaCode}`)}
                      className="flex items-center gap-1 text-xs text-slate-300 hover:text-white transition"
                    >
                      {copiedId === `quota-${quota.quotaCode}` ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy CLI
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="text-[11px] font-mono p-2.5 rounded-lg bg-slate-950 text-slate-300 overflow-x-auto border border-slate-800">
                    {quota.cliIncreaseCommand}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ZERO-DOWNTIME PLAYBOOKS */}
      {activeTab === 'playbooks' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                  Security Hardening
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                  Zero-Downtime
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                Revoke Unrestricted Security Group Port 22/3389 Access
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Removes open-to-the-world 0.0.0.0/0 inbound rules on administrative ports and locks down ingress strictly to your authorized VPN gateway CIDR.
              </p>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto">
                aws ec2 revoke-security-group-ingress \<br />
                &nbsp;&nbsp;--group-id &lt;SG_ID&gt; --protocol tcp --port 22 --cidr 0.0.0.0/0
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  High Availability
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                  Zero-Downtime
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                Convert Single-AZ RDS Instance to Synchronous Multi-AZ
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Provisions a standby replica in an alternate Availability Zone and synchronizes replication with zero downtime, protecting against AZ outages.
              </p>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto">
                aws rds modify-db-instance \<br />
                &nbsp;&nbsp;--db-instance-identifier &lt;DB_ID&gt; \<br />
                &nbsp;&nbsp;--multi-az --apply-immediately
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
