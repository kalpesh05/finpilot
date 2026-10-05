'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  Copy,
  Check,
  FileCode,
  Terminal,
  ShieldCheck,
  Sparkles,
  Server,
  Clock,
  Layers,
  Globe,
  Settings2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Info,
  CheckCircle2,
} from 'lucide-react';
import {
  TerraformBlueprintPackage,
  TerraformGeneratedFile,
  BlueprintParams,
} from '@/lib/iac/terraform-exporter';

const TEMPLATE_ICONS: Record<string, any> = {
  'greenfield-saas': Server,
  'eventbridge-rds-scheduler': Clock,
  'zombie-asset-guardrails': Globe,
  'iam-least-privilege': ShieldCheck,
  's3-storage-lifecycle': Layers,
};

export default function TerraformBlueprintExporter() {
  const [blueprints, setBlueprints] = useState<TerraformBlueprintPackage[]>([]);
  const [selectedId, setSelectedId] = useState<string>('greenfield-saas');
  const [activeFileIndex, setActiveFileIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [copiedFile, setCopiedFile] = useState<boolean>(false);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);

  // Customizable parameters
  const [projectName, setProjectName] = useState<string>('finpilot-app');
  const [environment, setEnvironment] = useState<string>('production');
  const [awsRegion, setAwsRegion] = useState<string>('ap-southeast-1');
  const [awsAccountId, setAwsAccountId] = useState<string>('683398733618');
  const [dbClusterIdentifier, setDbClusterIdentifier] = useState<string>('stage9stackby-provisioned-cluster');
  const [targetTier, setTargetTier] = useState<'AUDIT_ONLY' | 'SAFE_QUICK_WINS'>('AUDIT_ONLY');

  useEffect(() => {
    loadBlueprints();
  }, [projectName, environment, awsRegion, awsAccountId, dbClusterIdentifier, targetTier]);

  const loadBlueprints = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/iac/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blueprintId: selectedId,
          params: {
            projectName,
            environment,
            awsRegion,
            awsAccountId,
            dbClusterIdentifier,
            targetTier,
          },
        }),
      });
      const data = await res.json();
      if (data.success && data.blueprint) {
        // Also fetch all blueprints for list selection if not loaded
        if (blueprints.length === 0) {
          const allRes = await fetch('/api/iac/export');
          const allData = await allRes.json();
          if (allData.success && allData.blueprints) {
            setBlueprints(allData.blueprints);
          }
        }
        // Update selected blueprint in state
        setBlueprints((prev) => {
          if (prev.length === 0) return [data.blueprint];
          return prev.map((b) => (b.id === data.blueprint.id ? data.blueprint : b));
        });
      }
    } catch (err) {
      console.error('Failed to load blueprints:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedBlueprint = blueprints.find((b) => b.id === selectedId) || blueprints[0];
  const activeFile: TerraformGeneratedFile | undefined = selectedBlueprint?.files[activeFileIndex];

  const handleCopyCurrentFile = () => {
    if (!activeFile) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2500);
  };

  const handleDownloadCurrentFile = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyAllFiles = () => {
    if (!selectedBlueprint) return;
    const fullBundle = selectedBlueprint.files
      .map((f) => `### --- FILE: ${f.filename} ---\n\n${f.content}`)
      .join('\n\n\n');
    navigator.clipboard.writeText(fullBundle);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Explanation */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-900/30 via-slate-900/60 to-purple-900/30 border border-blue-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              Interactive 1-Click Terraform & IAM Exporter
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Live Parameterized
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Generate modular, ready-to-commit Terraform modules and least-privilege IAM policies pre-filled with your AWS credentials.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyAllFiles}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
          >
            {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
            {copiedAll ? 'Copied Full Project!' : 'Copy All Files'}
          </button>
          <button
            onClick={handleDownloadCurrentFile}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Download {activeFile?.filename || '.tf'}
          </button>
        </div>
      </div>

      {/* Main Grid: Blueprint Selection + Customization Sidebar | Multi-File Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Blueprint Selector & Parameters (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Select Blueprint</span>
              <span className="text-[10px] text-blue-400 font-mono">5 Catalog Stacks</span>
            </h3>

            <div className="space-y-2">
              {blueprints.map((bp) => {
                const IconComponent = TEMPLATE_ICONS[bp.id] || FileCode;
                const isSelected = bp.id === selectedId;
                return (
                  <button
                    key={bp.id}
                    onClick={() => {
                      setSelectedId(bp.id);
                      setActiveFileIndex(0);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'bg-blue-600/15 border-blue-500/40 text-white shadow-sm'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-300 hover:bg-slate-800/40 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg mt-0.5 ${
                        isSelected
                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : 'bg-slate-900 text-slate-400'
                      }`}
                    >
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold truncate">{bp.title}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono ml-2">
                          {bp.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {bp.summary}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Parameters Customizer Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5 text-blue-400" />
                Live Configuration Overrides
              </h4>
              <button
                onClick={loadBlueprints}
                disabled={loading}
                className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
                title="Refresh generated code"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Target AWS Region</label>
                <select
                  value={awsRegion}
                  onChange={(e) => setAwsRegion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500 text-xs font-mono"
                >
                  <option value="ap-southeast-1">ap-southeast-1 (Singapore)</option>
                  <option value="us-east-1">us-east-1 (N. Virginia)</option>
                  <option value="us-west-2">us-west-2 (Oregon)</option>
                  <option value="eu-west-1">eu-west-1 (Ireland)</option>
                  <option value="ap-south-1">ap-south-1 (Mumbai)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Target Environment</label>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500 text-xs"
                >
                  <option value="production">Production</option>
                  <option value="staging">Staging</option>
                  <option value="development">Development</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Project Name Identifier</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500 text-xs font-mono"
                  placeholder="e.g. finpilot-app"
                />
              </div>

              {selectedId === 'eventbridge-rds-scheduler' && (
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Target Aurora / RDS DB Identifier</label>
                  <input
                    type="text"
                    value={dbClusterIdentifier}
                    onChange={(e) => setDbClusterIdentifier(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500 text-xs font-mono"
                    placeholder="e.g. stage9stackby-provisioned-cluster"
                  />
                </div>
              )}

              {selectedId === 'iam-least-privilege' && (
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Permission Tier</label>
                  <select
                    value={targetTier}
                    onChange={(e) => setTargetTier(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-blue-500 text-xs"
                  >
                    <option value="AUDIT_ONLY">Tier 1: Read-Only Audit (Zero Execution Risk)</option>
                    <option value="SAFE_QUICK_WINS">Tier 2: Guarded Quick-Wins (gp2 ➔ gp3, S3 MPU)</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Multi-File Code Viewer & Metadata (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {selectedBlueprint && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
              {/* Header with Title and Estimated Spend */}
              <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    {selectedBlueprint.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{selectedBlueprint.summary}</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Estimated Run-Rate</span>
                  <span className="text-xs font-bold text-emerald-400">{selectedBlueprint.estimatedMonthlySpend}</span>
                </div>
              </div>

              {/* File Tabs Header */}
              <div className="flex items-center justify-between bg-slate-950 px-3 py-2 border-b border-slate-800/80 overflow-x-auto">
                <div className="flex items-center space-x-1">
                  {selectedBlueprint.files.map((file, idx) => {
                    const isTabActive = idx === activeFileIndex;
                    return (
                      <button
                        key={file.filename}
                        onClick={() => setActiveFileIndex(idx)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                          isTabActive
                            ? 'bg-slate-800 text-cyan-300 font-semibold border border-slate-700 shadow-sm'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                        }`}
                      >
                        <FileCode className="w-3.5 h-3.5 text-slate-500" />
                        <span>{file.filename}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={handleCopyCurrentFile}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-800 transition-all"
                    title="Copy code"
                  >
                    {copiedFile ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    <span>{copiedFile ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={handleDownloadCurrentFile}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-800 transition-all"
                    title="Download file"
                  >
                    <Download className="w-3 h-3 text-blue-400" />
                    <span>Download</span>
                  </button>
                </div>
              </div>

              {/* Code Display Area */}
              <div className="relative bg-slate-950 p-4 font-mono text-xs overflow-x-auto max-h-[520px]">
                <pre className="text-slate-200 leading-relaxed whitespace-pre font-mono">
                  {activeFile?.content}
                </pre>
              </div>

              {/* Footer DevOps Insights */}
              <div className="p-4 bg-slate-900/90 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-amber-400" />
                    Execution Manual:
                  </span>
                  <code className="text-[11px] font-mono bg-slate-950 px-2 py-0.5 rounded text-amber-300 border border-slate-800">
                    {selectedBlueprint.quickStartCommand}
                  </code>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-slate-400">
                  {selectedBlueprint.devopsNotes.map((note, i) => (
                    <div key={i} className="flex items-start gap-1.5 bg-slate-950/40 p-2 rounded-lg border border-slate-800/60">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
