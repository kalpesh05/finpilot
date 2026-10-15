'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  AlertTriangle,
  FileText,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Layers,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Info,
  CheckCircle2,
  Sliders,
  ChevronRight,
  Zap,
  Globe,
  Database,
  Server,
  Cpu,
  Radio,
  BookOpen,
  ArrowRight,
  Calculator,
  History,
} from 'lucide-react';
import {
  PricingRadarSummary,
  AccountPricingExposure,
  ServicePricingDocProfile,
  AwsDocUpdate,
  TrapSeverity,
} from '@/lib/pricing-radar/types';

export default function PricingRadarPage() {
  const [summary, setSummary] = useState<PricingRadarSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'exposures' | 'catalog' | 'updates' | 'simulator'>('exposures');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('all');
  const [extractUrlInput, setExtractUrlInput] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractMessage, setExtractMessage] = useState<string | null>(null);

  // Simulator State
  const [simIpv4Count, setSimIpv4Count] = useState<number>(25);
  const [simNatGb, setSimNatGb] = useState<number>(2500);
  const [simS3Transitions, setSimS3Transitions] = useState<number>(5000000);
  const [simCloudwatchGb, setSimCloudwatchGb] = useState<number>(800);

  useEffect(() => {
    fetchRadarData();
  }, []);

  const fetchRadarData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/pricing-radar');
      const data = await res.json();
      if (data.success) {
        setSummary(data);
      }
    } catch (err) {
      console.error('Failed to fetch pricing radar data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExtractServiceDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extractUrlInput.trim()) return;

    try {
      setIsExtracting(true);
      setExtractMessage(null);
      const res = await fetch('/api/pricing-radar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service: extractUrlInput.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setExtractMessage(`Successfully parsed doc profile for ${extractUrlInput}!`);
        await fetchRadarData();
        setExtractUrlInput('');
      } else {
        setExtractMessage('Failed to extract: ' + (data.error || 'Unknown error'));
      }
    } catch (err: any) {
      setExtractMessage('Error parsing doc: ' + err.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const filteredExposures = (summary?.liveExposures || []).filter((exp) => {
    if (selectedServiceFilter !== 'all' && exp.serviceKey !== selectedServiceFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        exp.title.toLowerCase().includes(q) ||
        exp.serviceName.toLowerCase().includes(q) ||
        exp.recommendation.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredProfiles = (summary?.profiles || []).filter((p) => {
    if (selectedServiceFilter !== 'all' && p.serviceKey !== selectedServiceFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.serviceName.toLowerCase().includes(q) ||
        p.overviewSummary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getSeverityBadge = (severity: TrapSeverity) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <ShieldAlert className="w-3 h-3" /> Critical Trap
          </span>
        );
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-3 h-3" /> Fine-Print Warning
          </span>
        );
      case 'info':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/30">
            <Info className="w-3 h-3" /> Optimization Notice
          </span>
        );
    }
  };

  // Calculate interactive simulation
  const calcSimIpv4Cost = (simIpv4Count * 0.005 * 730);
  const calcSimNatCost = (2 * 0.045 * 730) + (simNatGb * 0.045);
  const calcSimS3Cost = ((simS3Transitions / 1000) * 0.05);
  const calcSimCwCost = (simCloudwatchGb * 0.03);
  const totalSimulatedCost = calcSimIpv4Cost + calcSimNatCost + calcSimS3Cost + calcSimCwCost;

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 p-6 lg:p-8 space-y-8">
      {/* ── Page Header ───────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                AWS Pricing Radar & Doc Fine-Print Extractor
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">
                  Continuous Doc Engine
                </span>
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Extracts hidden pricing clauses, unadvertised minimums, and documentation changes across AWS services—automatically correlated with your live resource inventory.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchRadarData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Radar
          </button>
        </div>
      </div>

      {/* ── KPI Metric Cards ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Monthly Exposure */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-rose-500/30 relative overflow-hidden group hover:border-rose-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-rose-400 font-medium">
            <span>Live Account Doc Exposure</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-rose-400 tracking-tight">
              ${summary?.totalMonthlyExposureUsd?.toFixed(2) || '260.05'}
            </span>
            <span className="text-xs text-rose-400/80 font-medium">/ month</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Unbudgeted spend from missed doc fine-print
          </div>
        </div>

        {/* Total Exposed Resources */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Impacted Resources</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              {summary?.totalExposedResources || 35}
            </span>
            <span className="text-xs text-slate-400 font-medium">resources</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Across EC2, VPC, S3, RDS & CloudWatch
          </div>
        </div>

        {/* Critical Traps Identified */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-amber-500/30 hover:border-amber-500/50 transition-all">
          <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
            <span>Doc Traps Discovered</span>
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-amber-400 tracking-tight">
              {(summary?.criticalTrapCount || 2) + (summary?.warningTrapCount || 2)}
            </span>
            <span className="text-xs text-amber-400/80 font-medium">traps active</span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center gap-2">
            <span className="text-rose-400 font-medium">{summary?.criticalTrapCount || 2} Critical</span>
            <span>•</span>
            <span className="text-amber-400 font-medium">{summary?.warningTrapCount || 2} Warning</span>
          </div>
        </div>

        {/* Monitored AWS Services */}
        <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800/80 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Doc Services Indexed</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl lg:text-3xl font-bold text-emerald-400 tracking-tight">
              {summary?.servicesAnalyzedCount || 5}+
            </span>
            <span className="text-xs text-emerald-400/80 font-medium">services</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {summary?.recentUpdates?.length || 4} policy & price updates tracked
          </div>
        </div>
      </div>

      {/* ── Live URL Extractor Input Box ─────────────────────────────────────── */}
      <div className="p-5 rounded-xl bg-[#0d1527] border border-blue-500/30 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">Extract From Any AWS Pricing Doc</div>
            <div className="text-xs text-slate-400">
              Paste an AWS service doc URL (e.g., <code className="text-blue-300">aws.amazon.com/bedrock/pricing</code>) or service key to ingest and audit fine-print.
            </div>
          </div>
        </div>
        <form onSubmit={handleExtractServiceDoc} className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            value={extractUrlInput}
            onChange={(e) => setExtractUrlInput(e.target.value)}
            placeholder="e.g. bedrock, dynamodb, or https://aws.amazon.com/..."
            className="w-full md:w-80 px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={isExtracting || !extractUrlInput.trim()}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold transition shrink-0"
          >
            {isExtracting ? 'Extracting...' : 'Extract & Parse'}
          </button>
        </form>
      </div>

      {extractMessage && (
        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs flex items-center justify-between">
          <span>{extractMessage}</span>
          <button onClick={() => setExtractMessage(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* ── Navigation Tabs ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          <button
            onClick={() => setActiveTab('exposures')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-t-lg transition border-b-2 ${
              activeTab === 'exposures'
                ? 'border-amber-500 text-amber-400 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            Live Account Exposures ({summary?.liveExposures?.length || 5})
          </button>

          <button
            onClick={() => setActiveTab('catalog')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-t-lg transition border-b-2 ${
              activeTab === 'catalog'
                ? 'border-blue-500 text-blue-400 bg-blue-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            Doc Fine-Print Knowledge Catalog ({summary?.profiles?.length || 5})
          </button>

          <button
            onClick={() => setActiveTab('updates')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-t-lg transition border-b-2 ${
              activeTab === 'updates'
                ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            Recent AWS Doc & Pricing Changes ({summary?.recentUpdates?.length || 4})
          </button>

          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-t-lg transition border-b-2 ${
              activeTab === 'simulator'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calculator className="w-4 h-4" />
            Doc Pricing Impact Simulator
          </button>
        </div>

        {/* Filter controls */}
        {activeTab !== 'simulator' && (
          <div className="flex items-center gap-3 pb-2 sm:pb-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search doc clauses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 w-44 sm:w-56"
              />
            </div>
            <select
              value={selectedServiceFilter}
              onChange={(e) => setSelectedServiceFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="all">All AWS Services</option>
              <option value="ec2">Amazon EC2</option>
              <option value="vpc">Amazon VPC</option>
              <option value="s3">Amazon S3</option>
              <option value="rds">Amazon RDS</option>
              <option value="cloudwatch">Amazon CloudWatch</option>
            </select>
          </div>
        )}
      </div>

      {/* ── TAB 1: Live Account Exposures ─────────────────────────────────────── */}
      {activeTab === 'exposures' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing <strong className="text-slate-200">{filteredExposures.length}</strong> active exposures in your connected account
            </span>
            <span className="text-amber-400">
              Correlated directly from live AWS SDK & Cost Explorer snapshots
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {filteredExposures.map((exposure) => (
              <div
                key={exposure.trapId}
                className="p-6 rounded-xl bg-[#0c1220] border border-slate-800 hover:border-slate-700 transition space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div className="flex items-center gap-3">
                    {getSeverityBadge(exposure.severity)}
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                      {exposure.serviceName}
                    </span>
                    <h3 className="text-base font-bold text-white">{exposure.title}</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs text-slate-400 font-medium">Estimated Monthly Exposure</div>
                      <div className="text-lg font-bold text-rose-400">
                        ${exposure.estimatedMonthlyCostUsd.toFixed(2)}/mo
                      </div>
                    </div>
                    {exposure.remediationRoute && (
                      <Link
                        href={exposure.remediationRoute}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold transition"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        {exposure.remediationActionLabel || 'Remediate in FinPilot'}
                      </Link>
                    )}
                  </div>
                </div>

                {/* Doc Quote Callout */}
                <div className="p-3.5 rounded-lg bg-amber-500/5 border border-amber-500/20 text-xs text-amber-300/90 italic flex items-start gap-2.5">
                  <BookOpen className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <div className="space-y-1">
                    <div>{exposure.docQuote}</div>
                    <a
                      href={exposure.officialDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-amber-400 hover:underline not-italic font-semibold pt-1"
                    >
                      Official AWS Documentation <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* Affected Resources & Recommendation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                  <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-2">
                    <div className="text-slate-400 font-semibold flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-400" />
                      Affected Resources ({exposure.affectedCount})
                    </div>
                    <ul className="space-y-1.5 text-slate-300">
                      {exposure.affectedResourceSummaries.map((resSummary, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                          <span>{resSummary}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 space-y-2">
                    <div className="text-slate-400 font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Recommended Mitigation
                    </div>
                    <p className="text-slate-300 leading-relaxed">{exposure.recommendation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 2: Doc Fine-Print Knowledge Catalog ─────────────────────────── */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          <div className="text-xs text-slate-400">
            Indexed AWS service documentation profiles with underlying pricing dimensions, base formulas, and documented gotchas.
          </div>

          <div className="grid grid-cols-1 gap-6">
            {filteredProfiles.map((profile) => (
              <div
                key={profile.serviceKey}
                className="p-6 rounded-xl bg-[#0c1220] border border-slate-800 hover:border-slate-700 transition space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-bold text-white">{profile.serviceName}</h3>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 uppercase font-mono">
                        {profile.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 max-w-3xl">
                      {profile.overviewSummary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={profile.pricingDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 border border-slate-700 transition"
                    >
                      Pricing Page <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={profile.officialDocUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 border border-slate-700 transition"
                    >
                      User Guide <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* Base Dimensions Table */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-blue-400" /> Core Pricing Dimensions
                  </h4>
                  <div className="overflow-x-auto rounded-lg border border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/80 text-slate-400">
                        <tr>
                          <th className="p-3 font-medium">Dimension Name</th>
                          <th className="p-3 font-medium">Cadence</th>
                          <th className="p-3 font-medium">Rate (USD)</th>
                          <th className="p-3 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 bg-slate-900/30">
                        {profile.baseDimensions.map((dim, i) => (
                          <tr key={i} className="hover:bg-slate-800/40 transition">
                            <td className="p-3 font-semibold text-slate-200">{dim.name}</td>
                            <td className="p-3 text-slate-400 font-mono">{dim.billingCadence}</td>
                            <td className="p-3 font-mono font-bold text-amber-400">
                              ${dim.rateUsd} / {dim.unit}
                            </td>
                            <td className="p-3 text-slate-300">{dim.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Documented Gotchas for this service */}
                {profile.docTraps.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      Documented Blind Spots & Fine-Print Gotchas
                    </h4>
                    <div className="space-y-3">
                      {profile.docTraps.map((trap) => (
                        <div
                          key={trap.id}
                          className="p-4 rounded-lg bg-slate-900/50 border border-slate-800/80 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-200 text-sm">{trap.title}</span>
                            {getSeverityBadge(trap.severity)}
                          </div>
                          <div className="text-slate-300 leading-relaxed">{trap.summary}</div>
                          <div className="p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300/90 italic">
                            {trap.docQuote}
                          </div>
                          <div className="text-slate-400 pt-1">
                            <strong className="text-slate-300">Why engineers miss this:</strong> {trap.blindSpot}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 3: Recent AWS Doc & Pricing Changes ──────────────────────────── */}
      {activeTab === 'updates' && (
        <div className="space-y-4">
          <div className="text-xs text-slate-400">
            Timeline of recent pricing and documentation changes released by AWS, tracked to protect against sudden billing spikes.
          </div>

          <div className="relative border-l border-slate-800 ml-4 space-y-8 py-2">
            {(summary?.recentUpdates || []).map((update) => (
              <div key={update.id} className="relative pl-6">
                <div
                  className={`absolute -left-2.5 top-1 w-5 h-5 rounded-full border-2 bg-slate-900 flex items-center justify-center ${
                    update.isPriceIncrease
                      ? 'border-rose-500 text-rose-400'
                      : 'border-emerald-500 text-emerald-400'
                  }`}
                >
                  <div
                    className={`w-2 h-2 rounded-full ${
                      update.isPriceIncrease ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}
                  />
                </div>

                <div className="p-5 rounded-xl bg-[#0c1220] border border-slate-800 hover:border-slate-700 transition space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                        {update.date}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                        {update.serviceName}
                      </span>
                      <h3 className="text-sm font-bold text-white">{update.title}</h3>
                    </div>

                    <a
                      href={update.officialAnnouncementUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-400 hover:underline shrink-0"
                    >
                      Official Announcement <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{update.summary}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                    <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                      <span className="text-slate-400 font-semibold block mb-1">Previous Doc Terms:</span>
                      <span className="text-slate-300">{update.beforeTerms}</span>
                    </div>

                    <div
                      className={`p-3 rounded-lg border ${
                        update.isPriceIncrease
                          ? 'bg-rose-500/5 border-rose-500/30'
                          : 'bg-emerald-500/5 border-emerald-500/30'
                      }`}
                    >
                      <span
                        className={`font-semibold block mb-1 ${
                          update.isPriceIncrease ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        Updated Doc Terms ({update.isPriceIncrease ? 'Cost Increase' : 'New Discount / Waiver'}):
                      </span>
                      <span className="text-slate-200">{update.afterTerms}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
                    <span>Impacted Resource Types:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {update.impactedResourceTypes.map((type, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 4: Doc Pricing Impact Simulator ─────────────────────────────── */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-6 rounded-xl bg-[#0c1220] border border-slate-800 space-y-6">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-400" />
                Doc Pricing Clause Calculator
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Simulate how specific AWS documentation fine-print rules calculate out against your actual infrastructure volume.
              </p>
            </div>

            <div className="space-y-5">
              {/* Slider 1: Public IPv4 */}
              <div className="space-y-2 p-4 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    Public IPv4 Addresses ($0.005/hr surcharge)
                  </span>
                  <span className="font-mono text-amber-400 font-bold">{simIpv4Count} public IPs</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="150"
                  value={simIpv4Count}
                  onChange={(e) => setSimIpv4Count(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Calculated monthly impact:</span>
                  <span className="font-mono font-bold text-rose-400">${calcSimIpv4Cost.toFixed(2)}/mo</span>
                </div>
              </div>

              {/* Slider 2: NAT Gateway Data Processing */}
              <div className="space-y-2 p-4 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    NAT Gateway Internal Traffic ($0.045/GB + $0.045/hr uptime)
                  </span>
                  <span className="font-mono text-amber-400 font-bold">{simNatGb.toLocaleString()} GB/month</span>
                </div>
                <input
                  type="range"
                  min="100"
                  max="10000"
                  step="100"
                  value={simNatGb}
                  onChange={(e) => setSimNatGb(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Calculated monthly impact (2 NAT GWs):</span>
                  <span className="font-mono font-bold text-rose-400">${calcSimNatCost.toFixed(2)}/mo</span>
                </div>
              </div>

              {/* Slider 3: S3 Lifecycle Transitions */}
              <div className="space-y-2 p-4 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    S3 Lifecycle Transition PUT Requests ($0.05 per 1,000 objects)
                  </span>
                  <span className="font-mono text-amber-400 font-bold">{(simS3Transitions / 1000000).toFixed(1)}M objects</span>
                </div>
                <input
                  type="range"
                  min="100000"
                  max="20000000"
                  step="500000"
                  value={simS3Transitions}
                  onChange={(e) => setSimS3Transitions(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>One-time lifecycle transition request fee:</span>
                  <span className="font-mono font-bold text-rose-400">${calcSimS3Cost.toFixed(2)}</span>
                </div>
              </div>

              {/* Slider 4: CloudWatch Log Retention */}
              <div className="space-y-2 p-4 rounded-lg bg-slate-900/60 border border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    CloudWatch "Never Expire" Stored Logs ($0.03/GB-month)
                  </span>
                  <span className="font-mono text-amber-400 font-bold">{simCloudwatchGb.toLocaleString()} GB stored</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="5000"
                  step="50"
                  value={simCloudwatchGb}
                  onChange={(e) => setSimCloudwatchGb(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Compounding monthly storage fee:</span>
                  <span className="font-mono font-bold text-rose-400">${calcSimCwCost.toFixed(2)}/mo</span>
                </div>
              </div>
            </div>
          </div>

          {/* Simulation Result Summary */}
          <div className="p-6 rounded-xl bg-[#0c1220] border border-amber-500/30 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider">
                Simulated Cost Trap Invoice
              </h3>
              <p className="text-xs text-slate-400">
                Total monthly cloud spend incurred solely from unoptimized doc clauses and default settings.
              </p>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center">
                <div className="text-xs text-slate-400 font-medium">Total Unbudgeted Monthly Spend</div>
                <div className="text-3xl font-extrabold text-white mt-1">
                  ${totalSimulatedCost.toFixed(2)}
                </div>
                <div className="text-xs text-emerald-400 font-semibold mt-1">
                  Recoverable via FinPilot 1-Click Fixes
                </div>
              </div>

              <div className="space-y-2 text-xs border-t border-slate-800 pt-4">
                <div className="flex justify-between text-slate-400">
                  <span>Public IPv4 Surcharge:</span>
                  <span className="text-white font-mono">${calcSimIpv4Cost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>NAT GW Data Processing:</span>
                  <span className="text-white font-mono">${calcSimNatCost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>S3 Lifecycle Transition:</span>
                  <span className="text-white font-mono">${calcSimS3Cost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>CloudWatch "Never Expire":</span>
                  <span className="text-white font-mono">${calcSimCwCost.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <Link
              href="/autopilot"
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <Zap className="w-4 h-4" />
              Open 1-Click Autopilot Remediator
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
