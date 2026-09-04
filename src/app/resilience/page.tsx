'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import {
  ShieldAlert,
  ShieldCheck,
  Activity,
  AlertTriangle,
  RotateCw,
  Copy,
  Check,
  ArrowRight,
  Zap,
  Server,
  Database,
  Cloud,
  Layers,
  Clock,
  DollarSign,
  Cpu,
  Flame,
  Globe,
  Radio,
  Sliders
} from 'lucide-react';

export default function ResiliencePage() {
  const [activeTab, setActiveTab] = useState<'strategies' | 'spofs' | 'cross_az' | 'chaos'>('strategies');
  const [report, setReport] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Target SLA Sliders
  const [targetRtoHours, setTargetRtoHours] = useState<number>(1.0);
  const [targetRpoMinutes, setTargetRpoMinutes] = useState<number>(15.0);

  // Chaos Simulator State
  const [chaosType, setChaosType] = useState<'az_loss' | 'region_degradation' | 'db_crash'>('az_loss');
  const [hourlyRevenue, setHourlyRevenue] = useState<number>(4000);
  const [chaosResult, setChaosResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Playbook Modal / Expand
  const [expandedPlaybookId, setExpandedPlaybookId] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  useEffect(() => {
    loadAudit();
    runChaosSimulation('az_loss', 4000);
  }, []);

  const loadAudit = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/resilience/audit');
      const data = await res.json();
      if (data.success) {
        setReport(data.report);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const runChaosSimulation = async (type: string, rev: number) => {
    setIsSimulating(true);
    try {
      const res = await fetch('/api/resilience/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ failureType: type, hourlyRevenueLossUsd: rev }),
      });
      const data = await res.json();
      if (data.success) {
        setChaosResult(data.result);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar connectionStatus="active" isDemoMode={false} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-cyan-600 text-white shadow-lg shadow-teal-500/20">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                  Multi-Region Resilience & Disaster Recovery Auditor
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    SRE Decision Engine
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  Simulate RTO/RPO trade-offs, detect single-points-of-failure (SPOFs), and eliminate costly Cross-AZ network transfer fees.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Tab Switcher */}
          <div className="flex items-center space-x-1 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('strategies')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'strategies' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>RTO/RPO Matrix</span>
            </button>
            <button
              onClick={() => setActiveTab('spofs')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'spofs' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>SPOF Radar</span>
              {report?.spofCount > 0 && (
                <span className="bg-rose-500/20 text-rose-300 text-[10px] font-bold px-1.5 py-0.2 rounded-full border border-rose-500/30">
                  {report.spofCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('cross_az')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'cross_az' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Cross-AZ Traffic</span>
            </button>
            <button
              onClick={() => setActiveTab('chaos')}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'chaos' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Chaos Outage Sim</span>
            </button>
          </div>
        </div>

        {/* Executive Scorecard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Resilience Grade</span>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-emerald-400 font-mono">
                {report?.resilienceGrade || 'B+'}
              </span>
              <span className="text-xs text-slate-400 font-medium">({report?.overallScore || 78}% Score)</span>
            </div>
            <span className="text-[11px] text-slate-500">Based on multi-AZ & redundancy audits</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Estimated Recovery Time (RTO)</span>
            <div className="text-3xl font-extrabold text-cyan-300 font-mono">
              ~{report?.currentRtoHours || 4.0}h
            </div>
            <span className="text-[11px] text-slate-500">Time to restore full user availability</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Estimated Data Loss (RPO)</span>
            <div className="text-3xl font-extrabold text-indigo-300 font-mono">
              ~{report?.currentRpoMinutes || 60.0}m
            </div>
            <span className="text-[11px] text-slate-500">Maximum possible transactional loss</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl space-y-1">
            <span className="text-xs text-slate-400 font-medium">Detected SPOF Vulnerabilities</span>
            <div className="text-3xl font-extrabold text-rose-400 font-mono">
              {report?.spofCount || 3} Vulnerable
            </div>
            <span className="text-[11px] text-slate-500">Single-AZ databases & standalone nodes</span>
          </div>
        </div>

        {/* TAB 1: RTO/RPO STRATEGY SIMULATOR */}
        {activeTab === 'strategies' && (
          <div className="space-y-6">
            {/* Interactive SLA Targets Card */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-cyan-400" />
                    Target Disaster Recovery Objective Simulator
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Adjust target RTO and RPO to see which AWS architectural tier fulfills your enterprise SLA.
                  </p>
                </div>
                <div className="flex items-center space-x-2 text-xs font-mono">
                  <span className="text-slate-400">Current Target:</span>
                  <span className="text-cyan-400 font-bold">RTO &lt; {targetRtoHours}h</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-indigo-400 font-bold">RPO &lt; {targetRpoMinutes}m</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {/* RTO Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">Target Recovery Time Objective (RTO):</span>
                    <span className="text-cyan-400 font-bold font-mono">{targetRtoHours} Hours</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="12"
                    step="0.2"
                    value={targetRtoHours}
                    onChange={(e) => setTargetRtoHours(Number(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>15 min</span>
                    <span>1 hour</span>
                    <span>4 hours</span>
                    <span>12 hours</span>
                  </div>
                </div>

                {/* RPO Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">Target Recovery Point Objective (RPO):</span>
                    <span className="text-indigo-400 font-bold font-mono">{targetRpoMinutes} Minutes</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="120"
                    step="5"
                    value={targetRpoMinutes}
                    onChange={(e) => setTargetRpoMinutes(Number(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>&lt; 1 min</span>
                    <span>15 min</span>
                    <span>60 min</span>
                    <span>120 min</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Strategy Comparison Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {report?.strategies?.map((s: any, idx: number) => {
                const isSelected =
                  targetRtoHours <= 0.5 && targetRpoMinutes <= 1
                    ? s.name === 'Active-Active Multi-Region'
                    : targetRtoHours <= 1.0 && targetRpoMinutes <= 15
                    ? s.name === 'Warm Standby'
                    : targetRtoHours <= 4.0
                    ? s.name === 'Pilot Light'
                    : s.name === 'Backup & Restore';

                return (
                  <div
                    key={idx}
                    className={`rounded-xl p-5 flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'bg-gradient-to-b from-blue-950/60 to-slate-900 border-2 border-cyan-500 shadow-xl shadow-cyan-500/10 scale-105'
                        : 'bg-slate-900/70 border border-slate-800'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white">{s.name}</h4>
                        {s.isCurrentRecommended && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            RECOMMENDED
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-xs font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-400">RTO:</span>
                          <span className="text-cyan-300 font-bold">{s.rtoLabel}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">RPO:</span>
                          <span className="text-indigo-300 font-bold">{s.rpoLabel}</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-slate-800/50">
                          <span className="text-slate-400">DR Overhead:</span>
                          <span className="text-emerald-400 font-bold">+${s.monthlyOverheadUsd}/mo</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 leading-relaxed">{s.description}</p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-800/80 text-[10px] text-slate-500">
                      <span className="font-semibold text-slate-400 block">Best For:</span>
                      {s.suitability}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: SPOF RADAR */}
        {activeTab === 'spofs' && (
          <div className="space-y-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    Discovered Single Points of Failure (SPOFs)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Critical infrastructure components lacking multi-AZ replication or high-availability failover.
                  </p>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  {report?.spofFindings?.length || 0} Findings Detected
                </span>
              </div>

              <div className="divide-y divide-slate-800/80">
                {report?.spofFindings?.map((s: any) => (
                  <div key={s.id} className="p-5 hover:bg-slate-800/30 transition-colors space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            s.severity === 'critical'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {s.severity}
                        </span>
                        <div>
                          <span className="font-bold text-xs text-white">{s.title}</span>
                          <span className="text-[11px] text-slate-500 ml-2 font-mono">({s.resourceId})</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 text-xs">
                        <span className="text-slate-400 font-mono text-[11px]">
                          Est. Cost: <span className="text-emerald-400">+${s.remediationPlaybook.costImpactUsd}/mo</span>
                        </span>
                        <button
                          onClick={() => setExpandedPlaybookId(expandedPlaybookId === s.id ? null : s.id)}
                          className="px-3 py-1 rounded text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium transition-all"
                        >
                          {expandedPlaybookId === s.id ? 'Hide Playbook' : 'View Terraform Fix'}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300">{s.impactDescription}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/60 font-mono text-[11px]">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-sans font-semibold block">Current State</span>
                        <span className="text-rose-300">{s.currentAvailability}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-sans font-semibold block">Recommended State</span>
                        <span className="text-emerald-400">{s.recommendedAvailability}</span>
                      </div>
                    </div>

                    {/* Expandable Remediation Playbook */}
                    {expandedPlaybookId === s.id && (
                      <div className="bg-slate-950 p-4 rounded-lg border border-blue-500/30 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-cyan-400">Terraform Remediation Code</span>
                          <button
                            onClick={() => handleCopy(s.remediationPlaybook.terraform, s.id)}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-200"
                          >
                            {copiedCodeId === s.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedCodeId === s.id ? 'Copied!' : 'Copy Code'}</span>
                          </button>
                        </div>
                        <pre className="text-xs font-mono text-slate-200 overflow-x-auto p-2 bg-slate-900 rounded border border-slate-800">
                          {s.remediationPlaybook.terraform}
                        </pre>

                        <div className="pt-2">
                          <span className="text-xs font-semibold text-slate-400 block mb-1">Instant AWS CLI Command:</span>
                          <pre className="text-[11px] font-mono text-cyan-300 bg-slate-900 p-2 rounded border border-slate-800 overflow-x-auto">
                            {s.remediationPlaybook.cli}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CROSS-AZ TRAFFIC */}
        {activeTab === 'cross_az' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-xl space-y-1">
                <span className="text-xs text-slate-400 font-medium">Monthly Cross-AZ Traffic</span>
                <div className="text-3xl font-extrabold text-cyan-400 font-mono">
                  {report?.crossAzTrafficGb || 4550} GB
                </div>
                <span className="text-[11px] text-slate-500">Traversing availability zones</span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-xl space-y-1">
                <span className="text-xs text-slate-400 font-medium">Inter-AZ Transfer Fees</span>
                <div className="text-3xl font-extrabold text-rose-400 font-mono">
                  ${report?.crossAzLeakageUsd?.toFixed(2) || '45.50'}/mo
                </div>
                <span className="text-[11px] text-slate-500">Billed at $0.01 per GB in each direction</span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-xl space-y-1">
                <span className="text-xs text-slate-400 font-medium">Potential Optimization</span>
                <div className="text-3xl font-extrabold text-emerald-400 font-mono">
                  Save 85%
                </div>
                <span className="text-[11px] text-slate-500">Via AZ-affinity and VPC Gateway endpoints</span>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-cyan-400" />
                Cross-AZ Network Transfer Recommendations
              </h3>

              <div className="space-y-3 text-xs">
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">1. Implement Availability Zone Affinity Routing</span>
                    <span className="text-emerald-400 font-mono font-semibold">Save ~$28.00/mo</span>
                  </div>
                  <p className="text-slate-400">
                    Currently, microservices in Zone 1a frequently query database replicas in Zone 1b. By pinning container workloads to local AZ nodes, inter-AZ network egress fees are eliminated.
                  </p>
                </div>

                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">2. Attach AWS VPC Gateway Endpoint for S3</span>
                    <span className="text-emerald-400 font-mono font-semibold">100% Free Transfer</span>
                  </div>
                  <p className="text-slate-400">
                    S3 bucket reads from private subnets currently route through the shared NAT Gateway ($0.045/GB). Adding a free AWS VPC Gateway Endpoint routes traffic over the AWS private backbone with zero data processing fees.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CHAOS OUTAGE SIMULATOR */}
        {activeTab === 'chaos' && (
          <div className="space-y-6">
            {/* Control Bar */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center space-x-2">
                <Flame className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">Select Failure Scenario</h3>
                  <p className="text-[11px] text-slate-400">Simulate real-world cloud datacenter catastrophes.</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setChaosType('az_loss');
                    runChaosSimulation('az_loss', hourlyRevenue);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    chaosType === 'az_loss'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  AZ Loss (ap-southeast-1a)
                </button>
                <button
                  onClick={() => {
                    setChaosType('db_crash');
                    runChaosSimulation('db_crash', hourlyRevenue);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    chaosType === 'db_crash'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  Primary DB Node Crash
                </button>
                <button
                  onClick={() => {
                    setChaosType('region_degradation');
                    runChaosSimulation('region_degradation', hourlyRevenue);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    chaosType === 'region_degradation'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  Full Regional Outage
                </button>
              </div>
            </div>

            {/* Simulation Results */}
            {chaosResult && (
              <div className="space-y-4">
                {/* Outage Summary Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                    <span className="text-xs text-slate-400 font-medium">Outage Classification</span>
                    <div className="mt-1 font-bold text-sm text-white">{chaosResult.failureType}</div>
                    <span className="text-[10px] text-amber-400 font-medium uppercase mt-0.5 block">
                      Target: {chaosResult.targetAz}
                    </span>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                    <span className="text-xs text-slate-400 font-medium">Estimated Recovery Time</span>
                    <div className="mt-1 font-bold text-2xl text-cyan-300 font-mono">
                      ~{chaosResult.estimatedDowntimeMinutes} Minutes
                    </div>
                    <span className="text-[10px] text-slate-500">Until secondary instances assume master</span>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                    <span className="text-xs text-slate-400 font-medium">Projected Business Exposure</span>
                    <div className="mt-1 font-bold text-2xl text-rose-400 font-mono">
                      ${chaosResult.estimatedFinancialLossUsd.toLocaleString()}
                    </div>
                    <span className="text-[10px] text-slate-500">Based on ${hourlyRevenue}/hr revenue</span>
                  </div>
                </div>

                {/* Impacted Workloads Table */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                  <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between text-xs font-semibold text-white uppercase tracking-wider">
                    <span>Workload Blast Radius ({chaosResult.workloadImpacts.length} Components)</span>
                    <span className="text-slate-400 font-normal">Real-time failover behavior</span>
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {chaosResult.workloadImpacts.map((w: any, idx: number) => (
                      <div key={idx} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-bold text-white">{w.name}</span>
                            <span className="text-[11px] text-slate-500">({w.type})</span>
                          </div>
                          <p className="text-slate-400 text-[11px]">{w.details}</p>
                        </div>

                        <div className="flex items-center space-x-3 shrink-0 font-mono">
                          <span className="text-slate-400 text-[11px]">
                            {w.recoveryTimeMinutes === 0 ? '0s recovery' : `~${w.recoveryTimeMinutes}m ETR`}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              w.status === 'online'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : w.status === 'failover_active'
                                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                : w.status === 'degraded'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {w.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
