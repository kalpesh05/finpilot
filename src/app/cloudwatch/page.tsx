'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Code,
  Copy,
  Check,
  ExternalLink,
  Flame,
  Layers,
  LineChart,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Zap,
  Radio,
  FileCode,
  Database,
  Server,
  Cloud,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import {
  CloudWatchAlarmItem,
  CloudWatchMetricSeries,
  CloudWatchTelemetryOverview,
  CostMetricCorrelation,
  FinOpsAlarmTemplate,
  TelemetryTimeRange,
  LogGroupCostAttribution,
} from '@/lib/cloudwatch/types';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export default function CloudWatchPage() {
  const [data, setData] = useState<CloudWatchTelemetryOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TelemetryTimeRange>('24h');
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'telemetry' | 'correlations' | 'alarms' | 'templates' | 'log-attribution'>('telemetry');
  const [alarmStatusFilter, setAlarmStatusFilter] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<FinOpsAlarmTemplate | null>(null);
  const [iacFormat, setIacFormat] = useState<'terraform' | 'cli' | 'cloudformation'>('terraform');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [testTriggerResult, setTestTriggerResult] = useState<string | null>(null);
  const [simulatingAlarmId, setSimulatingAlarmId] = useState<string | null>(null);
  const [simulatingLogGroup, setSimulatingLogGroup] = useState<string | null>(null);
  const [retentionSimResult, setRetentionSimResult] = useState<string | null>(null);

  useEffect(() => {
    loadTelemetry(timeRange, serviceFilter);
  }, [timeRange, serviceFilter]);

  async function loadTelemetry(tr: TelemetryTimeRange, srv: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/cloudwatch?timeRange=${tr}&service=${srv}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load CloudWatch telemetry:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const handleSimulateAlarm = async (alarm: CloudWatchAlarmItem) => {
    setSimulatingAlarmId(alarm.id);
    try {
      const res = await fetch('/api/cloudwatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_alarm', alarmId: alarm.alarmName }),
      });
      const result = await res.json();
      if (result.success) {
        setTestTriggerResult(result.message);
        setTimeout(() => setTestTriggerResult(null), 6000);
      }
    } catch (err) {
      console.error('Error simulating alarm:', err);
    } finally {
      setSimulatingAlarmId(null);
    }
  };

  const filteredAlarms = data?.alarms.filter((a) => {
    if (alarmStatusFilter === 'all') return true;
    return a.stateValue.toLowerCase() === alarmStatusFilter.toLowerCase();
  }) || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Top Banner & Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                CloudWatch Telemetry & Alarm Sentinel
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Rule
                </span>
                {(data as any)?.isLiveAws && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400">
                    Live AWS: {(data as any)?.accountName || (data as any)?.awsAccountId || 'Connected'}
                  </span>
                )}
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Real-time multi-service telemetry, statistical metric-to-cost spike correlations, and FinOps alarm rule generator.
              </p>
            </div>
          </div>
        </div>

        {/* Global Controls: Time Range & Refresh */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1">
            {(['1h', '24h', '7d', '30d'] as TelemetryTimeRange[]).map((tr) => (
              <button
                key={tr}
                onClick={() => setTimeRange(tr)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                  timeRange === tr
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {tr}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadTelemetry(timeRange, serviceFilter)}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            Sync Telemetry
          </button>
        </div>
      </div>

      {/* Simulation Result Banner */}
      {testTriggerResult && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center justify-between text-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <span>{testTriggerResult}</span>
          </div>
          <button
            onClick={() => setTestTriggerResult(null)}
            className="text-xs text-emerald-400/70 hover:text-emerald-300 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Stat KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active In-Alarm */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Active In-Alarm</span>
            {(data?.summary.activeAlarms ?? 0) > 0 ? (
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
              </span>
            ) : (
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400"></span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-3xl font-bold ${(data?.summary.activeAlarms ?? 0) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {data?.summary.activeAlarms ?? 0}
            </span>
            <span className="text-xs text-slate-400">of {data?.summary.totalAlarms ?? 0} alarms</span>
          </div>
          <p className={`mt-2 text-xs flex items-center gap-1.5 ${(data?.summary.activeAlarms ?? 0) > 0 ? 'text-rose-300/80' : 'text-emerald-400/80'}`}>
            {(data?.summary.activeAlarms ?? 0) > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                Active alarms breaching thresholds
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                All CloudWatch alarms nominal
              </>
            )}
          </p>
        </div>

        {/* Telemetry Health Score */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Fleet Health Score</span>
            <Shield className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400">{data?.summary.telemetryHealthScore ?? 100}%</span>
            <span className="text-xs text-slate-400">operational rating</span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            {data?.summary.okAlarms ?? 0} healthy, {data?.summary.insufficientDataAlarms ?? 0} pending data
          </p>
        </div>

        {/* Cost Spike Correlations */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">FinOps Cost Drivers</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-amber-400">{data?.correlations.length ?? 0}</span>
            <span className="text-xs text-slate-400">telemetry-cost spikes</span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
            {(data?.correlations.length ?? 0) > 0 ? 'Cost spike correlations identified' : 'No surge anomalies detected'}
          </p>
        </div>

        {/* Monitored Metric Series */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Monitored Metrics</span>
            <LineChart className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-cyan-400">{data?.metrics.length ?? 0}</span>
            <span className="text-xs text-slate-400">active metric streams</span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            {(data as any)?.isLiveAws ? 'Live CloudWatch Telemetry' : 'AWS CloudWatch Stream'}
          </p>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('telemetry')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'telemetry'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Activity className="w-4 h-4" />
          Telemetry Graphs ({data?.metrics.length ?? 10})
        </button>

        <button
          onClick={() => setActiveTab('correlations')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'correlations'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          Metric-to-Cost Spike Radar ({data?.correlations.length ?? 4})
        </button>

        <button
          onClick={() => setActiveTab('alarms')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'alarms'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Bell className="w-4 h-4" />
          Alarms Inventory ({data?.alarms.length ?? 6})
        </button>

        <button
          onClick={() => setActiveTab('templates')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'templates'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Code className="w-4 h-4" />
          FinOps Alarm IaC Generator ({data?.templates.length ?? 6})
        </button>

        <button
          onClick={() => setActiveTab('log-attribution')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'log-attribution'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Flame className="w-4 h-4 text-rose-400" />
          Log Cost Attribution ({data?.logAttributions?.length ?? 4})
        </button>
      </div>

      {/* TAB 1: REAL-TIME TELEMETRY GRAPHS */}
      {activeTab === 'telemetry' && (
        <div className="space-y-6">
          {/* Service Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Services', icon: Layers },
              { id: 'ec2', label: 'Amazon EC2', icon: Server },
              { id: 'rds', label: 'Amazon RDS', icon: Database },
              { id: 'lambda', label: 'AWS Lambda', icon: Zap },
              { id: 'nat', label: 'NAT Gateway / VPC', icon: Cloud },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  onClick={() => setServiceFilter(s.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    serviceFilter === s.id
                      ? 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                      : 'bg-slate-900/50 text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-slate-800/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {s.label}
                </button>
              );
            })}
          </div>

          {/* Metric Grid */}
          {!data?.metrics || data.metrics.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
              <LineChart className="w-12 h-12 text-slate-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No CloudWatch Metrics Detected</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                {(data as any)?.isLiveAws
                  ? serviceFilter !== 'all'
                    ? `No active ${serviceFilter.toUpperCase()} resources or telemetry streams found in your connected AWS account.`
                    : 'Your connected AWS account currently has no active EC2, RDS, or Lambda workloads emitting telemetry in this region. As workloads run in AWS, their live CloudWatch metrics will automatically stream here.'
                  : 'Connect your AWS account to stream real-time CloudWatch metrics.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {data.metrics.map((m) => (
                <div
                  key={m.id}
                  className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800/90 hover:border-slate-700/80 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 font-mono text-slate-300">
                            {m.namespace}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            {m.metricName}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-white mt-1.5">
                          {m.displayName}
                        </h3>
                      </div>

                      <div className="text-right">
                        <span className="text-xl font-bold text-white">
                          {m.current}
                          <span className="text-xs text-slate-400 ml-1 font-normal">{m.unit}</span>
                        </span>
                        <div className={`text-xs font-medium ${m.change24hPercent >= 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {m.change24hPercent >= 0 ? `+${m.change24hPercent}%` : `${m.change24hPercent}%`} vs prev
                        </div>
                      </div>
                    </div>

                    {/* Chart */}
                    <div className="h-44 mt-4 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={m.datapoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id={`grad-${m.id}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={m.color} stopOpacity={0.35} />
                              <stop offset="95%" stopColor={m.color} stopOpacity={0.0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                          <XAxis
                            dataKey="timestamp"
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
                            domain={['auto', 'auto']}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              fontSize: '12px',
                              color: '#f8fafc',
                            }}
                            formatter={(val: any) => [`${val} ${m.unit}`, m.displayName]}
                          />
                          <Area
                            type="monotone"
                            dataKey="value"
                            stroke={m.color}
                            strokeWidth={2}
                            fillOpacity={1}
                            fill={`url(#grad-${m.id})`}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Metric Summary Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 mt-2 border-t border-slate-800/80 text-center text-xs">
                    <div>
                      <span className="text-slate-500 block">Avg</span>
                      <span className="font-semibold text-slate-300">{m.average} {m.unit}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Peak</span>
                      <span className="font-semibold text-amber-400">{m.peak} {m.unit}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Min</span>
                      <span className="font-semibold text-slate-300">{m.min} {m.unit}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Service</span>
                      <span className="font-semibold text-slate-400">{m.serviceDisplayName}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: METRIC-TO-COST SPIKE RADAR */}
      {activeTab === 'correlations' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <span className="font-semibold">Statistical Cost Spike Engine:</span> Correlates CloudWatch usage metric peaks (Pearson correlation r-score) directly with daily dollar billing snapshots stored in the platform database.
            </div>
          </div>

          {!data?.correlations || data.correlations.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
              <Sparkles className="w-12 h-12 text-slate-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No Metric-to-Cost Spikes Detected</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                Statistical spike correlation evaluates when real CloudWatch usage surges alongside daily billing changes. No anomalies or runaway metric cost drivers detected.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {data?.correlations.map((c) => (
              <div
                key={c.id}
                className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-mono uppercase text-amber-400 tracking-wider">
                        {c.serviceName}
                      </span>
                      <h3 className="text-lg font-bold text-white mt-1">
                        {c.metricDisplayName}
                      </h3>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Metric: <code className="text-slate-300">{c.metricName}</code>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-400">
                        <span>r = {c.correlationScore > 0 ? `+${c.correlationScore}` : c.correlationScore}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {c.surgeAttributionPercent}% surge attribution
                      </div>
                    </div>
                  </div>

                  {/* Impact Stats */}
                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 my-4">
                    <div>
                      <span className="text-xs text-slate-500 block">Correlated Daily Cost Delta</span>
                      <span className="text-lg font-bold text-rose-400">+${c.costDeltaUsd.toFixed(2)}/day</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500 block">Peak Metric Surge</span>
                      <span className="text-lg font-bold text-amber-400">+{c.metricDeltaPercent}%</span>
                    </div>
                  </div>

                  {/* Explanation */}
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {c.impactSummary}
                  </p>
                </div>

                {/* FinOps Recommendation */}
                <div className="mt-4 pt-3.5 border-t border-slate-800/80">
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Recommended Architectural Fix:
                  </span>
                  <p className="text-xs text-slate-400">
                    {c.recommendation}
                  </p>
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* TAB 3: ALARMS INVENTORY */}
      {activeTab === 'alarms' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {[
                { id: 'all', label: 'All Alarms' },
                { id: 'alarm', label: 'In Alarm' },
                { id: 'ok', label: 'Healthy (OK)' },
                { id: 'insufficient_data', label: 'Insufficient Data' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setAlarmStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    alarmStatusFilter === f.id
                      ? 'bg-slate-800 text-white border border-slate-700 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400">
              Showing {filteredAlarms.length} of {data?.alarms.length} alarms
            </div>
          </div>

          {/* Alarms Table */}
          {filteredAlarms.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
              <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No CloudWatch Alarms Configured</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                {(data as any)?.isLiveAws
                  ? 'Your connected AWS account currently has no active CloudWatch alarms in this region. You can generate and deploy recommended FinOps alarms using the IaC templates tab.'
                  : 'Connect your AWS account to audit configured CloudWatch alarms.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
              <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 font-medium uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Alarm & Description</th>
                  <th className="py-3.5 px-4">Service & Metric</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Threshold & Condition</th>
                  <th className="py-3.5 px-4">Severity</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredAlarms.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-4 max-w-xs">
                      <div className="font-semibold text-white text-sm">{a.alarmName}</div>
                      <div className="text-slate-400 text-xs mt-0.5 line-clamp-2">{a.description}</div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="text-slate-300 font-medium">{a.service}</div>
                      <div className="text-slate-500 font-mono text-[11px]">{a.namespace} / {a.metricName}</div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold text-xs ${
                          a.stateValue === 'ALARM'
                            ? 'bg-rose-500/15 border border-rose-500/30 text-rose-400'
                            : a.stateValue === 'OK'
                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                            : 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                        }`}
                      >
                        {a.stateValue === 'ALARM' && <AlertTriangle className="w-3.5 h-3.5" />}
                        {a.stateValue === 'OK' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {a.stateValue === 'INSUFFICIENT_DATA' && <Clock className="w-3.5 h-3.5" />}
                        {a.stateValue}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-300 font-mono text-[11px]">
                      {a.statistic} {a.comparisonOperator.includes('Less') ? '<=' : '>='} {a.threshold}
                      <span className="text-slate-500 block">{a.evaluationPeriods} period(s) of {a.periodSeconds}s</span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                          a.severity === 'critical'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : a.severity === 'warning'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        }`}
                      >
                        {a.severity}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => handleSimulateAlarm(a)}
                        disabled={simulatingAlarmId === a.id}
                        className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all disabled:opacity-50 inline-flex items-center gap-1.5"
                      >
                        <Zap className={`w-3 h-3 ${simulatingAlarmId === a.id ? 'animate-spin text-amber-400' : 'text-amber-400'}`} />
                        Simulate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {/* TAB 4: FINOPS ALARM IAC GENERATOR */}
      {activeTab === 'templates' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Pre-Configured FinOps CloudWatch Alarms</h2>
              <p className="text-xs text-slate-400">
                Ready-to-deploy Infrastructure-as-Code definitions for Terraform, AWS CLI, and CloudFormation to enforce FinOps guardrails.
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% Safe: Generated as IaC Code
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data?.templates.map((tpl) => (
              <div
                key={tpl.id}
                className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-800 font-mono text-amber-400 border border-slate-700">
                      {tpl.service}
                    </span>
                    <span
                      className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded ${
                        tpl.severity === 'critical'
                          ? 'bg-rose-500/10 text-rose-400'
                          : tpl.severity === 'warning'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-blue-500/10 text-blue-400'
                      }`}
                    >
                      {tpl.severity}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white">{tpl.title}</h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{tpl.description}</p>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 my-3 text-xs space-y-1 font-mono">
                    <div className="text-slate-400">Metric: <span className="text-slate-200">{tpl.metricName}</span></div>
                    <div className="text-slate-400">Namespace: <span className="text-slate-200">{tpl.namespace}</span></div>
                    <div className="text-slate-400">
                      Condition: <span className="text-amber-400">{tpl.statistic} {tpl.comparisonOperator.includes('Less') ? '<=' : '>='} {tpl.threshold} {tpl.unit}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedTemplate(tpl)}
                  className="w-full mt-2 py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold transition-all flex items-center justify-center gap-2"
                >
                  <Code className="w-3.5 h-3.5" />
                  View Terraform & AWS CLI
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: LOG GROUP COST ATTRIBUTION & RETENTION */}
      {activeTab === 'log-attribution' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-rose-950/40 via-slate-900 to-amber-950/20 border border-rose-500/20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase text-rose-400 font-semibold tracking-wider flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-400" />
                  DevOps Telemetry Intelligence: Log Group Cost Attribution
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  CloudWatch Ingestion Spikes & Unrotated Retention Audit
                </h2>
                <p className="text-xs text-slate-300 max-w-2xl mt-1 leading-relaxed">
                  Pinpoints which services are dumping uncompressed debug logs incurring AWS ingestion fees ($0.50/GB) and storage costs ($0.03/GB-mo) with default &quot;Never Expire&quot; settings.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl text-center">
                  <div className="text-xs text-slate-400">Ingest Rate</div>
                  <div className="text-sm font-bold text-rose-400">$0.50 / GB</div>
                </div>
                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl text-center">
                  <div className="text-xs text-slate-400">Storage Rate</div>
                  <div className="text-sm font-bold text-amber-400">$0.03 / GB</div>
                </div>
              </div>
            </div>

            {retentionSimResult && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  {retentionSimResult}
                </span>
                <button
                  onClick={() => setRetentionSimResult(null)}
                  className="text-emerald-400 hover:text-white font-bold"
                >
                  &times;
                </button>
              </div>
            )}
          </div>

          {/* Log Group Cards Grid */}
          {!data?.logAttributions || data.logAttributions.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
              <Flame className="w-12 h-12 text-slate-500 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No Unrotated Log Groups Detected</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                {(data as any)?.isLiveAws
                  ? 'No high-ingestion or unrotated CloudWatch Log Groups detected in your connected account.'
                  : 'Connect your AWS account to audit CloudWatch Log Group retention policies.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {(data?.logAttributions || []).map((group) => {
              const isSimulating = simulatingLogGroup === group.logGroupName;

              return (
                <div
                  key={group.logGroupName}
                  className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold uppercase bg-slate-800 text-slate-200 border border-slate-700">
                        {group.serviceOrigin}
                      </span>
                      <h3 className="text-sm font-mono font-bold text-white break-all">
                        {group.logGroupName}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          group.culpritPattern === 'DEBUG_FLOOD'
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : group.culpritPattern === 'UNROTATED_LEGACY'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : group.culpritPattern === 'HIGH_VOLUME_VENDED'
                            ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {group.culpritPattern.replace('_', ' ')}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {group.shareOfTotalLogSpendPct}% of log bill
                      </span>
                    </div>
                  </div>

                  {/* Financial & Volume Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Monthly Ingestion</div>
                      <div className="text-sm font-bold text-rose-400 mt-0.5">
                        ${group.monthlyIngestionCostUsd.toFixed(2)}/mo
                      </div>
                      <div className="text-[10px] text-slate-400">{group.monthlyIngestionGb} GB @ $0.50/GB</div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Stored Retention</div>
                      <div className="text-sm font-bold text-amber-400 mt-0.5">
                        ${group.monthlyStorageCostUsd.toFixed(2)}/mo
                      </div>
                      <div className="text-[10px] text-slate-400">{group.storedBytesGb} GB ({String(group.retentionDays)} {typeof group.retentionDays === 'number' ? 'days' : ''})</div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Total Monthly Cost</div>
                      <div className="text-sm font-bold text-white mt-0.5">
                        ${group.totalMonthlyCostUsd.toFixed(2)}/mo
                      </div>
                      <div className="text-[10px] text-slate-400">Ingestion + Storage</div>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30">
                      <div className="text-[11px] text-emerald-300 font-medium">Recoverable Savings</div>
                      <div className="text-sm font-bold text-emerald-400 mt-0.5">
                        ${group.potentialMonthlySavingsUsd.toFixed(2)}/mo
                      </div>
                      <div className="text-[10px] text-emerald-300/70">With 14-day policy</div>
                    </div>
                  </div>

                  {/* Root Cause & Remediation Advice */}
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/40 p-3 rounded-xl border border-slate-800/60">
                    💡 <strong className="text-white">DevOps Recommendation:</strong> {group.remediationAdvice}
                  </p>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(group.cliRemediationCommand, `cli-${group.logGroupName}`)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all inline-flex items-center gap-1.5"
                      >
                        {copiedText === `cli-${group.logGroupName}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            Copied CLI!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                            Copy AWS CLI
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => copyToClipboard(group.terraformSnippet, `tf-${group.logGroupName}`)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all inline-flex items-center gap-1.5"
                      >
                        {copiedText === `tf-${group.logGroupName}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            Copied Terraform!
                          </>
                        ) : (
                          <>
                            <Code className="w-3.5 h-3.5 text-slate-400" />
                            Copy Terraform
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      onClick={async () => {
                        setSimulatingLogGroup(group.logGroupName);
                        try {
                          const res = await fetch('/api/cloudwatch', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'apply_retention',
                              logGroupName: group.logGroupName,
                              retentionDays: group.recommendedRetentionDays,
                            }),
                          });
                          const resJson = await res.json();
                          if (resJson.success) {
                            setRetentionSimResult(resJson.message);
                          }
                        } catch (err) {
                          console.error(err);
                        } finally {
                          setSimulatingLogGroup(null);
                        }
                      }}
                      disabled={isSimulating}
                      className="px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-all inline-flex items-center gap-2"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                      {isSimulating ? 'Simulating Policy...' : `Simulate ${group.recommendedRetentionDays}-Day Retention (Save $${group.potentialMonthlySavingsUsd}/mo)`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* IAC CODE MODAL */}
      {selectedTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-amber-400 tracking-wider">
                  FinOps Alarm Template
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {selectedTemplate.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedTemplate.description}
                </p>
              </div>
              <button
                onClick={() => setSelectedTemplate(null)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1"
              >
                &times;
              </button>
            </div>

            {/* Format Selector */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                {[
                  { id: 'terraform', label: 'Terraform (HCL)' },
                  { id: 'cli', label: 'AWS CLI' },
                  { id: 'cloudformation', label: 'CloudFormation (YAML)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setIacFormat(f.id as any)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                      iacFormat === f.id
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  const code =
                    iacFormat === 'terraform'
                      ? selectedTemplate.terraformSnippet
                      : iacFormat === 'cli'
                      ? selectedTemplate.awsCliSnippet
                      : selectedTemplate.cloudformationSnippet;
                  copyToClipboard(code, 'modal-code');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all inline-flex items-center gap-1.5"
              >
                {copiedText === 'modal-code' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    Copy Code
                  </>
                )}
              </button>
            </div>

            {/* Code Block */}
            <div className="relative">
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto max-h-80 whitespace-pre">
                {iacFormat === 'terraform' && selectedTemplate.terraformSnippet}
                {iacFormat === 'cli' && selectedTemplate.awsCliSnippet}
                {iacFormat === 'cloudformation' && selectedTemplate.cloudformationSnippet}
              </pre>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                Safely deployable in your CI/CD pipeline or AWS console
              </span>
              <button
                onClick={() => setSelectedTemplate(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
