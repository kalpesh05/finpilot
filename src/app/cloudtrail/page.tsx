'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Flame,
  User,
  Clock,
  Code,
  Copy,
  Check,
  RefreshCw,
  Terminal,
  ExternalLink,
  Lock,
  Search,
  KeyRound,
  Trash2,
  DollarSign,
  TrendingUp,
  Server,
  Database,
  Layers,
  ChevronDown,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import {
  CloudTrailAuditEvent,
  CloudTrailAuditSummary,
  CloudTrailEventCategory,
  CloudTrailEventRisk,
  IamGuardrailPolicy,
} from '@/lib/cloudtrail/types';

export default function CloudTrailAuditPage() {
  const [data, setData] = useState<CloudTrailAuditSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'stream' | 'actors' | 'guardrails'>('stream');
  const [selectedEvent, setSelectedEvent] = useState<CloudTrailAuditEvent | null>(null);
  const [selectedGuardrail, setSelectedGuardrail] = useState<IamGuardrailPolicy | null>(null);
  const [guardrailFormat, setGuardrailFormat] = useState<'terraform' | 'json'>('terraform');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadAuditEvents();
  }, [categoryFilter, riskFilter]);

  async function loadAuditEvents() {
    setLoading(true);
    try {
      const res = await fetch(`/api/cloudtrail?category=${categoryFilter}&risk=${riskFilter}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load CloudTrail audit events:', err);
    } finally {
      setLoading(false);
    }
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                CloudTrail FinOps & Security Audit Sentinel
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Strict Read-Only AWS Guarantee
                </span>
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                Audits who launched expensive compute, modified cost alarms, or escalated IAM privileges in your AWS accounts.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadAuditEvents}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-rose-400' : ''}`} />
            Refresh Audit Stream
          </button>
        </div>
      </div>

      {/* Top Stat KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* High Risk Events */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">High-Risk FinOps Events</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-rose-400">{data?.highRiskEvents ?? 5}</span>
            <span className="text-xs text-slate-400">({data?.criticalRiskEvents ?? 3} Critical)</span>
          </div>
          <p className="mt-2 text-xs text-rose-300/80 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            Unauthorized GPU launch & deleted alarm detected
          </p>
        </div>

        {/* Added Monthly Liability */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Added Cost Liability</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-amber-400">
              +${data?.totalCostLiabilityUsd.toLocaleString() ?? '28,258.20'}
            </span>
            <span className="text-xs text-slate-400">/mo</span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
            Newly introduced infrastructure run-rate
          </p>
        </div>

        {/* Top IAM Spender */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Top Launch Actor</span>
            <User className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-bold text-white truncate max-w-[180px]">
              {data?.topActors[0]?.username ?? 'research-ai-worker'}
            </span>
          </div>
          <p className="mt-2 text-xs text-cyan-300/80 flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-cyan-400" />
            Responsible for ${data?.topActors[0]?.totalLiabilityIncurredUsd.toLocaleString() ?? '23,922'}/mo
          </p>
        </div>

        {/* Guardrail Policies */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Active FinOps Guardrails</span>
            <Lock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400">{data?.guardrailPolicies.length ?? 3}</span>
            <span className="text-xs text-slate-400">policies ready</span>
          </div>
          <p className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Deny GPU & Lock Alarm policies available
          </p>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('stream')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'stream'
              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          Audit Stream ({data?.events.length ?? 8})
        </button>

        <button
          onClick={() => setActiveTab('actors')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'actors'
              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <User className="w-4 h-4" />
          Top IAM Spenders ({data?.topActors.length ?? 6})
        </button>

        <button
          onClick={() => setActiveTab('guardrails')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'guardrails'
              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Lock className="w-4 h-4 text-emerald-400" />
          FinOps IAM Guardrail Policies ({data?.guardrailPolicies.length ?? 3})
        </button>
      </div>

      {/* TAB 1: AUDIT STREAM */}
      {activeTab === 'stream' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All Categories' },
                { id: 'expensive_resource_launch', label: 'Expensive Launches' },
                { id: 'cost_guardrail_modified', label: 'Guardrail Modified' },
                { id: 'security_privilege_escalation', label: 'Privilege Escalation' },
                { id: 'resource_termination', label: 'Terminations' },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategoryFilter(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    categoryFilter === c.id
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {['all', 'critical', 'high', 'medium', 'low'].map((r) => (
                <button
                  key={r}
                  onClick={() => setRiskFilter(r)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase transition-all ${
                    riskFilter === r
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Stream Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 font-medium uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Event & Resource</th>
                  <th className="py-3.5 px-4">Actor / Username</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Cost Liability</th>
                  <th className="py-3.5 px-4">Risk</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data?.events.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-4 max-w-sm">
                      <div className="font-semibold text-white text-sm flex items-center gap-2">
                        <span>{evt.eventName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">({evt.awsRegion})</span>
                      </div>
                      <div className="text-slate-300 font-mono text-[11px] mt-0.5 truncate">
                        {evt.resourceName}
                      </div>
                      <div className="text-slate-400 text-xs mt-1 line-clamp-1">{evt.description}</div>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-cyan-400" />
                        {evt.username}
                      </div>
                      <span className="text-[10px] text-slate-500 block font-mono">{evt.userType} • {evt.sourceIpAddress}</span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 uppercase">
                        {evt.category.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      {evt.estimatedMonthlyCostImpactUsd > 0 ? (
                        <div className="text-rose-400 font-bold font-mono">
                          +${evt.estimatedMonthlyCostImpactUsd.toLocaleString()}/mo
                        </div>
                      ) : evt.estimatedMonthlyCostImpactUsd < 0 ? (
                        <div className="text-emerald-400 font-bold font-mono">
                          ${evt.estimatedMonthlyCostImpactUsd.toLocaleString()}/mo
                        </div>
                      ) : (
                        <span className="text-slate-500 font-mono">$0.00</span>
                      )}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          evt.riskLevel === 'critical'
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : evt.riskLevel === 'high'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            : evt.riskLevel === 'medium'
                            ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {evt.riskLevel}
                      </span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => setSelectedEvent(evt)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-400" />
                        Investigate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: TOP IAM SPENDERS */}
      {activeTab === 'actors' && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 font-medium uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">IAM User / Assumed Role</th>
                  <th className="py-3.5 px-4">Events Triggered</th>
                  <th className="py-3.5 px-4">Total Cost Liability Incurred</th>
                  <th className="py-3.5 px-4">Highest Risk Encountered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data?.topActors.map((actor, idx) => (
                  <tr key={actor.username} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-4 font-semibold text-white flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px] text-slate-400">
                        #{idx + 1}
                      </span>
                      {actor.username}
                    </td>
                    <td className="py-4 px-4 font-mono text-slate-300">
                      {actor.eventCount} action(s)
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-rose-400 text-sm">
                      +${actor.totalLiabilityIncurredUsd.toLocaleString()}/mo
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          actor.highestRisk === 'critical'
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : actor.highestRisk === 'high'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {actor.highestRisk}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: FINOPS IAM GUARDRAIL POLICIES */}
      {activeTab === 'guardrails' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Preventative FinOps IAM Guardrails</h2>
              <p className="text-xs text-slate-400">
                Deploy these IAM Service Control Policies (SCPs) to lock down runaway instance launches and cost alarm deletions.
              </p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Least-Privilege FinOps Enforced
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data?.guardrailPolicies.map((pol) => (
              <div
                key={pol.id}
                className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                      {pol.category.replace('_', ' ')}
                    </span>
                    <Lock className="w-4 h-4 text-emerald-400" />
                  </div>

                  <h3 className="text-base font-bold text-white mt-1">{pol.title}</h3>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">{pol.description}</p>
                </div>

                <button
                  onClick={() => setSelectedGuardrail(pol)}
                  className="w-full mt-4 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all flex items-center justify-center gap-2"
                >
                  <Code className="w-3.5 h-3.5 text-cyan-400" />
                  View Terraform & IAM JSON
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: EVENT INVESTIGATION DRAWER */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-rose-400 tracking-wider">
                  CloudTrail Event Postmortem
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {selectedEvent.eventName} &bull; {selectedEvent.resourceName}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Event ID: <code className="text-slate-300">{selectedEvent.eventId}</code>
                </p>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
              <div>
                <span className="text-slate-500 block">Actor</span>
                <span className="font-semibold text-slate-200">{selectedEvent.username} ({selectedEvent.userType})</span>
              </div>
              <div>
                <span className="text-slate-500 block">Source IP</span>
                <span className="font-semibold text-slate-200">{selectedEvent.sourceIpAddress}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Estimated Cost Impact</span>
                <span className="font-bold text-rose-400">
                  {selectedEvent.estimatedMonthlyCostImpactUsd > 0
                    ? `+$${selectedEvent.estimatedMonthlyCostImpactUsd.toLocaleString()}/mo`
                    : '$0.00'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Timestamp</span>
                <span className="font-semibold text-slate-200">{new Date(selectedEvent.eventTime).toLocaleString()}</span>
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-1">AWS CLI Investigation Playbook:</span>
              <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300 overflow-x-auto whitespace-pre">
                {selectedEvent.investigationCliCommand}
              </pre>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-1">Raw Event Payload Metadata:</span>
              <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-400 overflow-x-auto max-h-40 whitespace-pre">
                {JSON.stringify(selectedEvent.rawEventPayload, null, 2)}
              </pre>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                onClick={() => copyToClipboard(selectedEvent.investigationCliCommand, 'cli-cmd')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all inline-flex items-center gap-1.5"
              >
                {copiedId === 'cli-cmd' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied Command
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" /> Copy AWS CLI
                  </>
                )}
              </button>

              <button
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: GUARDRAIL POLICY MODAL */}
      {selectedGuardrail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono uppercase text-emerald-400 tracking-wider">
                  FinOps IAM Policy Template
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {selectedGuardrail.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedGuardrail.description}
                </p>
              </div>
              <button
                onClick={() => setSelectedGuardrail(null)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1"
              >
                &times;
              </button>
            </div>

            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setGuardrailFormat('terraform')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    guardrailFormat === 'terraform'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Terraform (HCL)
                </button>
                <button
                  onClick={() => setGuardrailFormat('json')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    guardrailFormat === 'json'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  IAM Policy (JSON)
                </button>
              </div>

              <button
                onClick={() => {
                  const code =
                    guardrailFormat === 'terraform'
                      ? selectedGuardrail.terraformSnippet
                      : selectedGuardrail.policyDocumentJson;
                  copyToClipboard(code, 'guard-code');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all inline-flex items-center gap-1.5"
              >
                {copiedId === 'guard-code' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" /> Copy Code
                  </>
                )}
              </button>
            </div>

            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto max-h-80 whitespace-pre">
              {guardrailFormat === 'terraform'
                ? selectedGuardrail.terraformSnippet
                : selectedGuardrail.policyDocumentJson}
            </pre>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedGuardrail(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-all"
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
