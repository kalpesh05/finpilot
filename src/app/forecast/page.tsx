'use client';

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  Sliders,
  DollarSign,
  Calendar,
  Shield,
  FileCode,
  Copy,
  Check,
  RefreshCw,
  Zap,
  CheckCircle2,
  X,
  Layers,
  Activity,
  ArrowRight,
  TrendingDown,
  Info,
} from 'lucide-react';
import {
  ForecastSummary,
  SimulationScenario,
  DailyProjectionPoint,
} from '@/lib/forecast/types';
import {
  generateTerraformBudgets,
  generateCliBudgetCommand,
} from '@/lib/forecast/forecast-engine';
import DataProvenanceBadge from '@/components/DataProvenanceBadge';

export default function ForecastPage() {
  const [summary, setSummary] = useState<ForecastSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [growthRate, setGrowthRate] = useState<number>(0);
  const [applyWaste, setApplyWaste] = useState<boolean>(false);
  const [applySP, setApplySP] = useState<boolean>(false);
  const [newWorkload, setNewWorkload] = useState<number>(0);
  const [timeHorizon, setTimeHorizon] = useState<'30' | '90'>('30');
  const [customBudget, setCustomBudget] = useState<number | null>(null);
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetText, setBudgetText] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetchForecast();
  }, [growthRate, applyWaste, applySP, newWorkload, customBudget]);

  const fetchForecast = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        growthRate: growthRate.toString(),
        wasteReduction: applyWaste.toString(),
        savingsPlans: applySP.toString(),
        newWorkload: newWorkload.toString(),
      });
      if (customBudget && customBudget > 0) {
        params.set('targetBudget', customBudget.toString());
      }
      const res = await fetch(`/api/forecast?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch forecast:', err);
    } finally {
      setLoading(false);
    }
  };

  const resetScenario = () => {
    setGrowthRate(0);
    setApplyWaste(false);
    setApplySP(false);
    setNewWorkload(0);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Filter series based on selected time horizon (30 or 90 days)
  const daysLimit = timeHorizon === '30' ? 30 : 90;
  const activeSeries = (summary?.projectionSeries || []).slice(0, daysLimit);

  // SVG Chart Scaling
  const maxVal = Math.max(
    (summary?.targetBudgetUsd || 30000) * (timeHorizon === '30' ? 1.25 : 3.2),
    ...activeSeries.map((p) => p.p95Amount)
  );

  const chartWidth = 760;
  const chartHeight = 260;
  const paddingX = 45;
  const paddingY = 25;

  const getX = (index: number) =>
    paddingX + (index / (activeSeries.length - 1 || 1)) * (chartWidth - paddingX * 2);

  const getY = (val: number) =>
    chartHeight - paddingY - (val / (maxVal || 1)) * (chartHeight - paddingY * 2);

  const p10Path = activeSeries
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.p10Amount)}`)
    .join(' ');

  const p50Path = activeSeries
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.p50Amount)}`)
    .join(' ');

  const p80Path = activeSeries
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.p80Amount)}`)
    .join(' ');

  const p95Path = activeSeries
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.p95Amount)}`)
    .join(' ');

  // Budget line
  const budgetY = getY(summary?.targetBudgetUsd || 30000);

  const alert = summary?.overrunAlert;

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 lg:p-8">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-indigo-500/20 border border-cyan-500/30 shadow-lg shadow-cyan-500/10">
              <TrendingUp className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  FinOps Budget Forecasting & Monte Carlo
                </h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 font-semibold">
                  90-Day Probabilistic Radar
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1">
                Stochastic 1,000-iteration Monte Carlo engine incorporating historical volatility, weekend dampeners, and early budget overrun sirens.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <DataProvenanceBadge
                  origin={summary?.isRealTelemetry ? 'real_aws' : 'simulated_mock'}
                  sourceLabel={summary?.isRealTelemetry ? 'Live AWS Telemetry' : 'Demo Simulation'}
                  alwaysVisible={true}
                  size="sm"
                />
                <DataProvenanceBadge
                  origin="algorithmic"
                  sourceLabel="Monte Carlo 1,000 Iterations"
                  alwaysVisible={true}
                  size="sm"
                />
                <span className="text-xs text-slate-400 font-mono">
                  Detected Baseline: <strong className="text-white">${summary?.baselineMonthlySpendUsd?.toLocaleString() || '0'}/mo</strong> (~${summary?.baselineDailyBurnUsd?.toFixed(2) || '0'}/day)
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            <FileCode className="w-3.5 h-3.5 text-purple-400" />
            Terraform Budgets
          </button>
          <button
            onClick={fetchForecast}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-simulate
          </button>
        </div>
      </div>

      {/* ── Budget Overrun Alert Siren Banner ─────────────────────────────────── */}
      {alert && alert.status === 'critical' && (
        <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-rose-950/40 via-red-900/20 to-[#0c1220] border border-rose-500/40 shadow-xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400 mt-0.5">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-rose-400 tracking-wide uppercase">
                    Budget Overrun Early Warning Siren
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    {alert.probabilityOfBreachPercent}% BREACH PROBABILITY
                  </span>
                </div>
                <p className="text-xs text-slate-200 mt-1">
                  At current burn rate, P80 trajectory will exhaust the <span className="font-semibold text-white">${alert.targetBudgetUsd.toLocaleString()}</span> monthly budget on{' '}
                  <span className="font-bold text-rose-400 underline">Day {alert.projectedBreachDayP80} ({alert.projectedBreachDateP80})</span>, projecting a month-end deficit of <span className="font-bold text-rose-400">+${alert.projectedOverrunAmountP80.toLocaleString()}</span>.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setApplyWaste(true);
                setApplySP(true);
              }}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 whitespace-nowrap transition-all flex items-center gap-1.5 self-start md:self-auto"
            >
              <Zap className="w-3.5 h-3.5" />
              Apply Recommended Mitigations
            </button>
          </div>
        </div>
      )}

      {/* ── Key Performance Indicators (KPIs) ───────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {/* Monthly Budget Target */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 relative overflow-hidden group hover:border-slate-700 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1.5">
                Target Monthly Budget
                <button
                  onClick={() => {
                    setIsEditingBudget(!isEditingBudget);
                    setBudgetText((summary?.targetBudgetUsd || 3000).toString());
                  }}
                  className="text-[10px] text-blue-400 hover:text-blue-300 underline font-normal"
                >
                  {isEditingBudget ? 'Cancel' : 'Set Custom'}
                </button>
              </span>
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>

            {isEditingBudget ? (
              <div className="mt-2 flex items-center gap-1.5">
                <span className="text-sm text-slate-400 font-mono">$</span>
                <input
                  type="number"
                  value={budgetText}
                  onChange={(e) => setBudgetText(e.target.value)}
                  className="w-24 bg-slate-900 border border-blue-500/50 rounded px-2 py-1 text-sm font-mono text-white focus:outline-none"
                  placeholder="3000"
                />
                <button
                  onClick={() => {
                    const val = parseFloat(budgetText);
                    if (!isNaN(val) && val > 0) {
                      setCustomBudget(val);
                    }
                    setIsEditingBudget(false);
                  }}
                  className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono">
                  ${summary?.targetBudgetUsd?.toLocaleString() || '3,000.00'}
                </span>
              </div>
            )}

            <div className="mt-2 text-xs text-slate-400">
              Daily Burn Cap: ${( (summary?.targetBudgetUsd || 3000) / 30 ).toFixed(2)}/day
            </div>
          </div>

          {/* Quick Budget Presets */}
          <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center gap-1 overflow-x-auto text-[10px]">
            <span className="text-slate-500 text-[9px] mr-1">Presets:</span>
            {[2000, 2500, 3000, 4000].map((preset) => (
              <button
                key={preset}
                onClick={() => setCustomBudget(preset)}
                className={`px-1.5 py-0.5 rounded border transition-colors ${
                  summary?.targetBudgetUsd === preset
                    ? 'bg-blue-600/30 border-blue-500/50 text-blue-300 font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                ${(preset / 1000).toFixed(1)}k
              </button>
            ))}
          </div>
        </div>

        {/* P50 Expected Median */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-cyan-500/30 relative overflow-hidden group hover:border-cyan-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-cyan-400 font-medium">
            <span>P50 Expected Median</span>
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-cyan-400 tracking-tight font-mono">
              ${summary?.simulatedMonthEndP50?.toLocaleString() || '29,480.00'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-cyan-400/80">
            <span>Most likely:</span>
            <span className="font-semibold text-slate-200">
              {(
                ((summary?.simulatedMonthEndP50 || 29480) /
                  (summary?.targetBudgetUsd || 30000)) *
                100
              ).toFixed(1)}
              % of budget
            </span>
          </div>
        </div>

        {/* P80 High Overrun Risk */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-amber-500/30 relative overflow-hidden group hover:border-amber-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
            <span>P80 Risk Projection</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-amber-400 tracking-tight font-mono">
              ${summary?.simulatedMonthEndP80?.toLocaleString() || '31,850.00'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs text-amber-400/80 font-medium">
            <span>Overrun exposure:</span>
            <span className="text-rose-400 font-bold">
              +${alert?.projectedOverrunAmountP80?.toLocaleString() || '1,850.00'}
            </span>
          </div>
        </div>

        {/* P95 Tail Risk */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-rose-500/30 relative overflow-hidden group hover:border-rose-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-rose-400 font-medium">
            <span>P95 Worst-Case Tail</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-rose-400 tracking-tight font-mono">
              ${summary?.simulatedMonthEndP95?.toLocaleString() || '34,620.00'}
            </span>
          </div>
          <div className="mt-2 text-xs text-rose-400/80">
            Unbounded auto-scaling burst
          </div>
        </div>
      </div>

      {/* ── Forecast Chart & Confidence Corridors ─────────────────────────────── */}
      <div className="mt-8 bg-[#0c1220] border border-slate-800/80 rounded-xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              Monte Carlo Probabilistic Projection Corridor
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Shaded bands depict P10 (conservative), P50 (expected), P80 (probable overrun), and P95 (tail risk).
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setTimeHorizon('30')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                timeHorizon === '30'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              30-Day Outlook
            </button>
            <button
              onClick={() => setTimeHorizon('90')}
              className={`px-3 py-1 rounded font-semibold transition-all ${
                timeHorizon === '90'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              90-Day Quarter
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs mb-3 pb-3 border-b border-slate-800/60 font-medium">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-rose-500" />
            <span className="text-rose-400">P95 Worst-Case Tail</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-amber-400" />
            <span className="text-amber-400">P80 Overrun Risk</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-cyan-400" />
            <span className="text-cyan-400">P50 Expected Median</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 bg-emerald-400" />
            <span className="text-emerald-400">P10 Conservative</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 border-t-2 border-dashed border-red-500" />
            <span className="text-red-400">Monthly Budget Ceiling (${(summary?.targetBudgetUsd || 3000).toLocaleString()})</span>
          </div>
        </div>

        {/* Responsive SVG Chart */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-64 text-slate-400"
          >
            {/* Grid Lines */}
            <line
              x1={paddingX}
              y1={paddingY}
              x2={chartWidth - paddingX}
              y2={paddingY}
              stroke="#1e293b"
              strokeDasharray="4 4"
            />
            <line
              x1={paddingX}
              y1={chartHeight / 2}
              x2={chartWidth - paddingX}
              y2={chartHeight / 2}
              stroke="#1e293b"
              strokeDasharray="4 4"
            />
            <line
              x1={paddingX}
              y1={chartHeight - paddingY}
              x2={chartWidth - paddingX}
              y2={chartHeight - paddingY}
              stroke="#334155"
            />

            {/* Budget Threshold Line (Dashed) */}
            <line
              x1={paddingX}
              y1={budgetY}
              x2={chartWidth - paddingX}
              y2={budgetY}
              stroke="#ef4444"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x={chartWidth - paddingX - 10}
              y={budgetY - 5}
              fill="#ef4444"
              fontSize="10"
              textAnchor="end"
              fontWeight="bold"
            >
              ${(summary?.targetBudgetUsd || 3000).toLocaleString()} Budget Cap
            </text>

            {/* Projection Paths */}
            <path
              d={p95Path}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
            <path
              d={p80Path}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2"
            />
            <path
              d={p50Path}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="2.5"
            />
            <path
              d={p10Path}
              fill="none"
              stroke="#10b981"
              strokeWidth="1.8"
            />

            {/* Axes Labels */}
            <text x={paddingX} y={chartHeight - 8} fill="#64748b" fontSize="10">
              Day 1
            </text>
            <text
              x={getX(Math.floor(activeSeries.length / 2))}
              y={chartHeight - 8}
              fill="#64748b"
              fontSize="10"
              textAnchor="middle"
            >
              Day {Math.floor(daysLimit / 2)}
            </text>
            <text
              x={chartWidth - paddingX}
              y={chartHeight - 8}
              fill="#64748b"
              fontSize="10"
              textAnchor="end"
            >
              Day {daysLimit}
            </text>
          </svg>
        </div>
      </div>

      {/* ── Interactive What-If Scenario Control Deck ─────────────────────────── */}
      <div className="mt-8 p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              What-If FinOps Sensitivity Deck
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulate architectural growth, commitment purchases, and waste cleanups with real-time Monte Carlo re-runs.
            </p>
          </div>
          <button
            onClick={resetScenario}
            className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 text-xs font-semibold transition-colors"
          >
            Reset to Baseline
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Organic Traffic Growth Slider */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">Organic Growth Drift</span>
                <span className="font-mono font-bold text-cyan-400">
                  {growthRate > 0 ? `+${growthRate}%` : `${growthRate}%`}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Monthly cloud infrastructure demand expansion.
              </p>
            </div>
            <input
              type="range"
              min="-20"
              max="50"
              step="5"
              value={growthRate}
              onChange={(e) => setGrowthRate(parseInt(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>

          {/* Waste Reduction Toggle */}
          <div
            onClick={() => setApplyWaste(!applyWaste)}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
              applyWaste
                ? 'bg-emerald-950/30 border-emerald-500/60'
                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-white">Execute Waste Clean-Up</span>
                {applyWaste ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-600" />
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Reclaims -$738.40/mo in zombie EBS, unattached EIPs, and idle DBs.
              </p>
            </div>
            <div className="text-xs font-mono font-bold text-emerald-400 mt-3">
              Savings: -$738.40/mo
            </div>
          </div>

          {/* Savings Plans Toggle */}
          <div
            onClick={() => setApplySP(!applySP)}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
              applySP
                ? 'bg-indigo-950/30 border-indigo-500/60'
                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-white">1-Yr Compute Savings Plan</span>
                {applySP ? (
                  <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-600" />
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Applies 20% compute discount to steady-state hourly baselines.
              </p>
            </div>
            <div className="text-xs font-mono font-bold text-indigo-400 mt-3">
              Discount: -$2,845.00/mo
            </div>
          </div>

          {/* New Workload Slider */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-300">New Product Workload</span>
                <span className="font-mono font-bold text-purple-400">
                  +${newWorkload}/mo
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                Upcoming microservice or AI GPU launch.
              </p>
            </div>
            <input
              type="range"
              min="0"
              max="5000"
              step="500"
              value={newWorkload}
              onChange={(e) => setNewWorkload(parseInt(e.target.value))}
              className="w-full accent-purple-500"
            />
          </div>
        </div>
      </div>

      {/* ── Slide-Over Drawer for AWS Budgets Terraform & CLI ──────────────────── */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-2xl bg-[#0c1220] border-l border-slate-800 h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-bold text-white">
                    AWS Budgets IaC Definition
                  </h3>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Terraform Blueprint */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <FileCode className="w-4 h-4 text-purple-400" />
                    <span>Terraform aws_budgets_budget</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(generateTerraformBudgets(), 'tf-budget')
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'tf-budget' ? (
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
                <pre className="p-3.5 rounded-lg bg-black/70 border border-slate-800 font-mono text-[11px] text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {generateTerraformBudgets()}
                </pre>
              </div>

              {/* AWS CLI Command */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <Sliders className="w-4 h-4 text-cyan-400" />
                    <span>AWS CLI Command</span>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(generateCliBudgetCommand(), 'cli-budget')
                    }
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                  >
                    {copiedKey === 'cli-budget' ? (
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
                  {generateCliBudgetCommand()}
                </pre>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Shield className="w-4 h-4 text-emerald-400" />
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
