'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  ShieldCheck,
  AlertTriangle,
  Clock,
  DollarSign,
  Calendar,
  Layers,
  Terminal,
  FileCode,
  Copy,
  Check,
  RefreshCw,
  Info,
  Server,
  Database,
  Cpu,
  Boxes,
  Globe,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Sliders,
  ShieldAlert,
} from 'lucide-react';
import {
  HealthEventsSummary,
  AwsHealthEvent,
  DeprecationRadarItem,
  SupportTier,
} from '@/lib/health-events/types';

export default function HealthEventsPage() {
  const [data, setData] = useState<HealthEventsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'events' | 'radar' | 'regional' | 'playbooks'>('events');
  const [urgencyFilter, setUrgencyFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedEvent, setSelectedEvent] = useState<AwsHealthEvent | null>(null);
  const [simulatedTier, setSimulatedTier] = useState<SupportTier>('business_enterprise');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadData(simulatedTier);
  }, [simulatedTier]);

  async function loadData(tier: SupportTier) {
    setLoading(true);
    try {
      const res = await fetch(`/api/health-events?tier=${tier}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
        if (!selectedEvent && json.events && json.events.length > 0) {
          setSelectedEvent(json.events[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load AWS health events:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const filteredEvents = (data?.events || []).filter((e) => {
    if (urgencyFilter !== 'all' && e.urgency !== urgencyFilter) return false;
    if (categoryFilter !== 'all' && e.eventTypeCategory !== categoryFilter) return false;
    return true;
  });

  const getServiceIcon = (service: string) => {
    switch (service.toUpperCase()) {
      case 'EC2':
        return <Server className="w-4 h-4 text-amber-400" />;
      case 'RDS':
        return <Database className="w-4 h-4 text-blue-400" />;
      case 'LAMBDA':
        return <Cpu className="w-4 h-4 text-orange-400" />;
      case 'EKS':
        return <Boxes className="w-4 h-4 text-cyan-400" />;
      case 'CLOUDFRONT':
        return <Globe className="w-4 h-4 text-purple-400" />;
      default:
        return <Activity className="w-4 h-4 text-emerald-400" />;
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case 'critical':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-500/10 border border-rose-500/30 text-rose-400">Critical</span>;
      case 'high':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-400">High</span>;
      case 'medium':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-500/10 border border-blue-500/30 text-blue-400">Medium</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-500/10 border border-slate-500/30 text-slate-400">Info</span>;
    }
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                AWS Health & Deprecation Sentinel
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Proactive AWS Health API ingestion, upcoming hardware retirement alerts, engine deprecation countdown radar, and zero-downtime remediation playbooks.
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

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Support Tier Simulator Switcher */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            <button
              onClick={() => setSimulatedTier('business_enterprise')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                simulatedTier === 'business_enterprise'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Enterprise Tier
            </button>
            <button
              onClick={() => setSimulatedTier('basic_developer')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                simulatedTier === 'basic_developer'
                  ? 'bg-blue-600 text-white shadow'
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
            {data.supportTier.reason}{' '}
            <a
              href={data.supportTier.upgradeLink}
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
            <span className="font-semibold text-white">Direct AWS Health API Connected: </span>
            {data?.supportTier.reason}
          </div>
        </div>
      )}

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Fleet Health Score</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight flex items-baseline gap-2">
            {data?.overallHealthScore ?? '--'}
            <span className="text-xs font-normal text-slate-400">/ 100</span>
          </div>
          <div className="text-xs text-emerald-400 mt-2 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Normal Operating Posture
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Urgent Actions</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-bold text-rose-400 tracking-tight">
            {data?.criticalUrgentCount ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            Requires off-peak intervention
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Scheduled Maintenance</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight">
            {data?.scheduledMaintenances ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            Next: Tue 04:00 UTC (RDS OS)
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Upcoming Deprecations</span>
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold text-amber-400 tracking-tight">
            {data?.upcomingDeprecations ?? 0}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            MySQL 5.7, Node 16, EKS 1.27
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Surcharge Risk</span>
            <DollarSign className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-bold text-white tracking-tight">
            ${(data?.totalFinancialExposureUsd ?? 0).toLocaleString()}
            <span className="text-xs font-normal text-slate-400">/mo</span>
          </div>
          <div className="text-xs text-rose-400 mt-2 font-medium">
            Avoidable with version upgrades
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-6">
        <button
          onClick={() => setActiveTab('events')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'events'
              ? 'border-rose-500 text-rose-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-4 h-4" />
          Active Health Events ({filteredEvents.length})
        </button>
        <button
          onClick={() => setActiveTab('radar')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'radar'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Deprecation Countdown Radar ({data?.deprecationRadar.length ?? 0})
        </button>
        <button
          onClick={() => setActiveTab('regional')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'regional'
              ? 'border-cyan-500 text-cyan-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe className="w-4 h-4" />
          Regional AWS Status ({data?.regionalStatus.length ?? 0})
        </button>
        <button
          onClick={() => setActiveTab('playbooks')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'playbooks'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Terminal className="w-4 h-4" />
          Zero-Downtime Playbooks
        </button>
      </div>

      {/* TAB 1: ACTIVE HEALTH EVENTS */}
      {activeTab === 'events' && (
        <div className="space-y-6">
          {/* Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/40 p-3.5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Urgency:</span>
              {['all', 'critical', 'high', 'medium'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setUrgencyFilter(lvl)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition ${
                    urgencyFilter === lvl
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Category:</span>
              {[
                { id: 'all', label: 'All' },
                { id: 'scheduledChange', label: 'Scheduled Maintenance' },
                { id: 'accountNotification', label: 'Deprecation Notices' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    categoryFilter === cat.id
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Master-Detail Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Events List (Left 5 Cols) */}
            <div className="lg:col-span-5 space-y-3">
              {filteredEvents.map((evt) => {
                const isSelected = selectedEvent?.arn === evt.arn;
                return (
                  <div
                    key={evt.arn}
                    onClick={() => setSelectedEvent(evt)}
                    className={`p-4 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? 'bg-slate-900 border-rose-500/60 shadow-lg shadow-rose-950/20 ring-1 ring-rose-500/40'
                        : 'bg-slate-900/50 border-slate-800/80 hover:bg-slate-900/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        {getServiceIcon(evt.service)}
                        <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                          {evt.service} • {evt.region}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {getUrgencyBadge(evt.urgency)}
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {evt.daysRemaining}d left
                        </span>
                      </div>
                    </div>

                    <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">
                      {evt.summary}
                    </h3>

                    <div className="flex items-center justify-between text-xs text-slate-400 mt-2.5 pt-2.5 border-t border-slate-800/60">
                      <span>{evt.affectedEntities.length} affected resource{evt.affectedEntities.length !== 1 ? 's' : ''}</span>
                      {evt.financialImpact.estimatedCostUsd > 0 && (
                        <span className="text-rose-400 font-semibold">
                          +${evt.financialImpact.estimatedCostUsd}/mo risk
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Event Detail & Playbook Drawer (Right 7 Cols) */}
            <div className="lg:col-span-7">
              {selectedEvent ? (
                <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
                  {/* Top Header */}
                  <div className="border-b border-slate-800 pb-4">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        {getServiceIcon(selectedEvent.service)}
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {selectedEvent.service}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          {selectedEvent.region}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {getUrgencyBadge(selectedEvent.urgency)}
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          {selectedEvent.daysRemaining} Days Until Deadline
                        </span>
                      </div>
                    </div>

                    <h2 className="text-lg font-bold text-white leading-snug">
                      {selectedEvent.summary}
                    </h2>
                    <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                      {selectedEvent.description}
                    </p>
                  </div>

                  {/* Affected Entities */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-400" />
                      Affected Cloud Resources ({selectedEvent.affectedEntities.length})
                    </h3>
                    <div className="space-y-2">
                      {selectedEvent.affectedEntities.map((entity, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-cyan-300">
                              {entity.entityValue}
                            </span>
                            <span className="text-slate-400">({entity.entityType})</span>
                          </div>
                          {entity.tags && (
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(entity.tags).map(([k, v]) => (
                                <span
                                  key={k}
                                  className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800"
                                >
                                  {k}: <span className="text-slate-200">{v}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Financial & Risk Impact */}
                  {selectedEvent.financialImpact && (
                    <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-1">
                      <div className="text-xs font-semibold uppercase tracking-wider text-rose-400 flex items-center gap-2">
                        <DollarSign className="w-4 h-4" /> Financial Risk Assessment
                      </div>
                      <div className="text-sm font-medium text-white">
                        {selectedEvent.financialImpact.description}
                      </div>
                    </div>
                  )}

                  {/* Copyable Remediation Playbook */}
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-emerald-400" />
                        1-Click Remediation Playbook (Zero-Downtime)
                      </h3>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        ~{selectedEvent.remediation.estimatedEffortMinutes} min effort
                      </span>
                    </div>

                    {/* AWS CLI Tab */}
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span className="font-mono text-emerald-400 flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5" /> AWS CLI Command
                        </span>
                        <button
                          onClick={() =>
                            copyToClipboard(
                              selectedEvent.remediation.cliSnippet,
                              `cli-${selectedEvent.arn}`
                            )
                          }
                          className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 transition"
                        >
                          {copiedId === `cli-${selectedEvent.arn}` ? (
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
                        {selectedEvent.remediation.cliSnippet}
                      </pre>
                    </div>

                    {/* Step-by-Step Console Guide */}
                    <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-4 space-y-2">
                      <div className="text-xs font-semibold text-slate-300 mb-1">
                        Step-by-Step Console Walkthrough:
                      </div>
                      <ol className="list-decimal list-inside space-y-1 text-xs text-slate-400">
                        {selectedEvent.remediation.consoleSteps.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-slate-400">
                  Select an event to view details and zero-downtime remediation playbooks.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DEPRECATION RADAR */}
      {activeTab === 'radar' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-200 text-sm flex items-start gap-3">
            <Calendar className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">AWS Engine & Runtime Deprecation Radar: </span>
              Tracks database engines, Kubernetes versions, and serverless runtimes approaching end-of-life. Proactively models projected AWS Extended Support penalty charges.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(data?.deprecationRadar || []).map((item) => (
              <div
                key={item.id}
                className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {item.category}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        item.daysRemaining <= 30
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      }`}
                    >
                      {item.daysRemaining} Days Left
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{item.technology}</h3>

                  <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                    <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                      <span className="text-slate-400 block mb-1">Current Version</span>
                      <span className="font-mono font-semibold text-rose-400">
                        {item.currentVersion}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                      <span className="text-slate-400 block mb-1">Recommended Version</span>
                      <span className="font-mono font-semibold text-emerald-400">
                        {item.recommendedVersion}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-slate-300">
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">End-of-Support Date:</span>
                      <span className="font-semibold text-white">{item.eolDate}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">AWS Extended Support Fee:</span>
                      <span className="font-semibold text-amber-400">
                        {item.extendedSupportFeePerUnit}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Affected Live Resources:</span>
                      <span className="font-semibold text-cyan-300">
                        {item.affectedResourcesCount} resource{item.affectedResourcesCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {item.totalMonthlyRiskUsd > 0 && (
                      <div className="flex justify-between py-1">
                        <span className="text-slate-400">Monthly Surcharge Risk:</span>
                        <span className="font-bold text-rose-400">
                          +${item.totalMonthlyRiskUsd.toLocaleString()}/mo
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    Upgrade Complexity:{' '}
                    <span className="font-semibold text-slate-200 capitalize">
                      {item.upgradeComplexity}
                    </span>
                  </span>
                  <a
                    href={item.upgradeDocsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold"
                  >
                    AWS Upgrade Guide <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: REGIONAL STATUS */}
      {activeTab === 'regional' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(data?.regionalStatus || []).map((region) => (
              <div
                key={region.regionCode}
                className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <Globe className="w-6 h-6 text-emerald-400" />
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 capitalize">
                    {region.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white">{region.regionName}</h3>
                  <span className="text-xs font-mono text-slate-400">{region.regionCode}</span>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Impaired Services:</span>
                    <span className="font-semibold text-emerald-400">
                      {region.impairedServicesCount}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Active Incidents:</span>
                    <span className="font-semibold text-emerald-400">
                      {region.activeIncidentsCount}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Telemetry Latency:</span>
                    <span className="font-semibold text-slate-200">{region.latencyMs} ms</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ZERO-DOWNTIME PLAYBOOKS */}
      {activeTab === 'playbooks' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Playbook 1: EC2 Hypervisor Move */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  EC2 Maintenance
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                  Zero-Downtime
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                Graceful Hypervisor Hardware Migration (Stop/Start)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                When AWS schedules instance retirement due to physical hardware degradation, stopping and starting the instance reprovisions it onto a healthy host hypervisor.
              </p>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto">
                aws ec2 stop-instances --instance-ids &lt;INSTANCE_ID&gt;<br />
                aws ec2 wait instance-stopped --instance-ids &lt;INSTANCE_ID&gt;<br />
                aws ec2 start-instances --instance-ids &lt;INSTANCE_ID&gt;
              </div>
            </div>

            {/* Playbook 2: RDS Blue/Green Upgrade */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  RDS Engine Upgrade
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                  &lt; 60s Cutover
                </span>
              </div>
              <h3 className="text-base font-bold text-white">
                MySQL 5.7 to 8.0 Blue/Green Zero-Downtime Cutover
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Creates a staging replica cluster, upgrades it to 8.0 in parallel, keeps data synchronized, and performs a 1-click switchover with under 60 seconds of brief read-only buffer.
              </p>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto">
                aws rds create-blue-green-deployment \<br />
                &nbsp;&nbsp;--blue-green-deployment-name mysql-upgrade \<br />
                &nbsp;&nbsp;--source-arn &lt;DB_ARN&gt; \<br />
                &nbsp;&nbsp;--target-engine-version 8.0.36
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
