'use client';

import React, { useState, useEffect } from 'react';
import {
  Zap,
  Cpu,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Copy,
  Check,
  Terminal,
  FileCode,
  Layers,
  Search,
  Filter,
  RefreshCw,
  Server,
  ArrowRight,
  TrendingDown,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import {
  LambdaFunction,
  ApiGatewayEndpoint,
  ServerlessRecommendation,
  ServerlessFleetSummary,
} from '@/lib/serverless/types';

export default function ServerlessTunerPage() {
  const [activeTab, setActiveTab] = useState<'lambda' | 'apigateway'>('lambda');
  const [functions, setFunctions] = useState<LambdaFunction[]>([]);
  const [apis, setApis] = useState<ApiGatewayEndpoint[]>([]);
  const [recommendations, setRecommendations] = useState<ServerlessRecommendation[]>([]);
  const [summary, setSummary] = useState<ServerlessFleetSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Selected State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEnv, setSelectedEnv] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/serverless-tuner');
        const data = await res.json();
        if (data.functions) setFunctions(data.functions);
        if (data.apis) setApis(data.apis);
        if (data.recommendations) setRecommendations(data.recommendations);
        if (data.summary) setSummary(data.summary);
      } catch (err) {
        console.error('Failed to load serverless tuner data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredFunctions = functions.filter((f) => {
    if (selectedEnv !== 'all' && f.environment !== selectedEnv) return false;
    if (searchQuery && !f.functionName.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const filteredApis = apis.filter((a) => {
    if (selectedEnv !== 'all' && a.environment !== selectedEnv) return false;
    if (searchQuery && !a.apiName.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      <PageHeader
        title="AWS Lambda & Serverless Cost Tuner"
        description="CloudWatch memory rightsizing, ARM64 Graviton function modernization, and API Gateway REST ➔ HTTP migration."
        badge="Compute & Serverless"
      />

      {/* Metrics Radar Cockpit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Serverless Spend</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            ${summary?.totalMonthlySpendUsd.toFixed(2)}
            <span className="text-xs font-normal text-slate-400"> / mo</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Across {summary?.totalFunctions} functions & {summary?.totalApiGateways} API gateways
          </div>
        </div>

        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-5 space-y-1 bg-emerald-950/10">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-semibold">
            <span>Potential Monthly Savings</span>
            <TrendingDown className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono">
            +${summary?.potentialMonthlySavingsUsd.toFixed(2)}
            <span className="text-xs font-normal text-emerald-300"> / mo</span>
          </div>
          <div className="text-[11px] text-emerald-300/80">
            {summary && summary.totalMonthlySpendUsd > 0
              ? `${Math.round((summary.potentialMonthlySavingsUsd / summary.totalMonthlySpendUsd) * 100)}% monthly cost reduction`
              : 'Zero waste detected'}
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>ARM64 Graviton Adoption</span>
            <Cpu className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {summary?.gravitonAdoptionPercent}%
          </div>
          <div className="text-[11px] text-slate-400">
            20% direct price reduction for ARM64 runtimes
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Over-Allocated Memory</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-300 font-mono">
            {summary?.overProvisionedMemoryCount} of {summary?.totalFunctions}
          </div>
          <div className="text-[11px] text-slate-400">
            Functions with &gt;30% unused allocated RAM
          </div>
        </div>
      </div>

      {/* Main Tabs & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('lambda')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'lambda'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>AWS Lambda Functions</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono">
              {functions.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('apigateway')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'apigateway'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Amazon API Gateway</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono">
              {apis.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Search functions or APIs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:border-blue-500 w-44 sm:w-56"
            />
          </div>

          <select
            value={selectedEnv}
            onChange={(e) => setSelectedEnv(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:border-blue-500"
          >
            <option value="all">All Environments</option>
            <option value="production">Production</option>
            <option value="staging">Staging</option>
            <option value="development">Development</option>
          </select>
        </div>
      </div>

      {/* Tab 1: AWS Lambda Functions */}
      {activeTab === 'lambda' && (
        <div className="space-y-3">
          {filteredFunctions.map((fn) => {
            const isExpanded = expandedId === fn.functionName;
            const fnRecs = recommendations.filter((r) => r.resourceId === fn.functionName);
            const isOverAllocated = fn.p99MemoryUsedMb * 1.25 <= fn.memorySizeMb * 0.70;
            const isGraviton = fn.architecture === 'arm64';
            const memPercentUsed = Math.min(100, Math.round((fn.p99MemoryUsedMb / fn.memorySizeMb) * 100));

            return (
              <div
                key={fn.functionName}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition"
              >
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono">
                        {fn.runtime}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                        {fn.environment.toUpperCase()}
                      </span>
                      {isGraviton ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                          <Cpu className="w-3 h-3" />
                          ARM64 Graviton2 (-20%)
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          x86_64
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white font-mono truncate">
                      {fn.functionName}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-500 truncate max-w-md">
                      {fn.functionArn}
                    </div>

                    {/* Memory Allocation Meter */}
                    <div className="space-y-1 pt-1 max-w-md">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          Peak p99: <strong className="text-white">{fn.p99MemoryUsedMb} MB</strong> of{' '}
                          {fn.memorySizeMb} MB allocated
                        </span>
                        <span className={isOverAllocated ? 'text-amber-400 font-semibold' : 'text-slate-400'}>
                          {memPercentUsed}% used
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all ${
                            isOverAllocated ? 'bg-amber-400' : 'bg-blue-500'
                          }`}
                          style={{ width: `${memPercentUsed}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right side stats & action */}
                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-800">
                    <div className="text-left lg:text-right">
                      <div className="text-xs text-slate-400">
                        {(fn.monthlyInvocations / 1_000_000).toFixed(1)}M invocations &bull; {fn.averageDurationMs}ms
                      </div>
                      <div className="text-sm font-bold text-slate-200 font-mono">
                        ${fn.monthlyCostUsd.toFixed(2)}/mo
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {fnRecs.length > 0 && (
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                          +${fnRecs.reduce((s, r) => s + r.monthlySavingsUsd, 0).toFixed(2)}/mo savings
                        </span>
                      )}

                      <button
                        onClick={() => setExpandedId(isExpanded ? null : fn.functionName)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                      >
                        {isExpanded ? 'Hide Optimizations' : `Inspect (${fnRecs.length})`}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Recommendations Drawer */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-800 bg-slate-950/60 space-y-4 animate-in fade-in duration-150">
                    {fnRecs.length === 0 ? (
                      <div className="text-xs text-slate-400">
                        No immediate rightsizing opportunities detected. Function is operating within optimal parameters.
                      </div>
                    ) : (
                      fnRecs.map((rec) => (
                        <div
                          key={rec.id}
                          className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                                  {rec.type === 'memory_rightsizing'
                                    ? 'Memory Rightsizing'
                                    : rec.type === 'graviton_arm64'
                                    ? 'Graviton2 Modernization'
                                    : 'Concurrency Optimization'}
                                </span>
                                <span className="text-xs text-slate-400 font-semibold">{rec.risk}</span>
                              </div>
                              <h4 className="text-sm font-bold text-white">{rec.title}</h4>
                              <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                                {rec.description}
                              </p>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-sm font-black text-emerald-400 font-mono">
                                +${rec.monthlySavingsUsd.toFixed(2)}/mo
                              </span>
                              <span className="text-[10px] text-slate-400 block font-normal">
                                {rec.savingsPercent}% reduction
                              </span>
                            </div>
                          </div>

                          {/* Code Tabs */}
                          <div className="pt-2 border-t border-slate-800/80 space-y-2">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                              <span className="font-semibold flex items-center gap-1.5">
                                <Terminal className="w-3.5 h-3.5 text-blue-400" />
                                AWS CLI Update Command
                              </span>
                              <button
                                onClick={() => handleCopy(rec.id, rec.cliPlaybook)}
                                className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
                              >
                                {copiedId === rec.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>{copiedId === rec.id ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                            <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto leading-5">
                              {rec.cliPlaybook}
                            </pre>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Amazon API Gateway */}
      {activeTab === 'apigateway' && (
        <div className="space-y-4">
          {/* Comparison Info Card */}
          <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-indigo-950/30 border border-blue-500/30 rounded-2xl p-6 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  Ingress Cost Arbitrage
                </span>
                <h3 className="text-lg font-bold text-white">
                  v1 REST APIs ($3.50/M) ➔ v2 HTTP APIs ($1.00/M)
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Amazon API Gateway HTTP APIs are purpose-built for serverless proxies, offering{' '}
                  <strong className="text-white">71.4% lower request costs</strong>, built-in OIDC/JWT authorizers,
                  native CORS, and lower latency compared to legacy REST APIs.
                </p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 text-center shrink-0">
                <span className="text-[10px] text-slate-400 block font-semibold">Immediate Savings</span>
                <span className="text-2xl font-black text-emerald-400 font-mono">71% Cut</span>
                <span className="text-[10px] text-slate-400 block">per million requests</span>
              </div>
            </div>
          </div>

          {/* API Gateway Endpoints List */}
          <div className="space-y-3">
            {filteredApis.map((api) => {
              const apiRec = recommendations.find((r) => r.resourceId === api.apiName);
              const isRest = api.apiType === 'REST';

              return (
                <div
                  key={api.apiId}
                  className={`bg-slate-900/90 border rounded-2xl p-5 space-y-4 transition ${
                    isRest ? 'border-amber-500/30' : 'border-slate-800'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded font-mono ${
                            isRest
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {api.apiType} API
                        </span>
                        <span className="text-xs text-slate-400 font-mono">{api.environment.toUpperCase()}</span>
                      </div>
                      <h4 className="text-base font-bold text-white font-mono">{api.apiName}</h4>
                      <div className="text-xs text-slate-400">
                        {(api.monthlyRequests / 1_000_000).toFixed(1)}M requests/mo &bull; ID: {api.apiId}
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-sm font-bold text-slate-200 font-mono">
                        ${api.monthlyCostUsd.toFixed(2)}/mo
                      </div>
                      {apiRec && (
                        <div className="text-xs font-bold text-emerald-400">
                          +${apiRec.monthlySavingsUsd.toFixed(2)}/mo savings with HTTP API
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Playbook for REST API */}
                  {apiRec && (
                    <div className="pt-3 border-t border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-semibold flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5 text-blue-400" />
                          AWS CLI: Provision HTTP API Target
                        </span>
                        <button
                          onClick={() => handleCopy(api.apiId, apiRec.cliPlaybook)}
                          className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
                        >
                          {copiedId === api.apiId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === api.apiId ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto leading-5">
                        {apiRec.cliPlaybook}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
