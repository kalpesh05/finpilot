'use client';

import React, { useState, useEffect } from 'react';
import {
  Globe,
  Zap,
  TrendingDown,
  DollarSign,
  Activity,
  Layers,
  ShieldCheck,
  FileCode,
  Sliders,
  Copy,
  Check,
  X,
  RefreshCw,
  Sparkles,
  ArrowRight,
  Shield,
  Radio,
  CheckCircle2,
  Clock,
  Compass,
} from 'lucide-react';
import {
  EdgeOptimizerSummary,
  RoutingStrategyComparison,
  GlobalRegionLatency,
} from '@/lib/edge-optimizer/types';
import {
  generateTerraformCloudFrontOriginShield,
  generateTerraformGlobalAccelerator,
  generateTerraformRoute53Lbr,
  generateCliEdgeCommand,
} from '@/lib/edge-optimizer/edge-engine';

export default function EdgeOptimizerPage() {
  const [summary, setSummary] = useState<EdgeOptimizerSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [trafficGb, setTrafficGb] = useState<number>(18500);
  const [cachePercent, setCachePercent] = useState<number>(68);
  const [enableOriginShield, setEnableOriginShield] = useState<boolean>(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'cf' | 'ga' | 'r53' | 'cli'>('cf');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetchEdgeSummary();
  }, [trafficGb, cachePercent, enableOriginShield]);

  const fetchEdgeSummary = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        trafficGb: trafficGb.toString(),
        cachePercent: cachePercent.toString(),
        enableOriginShield: enableOriginShield.toString(),
      });
      const res = await fetch(`/api/edge-optimizer?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch edge optimizer data:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetToBaseline = () => {
    setTrafficGb(18500);
    setCachePercent(68);
    setEnableOriginShield(true);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 via-sky-500/20 to-blue-500/20 border border-cyan-500/30 shadow-lg shadow-cyan-500/10">
              <Globe className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  Multi-Region Latency & Egress Optimizer
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 font-semibold">
                  Origin Shield & Anycast
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Evaluate CloudFront Origin Shield economics, Route 53 latency routing, and AWS Global Accelerator packet routing.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            <FileCode className="w-3.5 h-3.5 text-purple-400" />
            IaC Edge Blueprints
          </button>
          <button
            onClick={fetchEdgeSummary}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-simulate
          </button>
        </div>
      </div>

      {/* ── Top 4 KPI Metrics ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Current Direct Egress Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Current Direct Egress Spend</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
              ${summary?.currentMonthlySpendUsd?.toLocaleString() || '1,665.00'}
            </span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Uncached @ $0.090/GB ({(summary?.monthlyTrafficVolumeGb || 18500) / 1000} TB/mo)
          </div>
        </div>

        {/* Optimized Edge Spend */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-cyan-500/30 relative overflow-hidden group hover:border-cyan-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-cyan-400 font-medium">
            <span>Optimized Edge Spend (CDN)</span>
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-cyan-400 tracking-tight font-mono">
              ${summary?.optimizedMonthlySpendUsd?.toLocaleString() || '582.75'}
            </span>
            <span className="text-xs text-cyan-400/70">/mo</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-cyan-400/80">
            <span>Blended rate:</span>
            <span className="font-semibold text-white">
              ${((summary?.optimizedMonthlySpendUsd || 582.75) / (summary?.monthlyTrafficVolumeGb || 18500)).toFixed(4)}/GB
            </span>
          </div>
        </div>

        {/* Net Monthly Savings */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-emerald-500/30 relative overflow-hidden group hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-emerald-400 font-medium">
            <span>Net Egress Savings</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-emerald-400 tracking-tight font-mono">
              +${summary?.netMonthlySavingsUsd?.toLocaleString() || '1,082.25'}
            </span>
            <span className="text-xs text-emerald-400/70">/mo</span>
          </div>
          <div className="mt-2 text-xs text-emerald-400 font-semibold">
            {summary?.savingsPercentage || 65.0}% Bandwidth Cost Cut
          </div>
        </div>

        {/* Global P95 Latency Reduction */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-indigo-500/30 relative overflow-hidden group hover:border-indigo-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-indigo-400 font-medium">
            <span>P95 Global Latency Drop</span>
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-indigo-400 tracking-tight font-mono">
              32ms
            </span>
            <span className="text-xs text-slate-400 line-through">215ms</span>
          </div>
          <div className="mt-2 text-xs text-indigo-400/80">
            {summary?.speedupMultiplier || 6.7}x Faster Worldwide Response
          </div>
        </div>
      </div>

      {/* ── Strategy Comparison Matrix ────────────────────────────────────────── */}
      <div className="mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-cyan-400" />
              Architectural Routing Strategy Comparison
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Side-by-side evaluation of egress costs, global latency, and origin offload across AWS edge topologies.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(summary?.strategies || []).map((strat) => {
            const isWinner = strat.recommended;

            return (
              <div
                key={strat.strategy}
                className={`p-5 rounded-xl bg-[#0c1220] border flex flex-col justify-between transition-all ${
                  isWinner
                    ? 'border-cyan-500/60 shadow-xl shadow-cyan-950/20 relative'
                    : 'border-slate-800/80 hover:border-slate-700'
                }`}
              >
                {isWinner && (
                  <div className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wide shadow-md">
                    Recommended Architecture
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-bold text-white mb-1">{strat.name}</h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-4 min-h-[36px]">
                    {strat.description}
                  </p>

                  <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-2 mb-4">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs text-slate-400">Monthly Cost:</span>
                      <span className="text-base font-bold text-white font-mono">
                        ${strat.monthlyCostUsd.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-slate-400">Effective Rate:</span>
                      <span className="font-mono text-cyan-400 font-semibold">
                        ${strat.egressCostPerGbUsd}/GB
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-slate-400">P95 Global Latency:</span>
                      <span className="font-mono font-bold text-slate-200">
                        {strat.p95GlobalLatencyMs}ms
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-slate-400">Cache Hit Ratio:</span>
                      <span className="font-mono font-semibold text-emerald-400">
                        {strat.cacheHitRatioPercent}%
                      </span>
                    </div>
                  </div>

                  {/* Pros & Cons */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-slate-300">Advantages:</div>
                    <ul className="space-y-1">
                      {strat.pros.slice(0, 2).map((pro, i) => (
                        <li key={i} className="text-[11px] text-emerald-400 flex items-start gap-1.5">
                          <Check className="w-3 h-3 mt-0.5 shrink-0" />
                          <span>{pro}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/60 text-xs">
                  {strat.monthlyCostDeltaVsDirectUsd < 0 ? (
                    <div className="flex items-center gap-1 font-bold text-emerald-400">
                      <span>Saves:</span>
                      <span>${Math.abs(strat.monthlyCostDeltaVsDirectUsd).toLocaleString()}/mo</span>
                    </div>
                  ) : strat.monthlyCostDeltaVsDirectUsd === 0 ? (
                    <span className="text-slate-500">Baseline Cost</span>
                  ) : (
                    <div className="flex items-center gap-1 text-slate-400">
                      <span>Premium:</span>
                      <span className="text-amber-400 font-semibold">+${strat.monthlyCostDeltaVsDirectUsd.toLocaleString()}/mo</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Global Latency Benchmark Radar ────────────────────────────────────── */}
      <div className="mt-8 bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              Global Continental Latency Benchmarks
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulated round-trip time (RTT) from 5 worldwide markets comparing Direct vs CloudFront vs Global Accelerator.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-rose-500/80" />
              <span className="text-rose-300">Direct Internet</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-cyan-400" />
              <span className="text-cyan-300">CloudFront + Shield</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded bg-indigo-400" />
              <span className="text-indigo-300">Global Accelerator</span>
            </div>
          </div>
        </div>

        <div className="space-y-4 mt-4">
          {(summary?.regionalLatencies || []).map((region) => (
            <div key={region.regionCode} className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">{region.regionName}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-slate-800 text-slate-400">
                    {region.regionCode}
                  </span>
                </div>
                <span className="text-xs font-medium text-slate-400">
                  {region.trafficSharePercent}% Global Traffic
                </span>
              </div>

              {/* Comparative Latency Bars */}
              <div className="space-y-1.5">
                {/* Direct */}
                <div className="flex items-center gap-3 text-xs">
                  <span className="w-28 text-[11px] text-slate-400">Direct:</span>
                  <div className="flex-1 bg-slate-950 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-rose-500 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (region.directLatencyMs / 260) * 100)}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-mono font-semibold text-rose-400">
                    {region.directLatencyMs}ms
                  </span>
                </div>

                {/* CloudFront */}
                <div className="flex items-center gap-3 text-xs">
                  <span className="w-28 text-[11px] text-cyan-400 font-medium">CloudFront:</span>
                  <div className="flex-1 bg-slate-950 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-cyan-400 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (region.cloudfrontLatencyMs / 260) * 100)}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-mono font-bold text-cyan-400">
                    {region.cloudfrontLatencyMs}ms
                  </span>
                </div>

                {/* Global Accelerator */}
                <div className="flex items-center gap-3 text-xs">
                  <span className="w-28 text-[11px] text-indigo-400">Anycast:</span>
                  <div className="flex-1 bg-slate-950 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-indigo-400 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, (region.globalAcceleratorLatencyMs / 260) * 100)}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-mono text-indigo-300">
                    {region.globalAcceleratorLatencyMs}ms
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Origin Shield ROI Deep Dive ───────────────────────────────────────── */}
      {summary?.originShieldMetrics && (
        <div className="mt-8 p-5 rounded-xl bg-gradient-to-r from-cyan-950/30 via-blue-950/20 to-[#0c1220] border border-cyan-500/30 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  CloudFront Origin Shield ROI Breakdown
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Consolidates global edge PoP requests into a regional shield tier in us-east-1, shielding backend ALBs.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold font-mono">
                {summary.originShieldMetrics.roiMultiplier}x ROI Multiplier
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
            <div className="p-3.5 rounded-lg bg-black/40 border border-slate-800">
              <div className="text-[11px] text-slate-400">Origin Egress Avoided</div>
              <div className="text-lg font-bold text-white font-mono mt-1">
                {(summary.originShieldMetrics.originEgressSavedGb / 1000).toFixed(1)} TB/mo
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-black/40 border border-slate-800">
              <div className="text-[11px] text-slate-400">Avoided Origin Egress Fee</div>
              <div className="text-lg font-bold text-emerald-400 font-mono mt-1">
                +${summary.originShieldMetrics.originEgressSavingsUsd.toLocaleString()}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-black/40 border border-slate-800">
              <div className="text-[11px] text-slate-400">Origin Shield Request Cost</div>
              <div className="text-lg font-bold text-amber-400 font-mono mt-1">
                ${summary.originShieldMetrics.originShieldCostUsd.toLocaleString()}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-black/40 border border-slate-800">
              <div className="text-[11px] text-slate-400">Net Origin Shield Value</div>
              <div className="text-lg font-bold text-cyan-400 font-mono mt-1">
                +${summary.originShieldMetrics.netOriginShieldRoiUsd.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Interactive Edge Sensitivity Control Deck ─────────────────────────── */}
      <div className="mt-8 p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              What-If Edge Sensitivity Simulator
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulate traffic surges, static asset caching ratios, and Origin Shield impact in real-time.
            </p>
          </div>
          <button
            onClick={resetToBaseline}
            className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 text-xs font-semibold transition-colors"
          >
            Reset to Baseline
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Monthly Egress Traffic Volume Slider */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">Public Egress Volume</span>
                <span className="font-mono font-bold text-cyan-400">
                  {(trafficGb / 1000).toFixed(1)} TB ({trafficGb.toLocaleString()} GB)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Monthly outbound data transfer to internet users.
              </p>
            </div>
            <input
              type="range"
              min="2000"
              max="50000"
              step="1000"
              value={trafficGb}
              onChange={(e) => setTrafficGb(parseInt(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          {/* Cacheable Static Ratio Slider */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">Cacheable Content Ratio</span>
                <span className="font-mono font-bold text-emerald-400">
                  {cachePercent}% Static/Cached
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Images, JS bundles, CSS, static media, and cached API responses.
              </p>
            </div>
            <input
              type="range"
              min="10"
              max="95"
              step="5"
              value={cachePercent}
              onChange={(e) => setCachePercent(parseInt(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>

          {/* Origin Shield Toggle */}
          <div
            onClick={() => setEnableOriginShield(!enableOriginShield)}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
              enableOriginShield
                ? 'bg-cyan-950/30 border-cyan-500/60'
                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-white">Enable Origin Shield</span>
                {enableOriginShield ? (
                  <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-600" />
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Consolidates 600+ edge locations into a single centralized regional caching tier.
              </p>
            </div>
            <div className="text-xs font-mono font-bold text-cyan-400 mt-3">
              {enableOriginShield ? 'Active: Maximum Origin Offload' : 'Disabled: Edge-Only Caching'}
            </div>
          </div>
        </div>
      </div>

      {/* ── Slide-Over Drawer for IaC Blueprints ──────────────────────────────── */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-2xl bg-[#0c1220] border-l border-slate-800 h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">
                    Edge Routing IaC Blueprints
                  </h3>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Tabs */}
              <div className="flex items-center gap-2 mt-4 pb-2 border-b border-slate-800/80 text-xs font-semibold">
                <button
                  onClick={() => setDrawerTab('cf')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    drawerTab === 'cf'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  CloudFront Origin Shield
                </button>
                <button
                  onClick={() => setDrawerTab('ga')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    drawerTab === 'ga'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AWS Global Accelerator
                </button>
                <button
                  onClick={() => setDrawerTab('r53')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    drawerTab === 'r53'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Route 53 LBR
                </button>
                <button
                  onClick={() => setDrawerTab('cli')}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    drawerTab === 'cli'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AWS CLI
                </button>
              </div>

              {/* Tab Content */}
              <div className="mt-4">
                {drawerTab === 'cf' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-semibold">
                        Terraform CloudFront with Origin Shield
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            generateTerraformCloudFrontOriginShield(),
                            'tf-cf'
                          )
                        }
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copiedKey === 'tf-cf' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Terraform</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[380px]">
                      {generateTerraformCloudFrontOriginShield()}
                    </pre>
                  </div>
                )}

                {drawerTab === 'ga' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-semibold">
                        Terraform AWS Global Accelerator
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            generateTerraformGlobalAccelerator(),
                            'tf-ga'
                          )
                        }
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copiedKey === 'tf-ga' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Terraform</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[380px]">
                      {generateTerraformGlobalAccelerator()}
                    </pre>
                  </div>
                )}

                {drawerTab === 'r53' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-semibold">
                        Terraform Route 53 Latency-Based Routing
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(generateTerraformRoute53Lbr(), 'tf-r53')
                        }
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copiedKey === 'tf-r53' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Terraform</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[380px]">
                      {generateTerraformRoute53Lbr()}
                    </pre>
                  </div>
                )}

                {drawerTab === 'cli' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-300 font-semibold">
                        AWS CLI Edge Invalidation
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(generateCliEdgeCommand(), 'cli-edge')
                        }
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        {copiedKey === 'cli-edge' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy CLI</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto whitespace-pre-wrap">
                      {generateCliEdgeCommand()}
                    </pre>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Strict Read-Only AWS Guarantee</span>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
