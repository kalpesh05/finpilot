'use client';

import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Sliders,
  FileText,
  MessageSquare,
  Sparkles,
  Inbox,
  Users,
} from 'lucide-react';
import { ExecutiveDigestData } from '@/lib/reports/digest-generator';

export default function DigestPage() {
  const [digestData, setDigestData] = useState<ExecutiveDigestData | null>(null);
  const [formats, setFormats] = useState<{ slack: any; htmlEmail: string; markdown: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'preview' | 'dispatch' | 'schedule'>('preview');
  const [previewFormat, setPreviewFormat] = useState<'email' | 'slack' | 'markdown'>('email');
  const [copied, setCopied] = useState(false);

  // Dispatch state
  const [dispatching, setDispatching] = useState(false);
  const [dispatchSuccess, setDispatchSuccess] = useState<string | null>(null);

  // Schedule state
  const [schedule, setSchedule] = useState({
    frequency: 'weekly',
    dayOfWeek: 'monday',
    timeOfDay: '09:00',
    recipients: 'cto@company.internal,devops-lead@company.internal',
    channelType: 'slack_and_email',
    includeK8s: true,
    includeDrift: true,
    includeResilience: true,
    isActive: true,
  });
  const [deliveryLogs, setDeliveryLogs] = useState<any[]>([]);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleSaved, setScheduleSaved] = useState(false);

  useEffect(() => {
    loadDigestData();
    loadSchedule();
  }, []);

  async function loadDigestData() {
    try {
      const res = await fetch('/api/digest');
      const data = await res.json();
      if (data.success) {
        setDigestData(data.data);
        setFormats(data.formats);
      }
    } catch (e) {
      console.error('Failed to load digest:', e);
    } finally {
      setLoading(false);
    }
  }

  async function loadSchedule() {
    try {
      const res = await fetch('/api/digest/subscriptions');
      const data = await res.json();
      if (data.success) {
        if (data.schedule) setSchedule(data.schedule);
        if (data.deliveryLogs) setDeliveryLogs(data.deliveryLogs);
      }
    } catch (e) {
      console.error('Failed to load schedule:', e);
    }
  }

  const handleDispatchNow = async () => {
    setDispatching(true);
    setDispatchSuccess(null);
    try {
      const res = await fetch('/api/digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelType: schedule.channelType,
          recipients: schedule.recipients.split(',').map((s) => s.trim()),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDispatchSuccess(`Digest dispatched successfully! Delivery log #${data.result.logId.slice(0, 8)} recorded.`);
        loadSchedule();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDispatching(false);
    }
  };

  const handleSaveSchedule = async () => {
    setSavingSchedule(true);
    setScheduleSaved(false);
    try {
      const res = await fetch('/api/digest/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedule),
      });
      const data = await res.json();
      if (data.success) {
        setScheduleSaved(true);
        setTimeout(() => setScheduleSaved(false), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3 text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm font-medium">Compiling executive KPIs and week-over-week run-rate...</p>
      </div>
    );
  }

  if (!digestData) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 text-center">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white">Executive Digest Unavailable</h2>
        <p className="text-sm text-slate-400 mt-2">Could not compute executive cost briefing.</p>
      </div>
    );
  }

  const isSpike = digestData.weekOverWeekDeltaPercent > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950/20 to-slate-900 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Mail className="w-3.5 h-3.5" />
                <span>Executive Digest Sentinel</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                <span>100% Read-Only Safety</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Executive FinOps Scheduled Digest
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Automated weekly & monthly C-suite intelligence. Delivers week-over-week burn rate trends, top engineering risks, and container savings directly to Slack and Email.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={handleDispatchNow}
              disabled={dispatching}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
            >
              <Send className={`w-4 h-4 ${dispatching ? 'animate-spin' : ''}`} />
              <span>{dispatching ? 'Dispatching...' : 'Dispatch Digest Now'}</span>
            </button>
          </div>
        </div>

        {dispatchSuccess && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{dispatchSuccess}</span>
          </div>
        )}
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Weekly Burn */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Weekly Burn Rate</span>
            {isSpike ? <TrendingUp className="w-4 h-4 text-rose-400" /> : <TrendingDown className="w-4 h-4 text-emerald-400" />}
          </div>
          <p className="text-2xl font-bold text-white tracking-tight font-mono">
            ${digestData.currentWeeklyBurnUsd.toLocaleString()}<span className="text-xs text-slate-500 font-normal">/wk</span>
          </p>
          <p className={`text-[11px] font-bold ${isSpike ? 'text-rose-400' : 'text-emerald-400'}`}>
            {isSpike ? '+' : ''}{digestData.weekOverWeekDeltaPercent}% vs prior 7 days
          </p>
        </div>

        {/* Projected Month-End */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Projected Month-End</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-white tracking-tight font-mono">
            ${digestData.projectedMonthEndUsd.toLocaleString()}<span className="text-xs text-slate-500 font-normal">/mo</span>
          </p>
          <p className="text-[11px] text-slate-400">
            {digestData.budgetConsumptionPercent}% of ${digestData.monthlyBudgetLimitUsd.toLocaleString()} ceiling
          </p>
        </div>

        {/* Quick-Wins Pipeline */}
        <div className="bg-slate-900/60 border border-emerald-900/30 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-400">
            <span>Quick Wins Pipeline</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 tracking-tight font-mono">
            +${digestData.quickWinsPipelineMonthlyUsd.toLocaleString()}<span className="text-xs text-emerald-500/70 font-normal">/mo</span>
          </p>
          <p className="text-[11px] text-emerald-300/80">
            {digestData.activeQuickWinsCount} zero-downtime remediations available
          </p>
        </div>

        {/* Resilience Score */}
        <div className="bg-slate-900/60 border border-indigo-900/30 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-indigo-400">
            <span>Resilience & DR Score</span>
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-indigo-300 tracking-tight font-mono">
            {digestData.resilienceScore}<span className="text-xs text-indigo-500/70 font-normal">/100</span>
          </p>
          <p className="text-[11px] text-slate-400">
            {digestData.activeSpofCount} single points of failure detected
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 space-x-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('preview')}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition-all ${
            activeTab === 'preview'
              ? 'border-blue-500 text-blue-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Executive Briefing Preview</span>
        </button>

        <button
          onClick={() => setActiveTab('schedule')}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition-all ${
            activeTab === 'schedule'
              ? 'border-blue-500 text-blue-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Schedule & Subscriptions</span>
        </button>

        <button
          onClick={() => setActiveTab('dispatch')}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition-all ${
            activeTab === 'dispatch'
              ? 'border-blue-500 text-blue-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Outbound Delivery Audit Feed</span>
        </button>
      </div>

      {/* TAB 1: PREVIEW */}
      {activeTab === 'preview' && (
        <div className="space-y-6">
          {/* Format Selector */}
          <div className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-400 mr-2">Preview Channel:</span>
              <button
                onClick={() => setPreviewFormat('email')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  previewFormat === 'email'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>HTML Email View</span>
              </button>

              <button
                onClick={() => setPreviewFormat('slack')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  previewFormat === 'slack'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Slack Block Kit</span>
              </button>

              <button
                onClick={() => setPreviewFormat('markdown')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  previewFormat === 'markdown'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Markdown Brief</span>
              </button>
            </div>

            <button
              onClick={() =>
                handleCopyCode(
                  previewFormat === 'email'
                    ? formats?.htmlEmail || ''
                    : previewFormat === 'slack'
                    ? JSON.stringify(formats?.slack, null, 2)
                    : formats?.markdown || ''
                )
              }
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span>{copied ? 'Copied' : 'Copy Payload'}</span>
            </button>
          </div>

          {/* HTML Email Preview */}
          {previewFormat === 'email' && formats && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden p-6 flex justify-center">
              <div
                className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl"
                dangerouslySetInnerHTML={{ __html: formats.htmlEmail }}
              />
            </div>
          )}

          {/* Slack Block Kit Preview */}
          {previewFormat === 'slack' && formats && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 flex justify-center">
              <div className="w-full max-w-2xl bg-[#1a1d21] border-l-4 border-l-emerald-500 rounded-r-lg p-5 space-y-4 text-slate-200 text-xs font-sans shadow-2xl">
                <div className="flex items-center space-x-2 text-slate-400 text-[11px]">
                  <span className="font-bold text-white">AWS Manager FinOps Bot</span>
                  <span className="bg-slate-700 text-slate-300 px-1 rounded text-[9px]">APP</span>
                  <span>9:00 AM</span>
                </div>

                <div className="text-base font-bold text-white flex items-center space-x-2">
                  <span>📊 {digestData.digestTitle}</span>
                </div>
                <div className="text-slate-400 text-[11px]">
                  Reporting Window: {digestData.periodLabel} • Generated: {new Date(digestData.generatedAt).toLocaleDateString()}
                </div>

                <div className="border-t border-slate-700 pt-3 leading-relaxed text-slate-300">
                  <strong>Executive Summary:</strong><br />
                  Weekly cloud infrastructure burn rate is <strong>${digestData.currentWeeklyBurnUsd.toLocaleString()}</strong> ({isSpike ? '🔺' : '📉'} <strong>{isSpike ? '+' : ''}{digestData.weekOverWeekDeltaPercent}%</strong> WoW). Projected month-end run-rate stands at <strong>${digestData.projectedMonthEndUsd.toLocaleString()}</strong> against a <strong>${digestData.monthlyBudgetLimitUsd.toLocaleString()}</strong> budget ceiling (<strong>{digestData.budgetConsumptionPercent}%</strong> utilized).
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-800/60 p-3 rounded border border-slate-700 text-xs">
                  <div><strong>Weekly Burn:</strong><br />${digestData.currentWeeklyBurnUsd.toLocaleString()}</div>
                  <div><strong>Week-over-Week:</strong><br />{isSpike ? '🔺' : '📉'} {isSpike ? '+' : ''}{digestData.weekOverWeekDeltaPercent}%</div>
                  <div><strong>Quick Wins:</strong><br />+${digestData.quickWinsPipelineMonthlyUsd.toLocaleString()}/mo</div>
                  <div><strong>Resilience:</strong><br />{digestData.resilienceScore}/100</div>
                </div>

                <div className="space-y-2">
                  <div className="font-bold text-slate-200">🚨 Top 3 Engineering Risk Drivers:</div>
                  {digestData.topRiskDrivers.map((r, i) => (
                    <div key={i} className="bg-slate-800/40 p-2.5 rounded border border-slate-700/80">
                      <span className="text-rose-400 font-bold">{r.severity === 'critical' ? '🔴' : '🟡'} {r.title}</span> — <code className="bg-slate-900 px-1 py-0.5 rounded text-rose-300 font-mono text-[10px]">{r.financialImpact}</code>
                      <div className="text-slate-400 text-[11px] mt-1 pl-3 border-l-2 border-slate-600">{r.recommendation}</div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-700 pt-3 flex space-x-3">
                  <span className="px-3 py-1.5 rounded bg-blue-600 text-white font-bold text-xs cursor-pointer">
                    Open AWS Manager FinOps Console
                  </span>
                  <span className="px-3 py-1.5 rounded bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer">
                    Review K8s Autoscale Savings
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Markdown Preview */}
          {previewFormat === 'markdown' && formats && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6">
              <pre className="text-xs font-mono text-slate-300 overflow-x-auto p-4 rounded-xl bg-slate-900 border border-slate-800 leading-relaxed max-h-[600px]">
                <code>{formats.markdown}</code>
              </pre>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SCHEDULE & SUBSCRIPTIONS */}
      {activeTab === 'schedule' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-lg font-bold text-white">Scheduled Digest Preferences</h3>
            <p className="text-xs text-slate-400">Configure automated delivery cadence and executive distribution lists.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Frequency */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Digest Cadence</label>
              <select
                value={schedule.frequency}
                onChange={(e) => setSchedule({ ...schedule, frequency: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="weekly">Weekly on Monday (Recommended)</option>
                <option value="monthly">Monthly on the 1st</option>
                <option value="daily">Daily Morning Standup Digest</option>
              </select>
            </div>

            {/* Delivery Channel */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-300">Channel Mode</label>
              <select
                value={schedule.channelType}
                onChange={(e) => setSchedule({ ...schedule, channelType: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="slack_and_email">Slack Channel + Email Recipients</option>
                <option value="slack">Slack Primary Webhook Only</option>
                <option value="email">Email Recipients Only</option>
                <option value="webhook">Generic Signed Webhook</option>
              </select>
            </div>

            {/* Email Recipients */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs font-medium text-slate-300">Executive Email Recipients (comma-separated)</label>
              <input
                type="text"
                value={schedule.recipients}
                onChange={(e) => setSchedule({ ...schedule, recipients: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                placeholder="cto@company.com, vp-eng@company.com, finops@company.com"
              />
            </div>

            {/* Toggles */}
            <div className="md:col-span-2 space-y-3">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">Content Inclusions</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center space-x-2 bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={schedule.includeK8s}
                    onChange={(e) => setSchedule({ ...schedule, includeK8s: e.target.checked })}
                    className="rounded border-slate-700 text-blue-600 focus:ring-0"
                  />
                  <span>Kubernetes Waste (EKS)</span>
                </label>

                <label className="flex items-center space-x-2 bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={schedule.includeDrift}
                    onChange={(e) => setSchedule({ ...schedule, includeDrift: e.target.checked })}
                    className="rounded border-slate-700 text-blue-600 focus:ring-0"
                  />
                  <span>IaC Terraform Drift</span>
                </label>

                <label className="flex items-center space-x-2 bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={schedule.includeResilience}
                    onChange={(e) => setSchedule({ ...schedule, includeResilience: e.target.checked })}
                    className="rounded border-slate-700 text-blue-600 focus:ring-0"
                  />
                  <span>Resilience & SPOFs</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <span className="text-xs text-slate-500">Scheduled via standard cron sentinel</span>
            <button
              onClick={handleSaveSchedule}
              disabled={savingSchedule}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all disabled:opacity-50"
            >
              {savingSchedule ? 'Saving...' : scheduleSaved ? 'Saved Successfully!' : 'Save Schedule'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: OUTBOUND DELIVERY AUDIT FEED */}
      {activeTab === 'dispatch' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Outbound Digest Delivery Audit Feed</h3>
              <p className="text-xs text-slate-400">Chronological ledger of dispatched executive briefings with burn rates and recipient counts.</p>
            </div>
            <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1 rounded border border-slate-800">
              {deliveryLogs.length} Dispatches Recorded
            </span>
          </div>

          {deliveryLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No executive digests dispatched yet. Click &quot;Dispatch Digest Now&quot; above to trigger your first briefing.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Title / Cadence</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Recipients</th>
                    <th className="px-4 py-3">Weekly Burn</th>
                    <th className="px-4 py-3">WoW Delta</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {deliveryLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3 text-slate-400 font-mono">
                        {new Date(log.dispatchedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">
                        {log.digestTitle}
                        <span className="text-[10px] text-slate-500 font-normal block uppercase">{log.frequency}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 capitalize">
                        {log.channelType.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-slate-300 font-mono">
                        {log.recipientCount} target(s)
                      </td>
                      <td className="px-4 py-3 text-slate-200 font-mono">
                        ${log.weeklyBurnUsd.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold">
                        <span className={log.weekDeltaPercent > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                          {log.weekDeltaPercent > 0 ? '+' : ''}{log.weekDeltaPercent}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
