'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import {
  FileCode,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Layers,
  Copy,
  Check,
  Play,
  RotateCw,
  Terminal,
  Sparkles,
  GitPullRequest,
  Search,
  ArrowRight,
  Database,
  ExternalLink,
  ShieldCheck,
  Eye,
  Sliders,
  AlertOctagon,
  Radar,
  Download,
} from 'lucide-react';
import TerraformBlueprintExporter from '@/components/iac/TerraformBlueprintExporter';

export default function IacGuardPage() {
  const [activeTab, setActiveTab] = useState<'scanner' | 'drift' | 'history' | 'exporter'>('scanner');
  const [samples, setSamples] = useState<any[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<string>('sample-microservices');
  const [planInput, setPlanInput] = useState<string>('');
  const [projectName, setProjectName] = useState<string>('Storefront Microservices PR #142');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [copiedPrComment, setCopiedPrComment] = useState<boolean>(false);
  const [copiedImportId, setCopiedImportId] = useState<string | null>(null);

  // Drift State
  const [driftAudit, setDriftAudit] = useState<any>(null);
  const [isLoadingDrift, setIsLoadingDrift] = useState<boolean>(false);
  const [activeHclPreview, setActiveHclPreview] = useState<string | null>(null);

  // History State
  const [scanHistory, setScanHistory] = useState<any[]>([]);

  // Load samples on mount
  useEffect(() => {
    fetch('/api/iac/samples')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.samples.length > 0) {
          setSamples(data.samples);
          setPlanInput(data.samples[0].rawContent);
          // Run initial auto-scan
          runScan(data.samples[0].rawContent, 'Storefront Microservices PR #142');
        }
      })
      .catch((err) => console.error(err));

    loadDrift();
    loadHistory();
  }, []);

  const loadDrift = async () => {
    setIsLoadingDrift(true);
    try {
      const res = await fetch('/api/iac/drift');
      const data = await res.json();
      if (data.success) {
        setDriftAudit(data.audit);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingDrift(false);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/iac/scan');
      const data = await res.json();
      if (data.success) {
        setScanHistory(data.scans);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectSample = (sample: any) => {
    setSelectedSampleId(sample.id);
    setPlanInput(sample.rawContent);
    setProjectName(sample.name);
    runScan(sample.rawContent, sample.name);
  };

  const runScan = async (content?: string, name?: string) => {
    setIsScanning(true);
    try {
      const res = await fetch('/api/iac/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planInput: content || planInput,
          projectName: name || projectName,
          gitBranch: 'feature/iac-optimization',
          author: 'devops-lead',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setScanResult(data.analysis);
        loadHistory();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsScanning(false);
    }
  };

  const handleCopyPrComment = () => {
    if (!scanResult?.markdownPrComment) return;
    navigator.clipboard.writeText(scanResult.markdownPrComment);
    setCopiedPrComment(true);
    setTimeout(() => setCopiedPrComment(false), 2500);
  };

  const handleCopyImport = (cmd: string, id: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedImportId(id);
    setTimeout(() => setCopiedImportId(null), 2500);
  };

  const handleResolveDrift = async (incidentId: string) => {
    try {
      await fetch('/api/iac/drift', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_status', incidentId, status: 'resolved' }),
      });
      loadDrift();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar connectionStatus="active" isDemoMode={false} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
                <FileCode className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                  IaC Cost Guard & Drift Radar
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                    Shift-Left FinOps
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  Analyze Terraform plans before deployment, prevent unbudgeted cloud sprawl, and detect unmanaged shadow infrastructure.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Tab Switcher */}
          <div className="flex items-center space-x-1 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('scanner')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'scanner'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <GitPullRequest className="w-3.5 h-3.5" />
              <span>Pre-Deploy Scanner</span>
            </button>
            <button
              onClick={() => setActiveTab('drift')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'drift'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Radar className="w-3.5 h-3.5" />
              <span>Cloud Drift Radar</span>
              {driftAudit?.totalDriftCount > 0 && (
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-bold px-1.5 py-0.2 rounded-full border border-amber-500/30">
                  {driftAudit.totalDriftCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'history'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Scan History</span>
            </button>
            <button
              onClick={() => setActiveTab('exporter')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'exporter'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Download className="w-3.5 h-3.5 text-cyan-300" />
              <span>1-Click Blueprint Exporter</span>
            </button>
          </div>
        </div>

        {/* TAB 1: SCANNER */}
        {activeTab === 'scanner' && (
          <div className="space-y-6">
            {/* Sample Selector Bar */}
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Test With Realistic Sample Scenarios:
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {samples.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleSelectSample(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      selectedSampleId === s.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                        : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {s.name.split(' (')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Split Editor and Results Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Code / Plan Input (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Terminal className="w-4 h-4 text-blue-400" />
                      <span className="text-xs font-semibold text-white uppercase tracking-wider">
                        IaC Plan Payload
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">Terraform JSON / YAML</span>
                  </div>

                  <div className="mb-3">
                    <label className="text-[11px] text-slate-400 block mb-1">PR / Project Name</label>
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div className="flex-1 min-h-[300px] relative">
                    <textarea
                      value={planInput}
                      onChange={(e) => setPlanInput(e.target.value)}
                      placeholder="Paste your terraform show -json tfplan.json output or CloudFormation YAML here..."
                      className="w-full h-full min-h-[320px] bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500 resize-y"
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">Zero cloud API calls. Computed locally.</span>
                    <button
                      onClick={() => runScan()}
                      disabled={isScanning || !planInput.trim()}
                      className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/20 disabled:opacity-50"
                    >
                      {isScanning ? (
                        <>
                          <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Analyzing...</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Run FinOps Scan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Scan Results & Policies (7 cols) */}
              <div className="lg:col-span-7 space-y-4">
                {scanResult ? (
                  <>
                    {/* Executive Metric Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                      <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl">
                        <span className="text-[11px] text-slate-400 font-medium">Gate Status</span>
                        <div className="mt-1 flex items-center space-x-1.5">
                          {scanResult.status === 'passed' ? (
                            <span className="inline-flex items-center space-x-1 text-emerald-400 text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>PASSED</span>
                            </span>
                          ) : scanResult.status === 'warning' ? (
                            <span className="inline-flex items-center space-x-1 text-amber-400 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>WARNING</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-rose-400 text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>BLOCKED</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl">
                        <span className="text-[11px] text-slate-400 font-medium">Monthly Delta</span>
                        <div className="mt-1 flex items-center space-x-1 font-bold text-sm">
                          {scanResult.monthlyCostDelta > 0 ? (
                            <span className="text-rose-400 flex items-center">
                              <TrendingUp className="w-3.5 h-3.5 mr-1" />
                              +${scanResult.monthlyCostDelta.toFixed(2)}/mo
                            </span>
                          ) : scanResult.monthlyCostDelta < 0 ? (
                            <span className="text-emerald-400 flex items-center">
                              <TrendingDown className="w-3.5 h-3.5 mr-1" />
                              -${Math.abs(scanResult.monthlyCostDelta).toFixed(2)}/mo
                            </span>
                          ) : (
                            <span className="text-slate-300">$0.00/mo</span>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl">
                        <span className="text-[11px] text-slate-400 font-medium">Projected Spend</span>
                        <div className="mt-1 font-bold text-sm text-white font-mono">
                          ${scanResult.projectedMonthlyCost.toFixed(2)}/mo
                        </div>
                      </div>

                      <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-xl">
                        <span className="text-[11px] text-slate-400 font-medium">Changed Resources</span>
                        <div className="mt-1 text-xs font-semibold text-slate-300 space-x-1">
                          <span className="text-emerald-400">+{scanResult.counts.created}</span>
                          <span className="text-amber-400">~{scanResult.counts.updated}</span>
                          <span className="text-rose-400">-{scanResult.counts.deleted}</span>
                        </div>
                      </div>
                    </div>

                    {/* Policy Violations Panel */}
                    {scanResult.violations && scanResult.violations.length > 0 && (
                      <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-4 space-y-3">
                        <div className="flex items-center space-x-2 text-rose-300">
                          <ShieldAlert className="w-4 h-4" />
                          <h3 className="text-xs font-bold uppercase tracking-wider">
                            FinOps & Security Policy Findings ({scanResult.violations.length})
                          </h3>
                        </div>

                        <div className="space-y-2">
                          {scanResult.violations.map((v: any, idx: number) => (
                            <div
                              key={idx}
                              className="bg-slate-900/80 border border-rose-500/20 rounded-lg p-3 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                      v.severity === 'critical'
                                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    }`}
                                  >
                                    {v.ruleId}
                                  </span>
                                  <span className="font-semibold text-white">{v.title}</span>
                                </div>
                                <span className="font-mono text-[11px] text-slate-400">{v.resourceAddress}</span>
                              </div>
                              <p className="text-slate-300 text-[11px]">{v.message}</p>
                              <p className="text-emerald-400 text-[11px] font-medium pt-1 border-t border-slate-800/80">
                                💡 <span className="font-semibold">Remediation:</span> {v.remediation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Resource Cost Breakdown Table */}
                    <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                        <span className="text-xs font-semibold text-white uppercase tracking-wider">
                          Resource Cost Impact
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {scanResult.resourceChanges.length} Resources Evaluated
                        </span>
                      </div>
                      <div className="overflow-x-auto max-h-[260px]">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-950/70 text-slate-400 uppercase text-[10px] sticky top-0">
                            <tr>
                              <th className="px-3 py-2">Action</th>
                              <th className="px-3 py-2">Resource Address</th>
                              <th className="px-3 py-2">Type</th>
                              <th className="px-3 py-2 text-right">Cost Delta</th>
                              <th className="px-3 py-2 text-right">Projected</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                            {scanResult.resourceChanges.map((r: any, i: number) => (
                              <tr key={i} className="hover:bg-slate-800/40 transition-colors">
                                <td className="px-3 py-2 font-sans">
                                  {r.action === 'create' ? (
                                    <span className="text-emerald-400 font-semibold">+ Create</span>
                                  ) : r.action === 'delete' ? (
                                    <span className="text-rose-400 font-semibold">- Delete</span>
                                  ) : (
                                    <span className="text-amber-400 font-semibold">~ Update</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-white font-medium truncate max-w-[200px]">
                                  {r.address}
                                </td>
                                <td className="px-3 py-2 text-slate-400">{r.resourceType}</td>
                                <td className="px-3 py-2 text-right">
                                  {r.monthlyCostDelta > 0 ? (
                                    <span className="text-rose-400">+${r.monthlyCostDelta.toFixed(2)}</span>
                                  ) : r.monthlyCostDelta < 0 ? (
                                    <span className="text-emerald-400">-${Math.abs(r.monthlyCostDelta).toFixed(2)}</span>
                                  ) : (
                                    <span className="text-slate-500">$0.00</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-right text-slate-200">
                                  ${r.projectedMonthlyCost.toFixed(2)}/mo
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Copy GitHub PR Comment Action */}
                    <div className="bg-gradient-to-r from-blue-950/40 via-indigo-950/40 to-slate-900 border border-blue-500/30 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
                      <div className="flex items-center space-x-3">
                        <GitPullRequest className="w-5 h-5 text-blue-400 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-white">Shift-Left GitHub Actions PR Comment</h4>
                          <p className="text-[11px] text-slate-300">
                            Paste this markdown summary directly into pull requests or GitHub Actions workflow steps.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={handleCopyPrComment}
                        className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                          copiedPrComment
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                        }`}
                      >
                        {copiedPrComment ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied to Clipboard!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy PR Comment</span>
                          </>
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
                    <FileCode className="w-10 h-10 text-slate-600" />
                    <p className="text-sm">Click &quot;Run FinOps Scan&quot; to evaluate the IaC payload.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CLOUD DRIFT RADAR */}
        {activeTab === 'drift' && (
          <div className="space-y-6">
            {/* Drift Overview Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                <span className="text-xs text-slate-400 font-medium">Unbudgeted Drift Leakage</span>
                <div className="mt-1.5 text-2xl font-bold text-rose-400 font-mono">
                  ${driftAudit?.totalMonthlyLeakageUsd?.toFixed(2) || '0.00'}/mo
                </div>
                <span className="text-[10px] text-slate-500">Created outside of Git / Terraform</span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                <span className="text-xs text-slate-400 font-medium">Unmanaged Shadow Resources</span>
                <div className="mt-1.5 text-2xl font-bold text-amber-300 font-mono">
                  {driftAudit?.unmanagedCount || 0}
                </div>
                <span className="text-[10px] text-slate-500">Direct AWS Console creations</span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                <span className="text-xs text-slate-400 font-medium">Out-of-Band Modifications</span>
                <div className="mt-1.5 text-2xl font-bold text-cyan-300 font-mono">
                  {driftAudit?.modifiedCount || 0}
                </div>
                <span className="text-[10px] text-slate-500">Manual sizing/spec discrepancies</span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                <span className="text-xs text-slate-400 font-medium">Orphan Storage Disks</span>
                <div className="mt-1.5 text-2xl font-bold text-indigo-300 font-mono">
                  {driftAudit?.orphanStorageCount || 0}
                </div>
                <span className="text-[10px] text-slate-500">Unattached EBS volumes</span>
              </div>
            </div>

            {/* Incidents Table */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Radar className="w-4 h-4 text-cyan-400" />
                    Detected Cloud Drift & Shadow Infrastructure
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live AWS resources with discrepancies between Terraform state and actual production cloud state.
                  </p>
                </div>
                <button
                  onClick={loadDrift}
                  disabled={isLoadingDrift}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isLoadingDrift ? 'animate-spin' : ''}`} />
                  <span>Refresh Drift Radar</span>
                </button>
              </div>

              <div className="divide-y divide-slate-800/80">
                {driftAudit?.incidents?.map((inc: any) => (
                  <div key={inc.id} className="p-4 hover:bg-slate-800/30 transition-colors space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            inc.severity === 'critical'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : inc.severity === 'high'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}
                        >
                          {inc.severity}
                        </span>
                        <div>
                          <span className="font-mono text-xs font-bold text-white">{inc.resourceName}</span>
                          <span className="text-[11px] text-slate-500 ml-2 font-mono">({inc.resourceId})</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 text-xs">
                        <span className="text-rose-400 font-bold font-mono">
                          +${inc.financialImpactUsd.toFixed(2)}/mo
                        </span>
                        <button
                          onClick={() => handleCopyImport(inc.terraformImportCmd, inc.id)}
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded text-[11px] font-mono transition-all ${
                            copiedImportId === inc.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {copiedImportId === inc.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>Copy Import</span>
                        </button>
                        <button
                          onClick={() => setActiveHclPreview(activeHclPreview === inc.id ? null : inc.id)}
                          className="px-2.5 py-1 rounded text-[11px] bg-cyan-600/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-600/30 font-medium"
                        >
                          {activeHclPreview === inc.id ? 'Hide HCL' : 'View HCL'}
                        </button>
                        <button
                          onClick={() => handleResolveDrift(inc.id)}
                          className="px-2.5 py-1 rounded text-[11px] bg-slate-800 hover:bg-emerald-600/20 hover:text-emerald-300 text-slate-400 border border-slate-700"
                        >
                          Resolve
                        </button>
                      </div>
                    </div>

                    {/* Discrepancy Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">Expected (IaC / Git)</span>
                        <span className="text-slate-300 text-[11px]">{inc.expectedState}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">Actual (AWS Production)</span>
                        <span className="text-amber-300 text-[11px]">{inc.actualState}</span>
                      </div>
                    </div>

                    {/* Expandable HCL Preview */}
                    {activeHclPreview === inc.id && (
                      <div className="bg-slate-950 p-3 rounded-lg border border-cyan-500/30 space-y-2">
                        <div className="flex items-center justify-between text-xs text-cyan-400 font-mono">
                          <span>Suggested Terraform HCL Configuration:</span>
                          <span className="text-[10px] text-slate-500">{inc.terraformImportCmd}</span>
                        </div>
                        <pre className="text-xs font-mono text-slate-300 overflow-x-auto p-2 bg-slate-900 rounded border border-slate-800">
                          {inc.suggestedHcl}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SCAN HISTORY */}
        {activeTab === 'history' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Evaluated Pull Requests & Plans</h3>
                <p className="text-xs text-slate-400 mt-0.5">Historical log of all shift-left FinOps gate checks.</p>
              </div>
              <span className="text-xs text-slate-400 font-mono">{scanHistory.length} Total Records</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Project / PR</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Monthly Delta</th>
                    <th className="px-4 py-3">Projected Total</th>
                    <th className="px-4 py-3">Changes</th>
                    <th className="px-4 py-3">Author</th>
                    <th className="px-4 py-3">Scanned At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                  {scanHistory.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 text-white font-medium font-sans">
                        <div>{s.projectName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{s.gitBranch || 'main'}</div>
                      </td>
                      <td className="px-4 py-3">
                        {s.status === 'passed' ? (
                          <span className="text-emerald-400 font-semibold">PASSED</span>
                        ) : s.status === 'warning' ? (
                          <span className="text-amber-400 font-semibold">WARNING</span>
                        ) : (
                          <span className="text-rose-400 font-semibold">BLOCKED</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {s.monthlyCostDelta > 0 ? (
                          <span className="text-rose-400">+${s.monthlyCostDelta.toFixed(2)}/mo</span>
                        ) : s.monthlyCostDelta < 0 ? (
                          <span className="text-emerald-400">-${Math.abs(s.monthlyCostDelta).toFixed(2)}/mo</span>
                        ) : (
                          <span className="text-slate-400">$0.00</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-200">${s.projectedMonthlyCost.toFixed(2)}/mo</td>
                      <td className="px-4 py-3 text-slate-400">
                        +{s.resourcesCreated} ~{s.resourcesUpdated} -{s.resourcesDeleted}
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-300">{s.author}</td>
                      <td className="px-4 py-3 text-slate-500 font-sans">
                        {new Date(s.createdAt).toLocaleDateString()} {new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: 1-CLICK BLUEPRINT EXPORTER */}
        {activeTab === 'exporter' && <TerraformBlueprintExporter />}
      </main>
    </div>
  );
}
