'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Calendar,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Layers,
  Download,
  Filter,
  Search,
  BarChart3,
  Activity,
  ArrowRight,
  RefreshCw,
  Sliders,
  Check,
  Sparkles,
  ExternalLink,
  X,
} from 'lucide-react';

export type TimeRangePreset = '7d' | '14d' | '30d' | '60d' | '90d' | 'mtd' | 'custom';
export type GranularityOption = 'daily' | 'weekly' | 'monthly';
export type ChartStyleOption = 'stacked_area' | 'stacked_bar' | 'multi_line';

interface ServiceBreakdownRow {
  serviceName: string;
  serviceKey: string;
  totalUsd: number;
  priorTotalUsd: number;
  deltaUsd: number;
  deltaPercent: number;
  sharePercent: number;
  avgDailyUsd: number;
  peakDailyUsd: number;
  sparkline: number[];
}

interface CostExplorerResponse {
  success: boolean;
  isDemoMode: boolean;
  awsAccountId: string;
  accountName: string;
  range: TimeRangePreset;
  granularity: GranularityOption;
  startDate: string;
  endDate: string;
  priorStartDate: string;
  priorEndDate: string;
  daysCount: number;
  summary: {
    totalSpendUsd: number;
    priorSpendUsd: number;
    deltaPercent: number;
    deltaUsd: number;
    avgDailySpendUsd: number;
    projectedMonthlyUsd: number;
    activeServicesCount: number;
    topService: string;
    topServiceSpendUsd: number;
    peakDate: string;
    peakSpendUsd: number;
  };
  topSeriesKeys: string[];
  timelineSeries: Record<string, any>[];
  serviceBreakdown: ServiceBreakdownRow[];
}

const SERIES_PALETTE = [
  '#3b82f6', // Blue (EC2)
  '#8b5cf6', // Purple (RDS)
  '#10b981', // Emerald (EBS / Storage)
  '#f59e0b', // Amber (S3)
  '#06b6d4', // Cyan (VPC / NAT)
  '#ec4899', // Pink (ELB)
  '#6366f1', // Indigo (ElastiCache / Dynamo)
  '#64748b', // Slate (Other Services)
];

export function shortenAwsServiceName(name: string): string {
  return name
    .replace('Amazon Elastic Compute Cloud - Compute', 'Amazon EC2 Compute')
    .replace('Amazon Relational Database Service', 'Amazon RDS')
    .replace('Amazon Simple Storage Service', 'Amazon S3')
    .replace('EC2 - Other (EBS & Data Transfer)', 'EBS & Data Transfer')
    .replace('Amazon Virtual Private Cloud (NAT Gateway)', 'VPC & NAT Gateway')
    .replace('Amazon Elastic Load Balancing', 'Elastic Load Balancing')
    .replace('Amazon Elastic Kubernetes Service', 'Amazon EKS')
    .replace('AWS Key Management Service', 'AWS KMS')
    .replace('AmazonCloudWatch', 'Amazon CloudWatch');
}

interface CostExplorerInteractiveViewProps {
  compactMode?: boolean;
  initialRange?: TimeRangePreset;
}

export default function CostExplorerInteractiveView({
  compactMode = false,
  initialRange = '30d',
}: CostExplorerInteractiveViewProps) {
  const [range, setRange] = useState<TimeRangePreset>(initialRange);
  const [granularity, setGranularity] = useState<GranularityOption>('daily');
  const [chartStyle, setChartStyle] = useState<ChartStyleOption>('stacked_area');
  const [customStart, setCustomStart] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [customEnd, setCustomEnd] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('all');
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({});
  const [tableSearch, setTableSearch] = useState<string>('');
  const [data, setData] = useState<CostExplorerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchCostData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        range,
        granularity,
      });
      if (range === 'custom' && customStart && customEnd) {
        params.set('startDate', customStart);
        params.set('endDate', customEnd);
      }
      const res = await fetch(`/api/cost-explorer?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Error fetching cost explorer data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range !== 'custom') {
      fetchCostData();
    }
  }, [range, granularity]);

  const handleApplyCustomDates = () => {
    if (customStart && customEnd && customStart <= customEnd) {
      fetchCostData();
    }
  };

  const toggleSeriesVisibility = (key: string) => {
    setHiddenSeries((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const soloService = (serviceName: string) => {
    if (selectedServiceFilter === serviceName) {
      setSelectedServiceFilter('all');
    } else {
      setSelectedServiceFilter(serviceName);
    }
  };

  const activeSeriesKeys = useMemo(() => {
    if (!data) return [];
    if (selectedServiceFilter !== 'all') {
      return [selectedServiceFilter];
    }
    return data.topSeriesKeys.filter((k) => !hiddenSeries[k]);
  }, [data, selectedServiceFilter, hiddenSeries]);

  // Recalculate chart data if a single service not in top 7 is soloed
  const chartData = useMemo(() => {
    if (!data) return [];
    return data.timelineSeries.map((pt) => ({
      ...pt,
      displayDate: pt.date.length === 10 ? pt.date.slice(5) : pt.date, // MM-DD or YYYY-MM
    }));
  }, [data]);

  const filteredTableRows = useMemo(() => {
    if (!data) return [];
    const q = tableSearch.trim().toLowerCase();
    return data.serviceBreakdown.filter((row) => {
      if (selectedServiceFilter !== 'all' && row.serviceName !== selectedServiceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.serviceName.toLowerCase().includes(q) ||
        shortenAwsServiceName(row.serviceName).toLowerCase().includes(q) ||
        row.serviceKey.toLowerCase().includes(q)
      );
    });
  }, [data, tableSearch, selectedServiceFilter]);

  const handleExportCsv = () => {
    if (!data) return;
    const headers = [
      'AWS Service',
      'Service Key',
      `Total Spend (${data.startDate} to ${data.endDate}) USD`,
      'Prior Period Spend USD',
      'Delta USD',
      'Delta %',
      'Share of Total %',
      'Avg Daily Spend USD',
      'Peak Daily Spend USD',
    ];
    const rows = data.serviceBreakdown.map((r) => [
      `"${r.serviceName}"`,
      r.serviceKey,
      r.totalUsd.toFixed(2),
      r.priorTotalUsd.toFixed(2),
      r.deltaUsd.toFixed(2),
      `${r.deltaPercent}%`,
      `${r.sharePercent}%`,
      r.avgDailyUsd.toFixed(2),
      r.peakDailyUsd.toFixed(2),
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `finpilot-cost-explorer-${data.startDate}-to-${data.endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const rangeOptions: { id: TimeRangePreset; label: string }[] = [
    { id: '7d', label: '7D' },
    { id: '14d', label: '14D' },
    { id: '30d', label: '30D' },
    { id: '60d', label: '60D' },
    { id: '90d', label: '90D' },
    { id: 'mtd', label: 'MTD' },
    { id: 'custom', label: 'Custom' },
  ];

  return (
    <div className="space-y-6">
      {/* ── Control Bar: Timeline Presets, Custom Date Range, Granularity & Chart Type ── */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Left: Time Range Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-300 mr-1">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span>Timeline:</span>
            </div>

            <div className="inline-flex flex-wrap items-center bg-slate-950 border border-slate-800 rounded-xl p-1 gap-1">
              {rangeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    range === opt.id
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {data && (
              <span className="text-[11px] font-mono text-slate-400 bg-slate-950/90 border border-slate-800/80 px-2.5 py-1.5 rounded-lg">
                {data.startDate} &rarr; {data.endDate} ({data.daysCount}d)
              </span>
            )}
          </div>

          {/* Right: Granularity + Chart Style + Export */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Granularity */}
            <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-1">
              {(['daily', 'weekly', 'monthly'] as GranularityOption[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all ${
                    granularity === g
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* Chart Style */}
            <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setChartStyle('stacked_area')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  chartStyle === 'stacked_area'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Stacked Area
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('stacked_bar')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  chartStyle === 'stacked_bar'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Stacked Bars
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('multi_line')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  chartStyle === 'multi_line'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Lines
              </button>
            </div>

            {!compactMode && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export CSV</span>
              </button>
            )}

            {compactMode && (
              <Link
                href="/cost-explorer"
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 transition-colors"
              >
                <span>Full Cost Explorer</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Custom Date Range Picker Row */}
        {range === 'custom' && (
          <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-3 animate-in fade-in duration-150">
            <div className="flex items-center space-x-2">
              <label className="text-xs text-slate-400 font-medium">Start Date:</label>
              <input
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(e) => setCustomStart(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <label className="text-xs text-slate-400 font-medium">End Date:</label>
              <input
                type="date"
                value={customEnd}
                min={customStart}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyCustomDates}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors"
            >
              Apply Timeline
            </button>
          </div>
        )}
      </div>

      {/* ── KPI Summary Row for Selected Timeline ── */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Period Total Spend */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Selected Timeline Spend ({data.daysCount}d)</span>
              <DollarSign className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-extrabold text-white tabular-nums">
              ${data.summary.totalSpendUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="flex items-center space-x-1.5 text-[11px]">
              <span
                className={`font-bold flex items-center ${
                  data.summary.deltaPercent <= 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {data.summary.deltaPercent >= 0 ? '+' : ''}
                {data.summary.deltaPercent.toFixed(1)}%
              </span>
              <span className="text-slate-500">
                vs prior {data.daysCount}d (${data.summary.priorSpendUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })})
              </span>
            </div>
          </div>

          {/* Daily Burn Rate */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Average Daily Burn Rate</span>
              <Activity className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-extrabold text-white tabular-nums">
              ${data.summary.avgDailySpendUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <span className="text-xs font-normal text-slate-400"> / day</span>
            </div>
            <div className="text-[11px] text-slate-400">
              Peak: <span className="text-slate-200 font-mono">${data.summary.peakSpendUsd.toFixed(2)}</span> on{' '}
              <span className="font-mono text-slate-300">{data.summary.peakDate}</span>
            </div>
          </div>

          {/* Top Cost Driver Service */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>#1 Service Cost Driver</span>
              <Layers className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-base font-extrabold text-white truncate" title={data.summary.topService}>
              {shortenAwsServiceName(data.summary.topService)}
            </div>
            <div className="text-[11px] text-emerald-400 font-mono font-semibold">
              ${data.summary.topServiceSpendUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })} (
              {data.summary.totalSpendUsd > 0
                ? ((data.summary.topServiceSpendUsd / data.summary.totalSpendUsd) * 100).toFixed(1)
                : 0}
              % of total)
            </div>
          </div>

          {/* Run-Rate Projection */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>30-Day Run-Rate Projection</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-extrabold text-white tabular-nums">
              ${data.summary.projectedMonthlyUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              <span className="text-xs font-normal text-slate-400"> / mo</span>
            </div>
            <div className="text-[11px] text-slate-400">
              Across <strong className="text-white">{data.summary.activeServicesCount}</strong> active AWS services
            </div>
          </div>
        </div>
      )}

      {/* ── Main Interactive Multi-Service Cost Chart ── */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-white">
                Service Cost Breakdown Over Selected Timeline
              </h2>
              {selectedServiceFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedServiceFilter('all')}
                  className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/40 hover:bg-blue-500/30"
                >
                  <span>Filtered: {shortenAwsServiceName(selectedServiceFilter)}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any service pill below to toggle visibility on the timeline chart, or click a row in the table to isolate a single service.
            </p>
          </div>

          {loading && (
            <div className="inline-flex items-center space-x-1.5 text-xs text-blue-400">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Updating timeline...</span>
            </div>
          )}
        </div>

        {/* Interactive Service Legend Pills */}
        {data && (
          <div className="flex flex-wrap items-center gap-2">
            {data.topSeriesKeys.map((seriesKey, idx) => {
              const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
              const isHidden = !!hiddenSeries[seriesKey];
              const isIsolated = selectedServiceFilter === seriesKey;

              return (
                <button
                  key={seriesKey}
                  type="button"
                  onClick={() => {
                    if (selectedServiceFilter !== 'all') {
                      setSelectedServiceFilter('all');
                    }
                    toggleSeriesVisibility(seriesKey);
                  }}
                  className={`inline-flex items-center space-x-2 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                    isHidden
                      ? 'bg-slate-950/50 border-slate-800/60 text-slate-600 line-through opacity-60'
                      : isIsolated
                      ? 'bg-blue-950/60 border-blue-500 text-white ring-1 ring-blue-500/50'
                      : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: isHidden ? '#475569' : color }}
                  />
                  <span>{shortenAwsServiceName(seriesKey)}</span>
                </button>
              );
            })}
            {(Object.values(hiddenSeries).some(Boolean) || selectedServiceFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setHiddenSeries({});
                  setSelectedServiceFilter('all');
                }}
                className="text-xs text-blue-400 hover:text-blue-300 underline px-2 py-1"
              >
                Reset Filter
              </button>
            )}
          </div>
        )}

        {/* Recharts Container */}
        <div className="w-full h-80 pt-2">
          {chartData.length > 0 && data ? (
            <ResponsiveContainer width="100%" height="100%">
              {chartStyle === 'stacked_area' ? (
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    {data.topSeriesKeys.map((key, idx) => {
                      const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
                      return (
                        <linearGradient key={key} id={`grad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={color} stopOpacity={0.55} />
                          <stop offset="95%" stopColor={color} stopOpacity={0.05} />
                        </linearGradient>
                      );
                    })}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="displayDate"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload;
                      const sortedItems = [...payload].sort(
                        (a: any, b: any) => (Number(b.value) || 0) - (Number(a.value) || 0)
                      );
                      const bucketSum = sortedItems.reduce(
                        (acc, curr: any) => acc + (Number(curr.value) || 0),
                        0
                      );

                      return (
                        <div className="bg-slate-950/95 border border-slate-700 rounded-xl p-3.5 shadow-2xl text-xs min-w-[240px] space-y-2 backdrop-blur-md">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                            <span className="font-mono font-bold text-slate-200">{pt.date}</span>
                            <span className="font-mono font-extrabold text-white">
                              ${bucketSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                          <div className="space-y-1">
                            {sortedItems.map((entry: any) => (
                              <div key={entry.dataKey} className="flex items-center justify-between space-x-4">
                                <div className="flex items-center space-x-1.5 truncate">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: entry.color }}
                                  />
                                  <span className="text-slate-300 truncate max-w-[150px]">
                                    {shortenAwsServiceName(entry.dataKey)}
                                  </span>
                                </div>
                                <span className="font-mono text-white font-semibold">
                                  ${Number(entry.value || 0).toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }}
                  />
                  {data.topSeriesKeys.map((key, idx) => {
                    if (!activeSeriesKeys.includes(key)) return null;
                    const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
                    return (
                      <Area
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stackId="1"
                        stroke={color}
                        strokeWidth={2}
                        fill={`url(#grad-${idx})`}
                      />
                    );
                  })}
                </AreaChart>
              ) : chartStyle === 'stacked_bar' ? (
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="displayDate"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload;
                      const sortedItems = [...payload].sort(
                        (a: any, b: any) => (Number(b.value) || 0) - (Number(a.value) || 0)
                      );
                      const bucketSum = sortedItems.reduce(
                        (acc, curr: any) => acc + (Number(curr.value) || 0),
                        0
                      );
                      return (
                        <div className="bg-slate-950/95 border border-slate-700 rounded-xl p-3.5 shadow-2xl text-xs min-w-[240px] space-y-2">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                            <span className="font-mono font-bold text-slate-200">{pt.date}</span>
                            <span className="font-mono font-extrabold text-white">
                              ${bucketSum.toFixed(2)}
                            </span>
                          </div>
                          <div className="space-y-1">
                            {sortedItems.map((entry: any) => (
                              <div key={entry.dataKey} className="flex items-center justify-between space-x-4">
                                <div className="flex items-center space-x-1.5 truncate">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: entry.fill }}
                                  />
                                  <span className="text-slate-300 truncate max-w-[150px]">
                                    {shortenAwsServiceName(entry.dataKey)}
                                  </span>
                                </div>
                                <span className="font-mono text-white font-semibold">
                                  ${Number(entry.value || 0).toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }}
                  />
                  {data.topSeriesKeys.map((key, idx) => {
                    if (!activeSeriesKeys.includes(key)) return null;
                    const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
                    return <Bar key={key} dataKey={key} stackId="a" fill={color} radius={[2, 2, 0, 0]} />;
                  })}
                </BarChart>
              ) : (
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="displayDate"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload;
                      const sortedItems = [...payload].sort(
                        (a: any, b: any) => (Number(b.value) || 0) - (Number(a.value) || 0)
                      );
                      return (
                        <div className="bg-slate-950/95 border border-slate-700 rounded-xl p-3.5 shadow-2xl text-xs min-w-[240px] space-y-2">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                            <span className="font-mono font-bold text-slate-200">{pt.date}</span>
                            <span className="text-slate-400">By Service</span>
                          </div>
                          <div className="space-y-1">
                            {sortedItems.map((entry: any) => (
                              <div key={entry.dataKey} className="flex items-center justify-between space-x-4">
                                <div className="flex items-center space-x-1.5 truncate">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: entry.stroke }}
                                  />
                                  <span className="text-slate-300 truncate max-w-[150px]">
                                    {shortenAwsServiceName(entry.dataKey)}
                                  </span>
                                </div>
                                <span className="font-mono text-white font-semibold">
                                  ${Number(entry.value || 0).toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }}
                  />
                  {data.topSeriesKeys.map((key, idx) => {
                    if (!activeSeriesKeys.includes(key)) return null;
                    const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
                    return (
                      <Line
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stroke={color}
                        strokeWidth={2.2}
                        dot={false}
                      />
                    );
                  })}
                </LineChart>
              )}
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-xs">
              Loading timeline cost distribution...
            </div>
          )}
        </div>
      </div>

      {/* ── Service-by-Service Cost Table for Selected Timeline ── */}
      {!compactMode && data && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">
                Service-by-Service Spend Ledger ({data.startDate} to {data.endDate})
              </h3>
              <p className="text-xs text-slate-400">
                Comparing current {data.daysCount}-day window against prior period ({data.priorStartDate} to {data.priorEndDate})
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter service ledger..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              {tableSearch && (
                <button
                  type="button"
                  onClick={() => setTableSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/90 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">AWS Service</th>
                  <th className="py-3 px-4 text-right">Timeline Spend ({data.daysCount}d)</th>
                  <th className="py-3 px-4 text-right">Prior Period ({data.daysCount}d)</th>
                  <th className="py-3 px-4 text-right">Period Change</th>
                  <th className="py-3 px-4 text-right">Avg Daily</th>
                  <th className="py-3 px-4 text-right">Peak Day</th>
                  <th className="py-3 px-4 w-44">Share of Total Bill</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredTableRows.map((row, idx) => {
                  const isUp = row.deltaPercent > 0.5;
                  const isDown = row.deltaPercent < -0.5;
                  const isSelected = selectedServiceFilter === row.serviceName;

                  return (
                    <tr
                      key={row.serviceName}
                      onClick={() => {
                        if (data.topSeriesKeys.includes(row.serviceName)) {
                          soloService(row.serviceName);
                        }
                      }}
                      className={`transition-colors cursor-pointer ${
                        isSelected ? 'bg-blue-950/40' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                idx < 7 ? SERIES_PALETTE[idx] : SERIES_PALETTE[SERIES_PALETTE.length - 1],
                            }}
                          />
                          <div>
                            <div className="font-bold text-white">
                              {shortenAwsServiceName(row.serviceName)}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate max-w-[240px]">
                              {row.serviceName}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-white text-sm">
                        ${row.totalUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-400">
                        ${row.priorTotalUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-4 text-right font-mono">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                            isUp
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              : isDown
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {row.deltaPercent >= 0 ? '+' : ''}
                          {row.deltaPercent.toFixed(1)}%
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        ${row.avgDailyUsd.toFixed(2)}/d
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-slate-400">
                        ${row.peakDailyUsd.toFixed(2)}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-blue-500 h-full rounded-full"
                              style={{ width: `${Math.max(row.sharePercent, 2)}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-300 w-12 text-right">
                            {row.sharePercent.toFixed(1)}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <Link
                          href={`/services/${row.serviceKey !== 'other' ? row.serviceKey : 'ec2'}`}
                          className="inline-flex items-center space-x-1 text-xs font-bold text-blue-400 hover:text-blue-300"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
