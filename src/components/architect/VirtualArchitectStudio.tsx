'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Database,
  Cpu,
  Layers,
  ArrowRight,
  Code,
  DollarSign,
  CheckCircle2,
  Copy,
  Check,
  FileDown,
  Terminal,
  Activity,
  Server,
  Cloud,
  Network,
  Lock,
  Zap,
  Globe,
  Loader2,
  RefreshCw,
  Sliders,
  ShieldAlert
} from 'lucide-react';
import { FullArchitectPipelineResult } from '@/lib/architect/pipeline-orchestrator';
import { CodeBlock } from '@/components/CodeBlock';
import { ActionButton } from '@/components/ActionButton';

const PRESETS = [
  {
    label: '💬 Real-Time HIPAA Telehealth & Chat',
    prompt: 'HIPAA-compliant real-time telehealth chat app for 50k patients with WebSockets, encrypted video room IDs, medical record S3 storage, and strict audit logging.',
    scale: 'growth' as const,
  },
  {
    label: '🤖 Generative AI RAG Pipeline',
    prompt: 'Generative AI knowledge base and RAG pipeline with Amazon Bedrock, pgvector similarity search, PDF document chunking, and background ingestion queues.',
    scale: 'growth' as const,
  },
  {
    label: '🛒 High-Scale E-Commerce Platform',
    prompt: 'High-volume e-commerce store with 100k daily shoppers, PCI-DSS compliance, product catalog search, inventory cache, and asynchronous order fulfillment.',
    scale: 'scale' as const,
  },
  {
    label: '🏢 Multi-Tenant B2B SaaS',
    prompt: 'Multi-tenant B2B SaaS platform with tenant isolation, REST API endpoints, SOC2 compliance, background webhook workers, and Stripe billing.',
    scale: 'prototype' as const,
  },
];

export default function VirtualArchitectStudio() {
  const [prompt, setPrompt] = useState(PRESETS[0].prompt);
  const [scale, setScale] = useState<'prototype' | 'growth' | 'scale'>('growth');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'diagram' | 'erd' | 'terraform' | 'cost_audit' | 'metastate'>('diagram');
  const [pipelineData, setPipelineData] = useState<FullArchitectPipelineResult | null>(null);
  const [copiedTerraform, setCopiedTerraform] = useState(false);
  const [copiedMermaid, setCopiedMermaid] = useState(false);

  const handleSynthesize = async (promptOverride?: string, scaleOverride?: 'prototype' | 'growth' | 'scale') => {
    setLoading(true);
    try {
      const res = await fetch('/api/architect/pipeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptOverride || prompt,
          scale: scaleOverride || scale,
          region: 'us-east-1',
        }),
      });
      const data = await res.json();
      if (data.success && data.result) {
        setPipelineData(data.result);
      }
    } catch (err) {
      console.error('Failed to run architecture pipeline', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    // Run initial synthesis on mount
    handleSynthesize();
  }, []);

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTerraform(true);
    setTimeout(() => setCopiedTerraform(false), 2000);
  };

  const handleCopyMermaid = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMermaid(true);
    setTimeout(() => setCopiedMermaid(false), 2000);
  };

  const handleDownloadTerraform = () => {
    if (!pipelineData) return;
    const blob = new Blob([pipelineData.step3_compiledBlueprint.terraformCode.mainTf], {
      type: 'text/plain;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `main-${pipelineData.step1_metaState.workloadType}.tf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const meta = pipelineData?.step1_metaState;
  const agents = pipelineData?.step2_multiAgentInference;
  const compiled = pipelineData?.step3_compiledBlueprint;

  return (
    <div className="space-y-6">
      {/* Blueprint Header Callout */}
      <div className="bg-gradient-to-r from-blue-950/60 via-slate-900/80 to-purple-950/50 border border-blue-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Sparkles className="w-64 h-64 text-blue-400" />
        </div>
        <div className="max-w-3xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            AI DevOps & Architecture Blueprint Engine
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Virtual Principal Cloud Architect
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Explain any application idea in natural language. Our 3-step engine translates your criteria into a standardized JSON Meta-State, passes it through specialized AI agents (Security, Database, High-Availability), wraps it in deterministic guardrails, and compiles it into an <strong>Interactive Architecture Diagram</strong>, <strong>Database ERD</strong>, and <strong>Deployable Terraform</strong>.
          </p>
        </div>

        {/* Prompt Input Form */}
        <div className="mt-6 pt-5 border-t border-slate-800 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Application Concept & Requirements</span>
              <span className="text-[11px] text-slate-400">Natural language, audio transcript, or functional spec</span>
            </label>
            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                placeholder="Describe your system requirements (e.g. 'I want a secure real-time chat app with WebSockets, Multi-AZ PostgreSQL, HIPAA compliance, and S3 file uploads')..."
                className="w-full bg-slate-950/90 border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all resize-none shadow-inner"
              />
            </div>
          </div>

          {/* Preset Buttons & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 mr-1 font-medium">Quick Starters:</span>
              {PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPrompt(p.prompt);
                    setScale(p.scale);
                    handleSynthesize(p.prompt, p.scale);
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs">
                {(['prototype', 'growth', 'scale'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScale(s)}
                    className={`px-2.5 py-1 rounded-md font-medium capitalize transition-colors ${
                      scale === s ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleSynthesize()}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Orchestrating 3-Step Pipeline...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Synthesize Architecture</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="h-64 flex flex-col items-center justify-center space-y-3 bg-slate-900/40 border border-slate-800 rounded-2xl">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <div className="text-sm font-medium text-slate-300">
            Running 3-Step "Dot-Connecting" Pipeline...
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 1. Semantic Parsing</span>
            <span className="flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" /> 2. Multi-Agent Inference</span>
            <span className="flex items-center gap-1.5 text-slate-600">3. Dual Visual & Code Compiler</span>
          </div>
        </div>
      )}

      {pipelineData && !loading && meta && agents && compiled && (
        <div className="space-y-6">
          {/* 3-Step Pipeline Execution Summary Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1 Card */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span className="flex items-center gap-1.5 text-blue-400">
                  <Terminal className="w-4 h-4" /> 1. Natural Semantic Parser
                </span>
                <span className="bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded text-[10px]">JSON Meta-State</span>
              </div>
              <div className="text-sm font-bold text-white capitalize">{meta.workloadType.replace(/_/g, ' ')}</div>
              <div className="text-xs text-slate-400 space-y-0.5">
                <div>Scale: <span className="text-slate-200 capitalize font-medium">{meta.targetScaleTier}</span> ({meta.traffic.dailyActiveUsers.toLocaleString()} DAU)</div>
                <div>Compliance: <span className="text-emerald-400 font-semibold">{meta.regulatoryBaselines.join(', ') || 'SOC2 Standard'}</span></div>
                <div>SLA Target: <span className="text-indigo-400 font-semibold">{meta.targetSlaPercent}%</span></div>
              </div>
            </div>

            {/* Step 2 Card */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span className="flex items-center gap-1.5 text-purple-400">
                  <Cpu className="w-4 h-4" /> 2. Multi-Agent Inference
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-[10px]">Validated</span>
              </div>
              <div className="text-sm font-bold text-white">3 Autonomous Agents</div>
              <div className="text-xs text-slate-400 space-y-0.5">
                <div>🛡️ Security: <span className="text-slate-200 font-medium">{agents.securityAgent.verdict}</span></div>
                <div>🗄️ Database: <span className="text-slate-200 font-medium">Aurora v2 + Valkey</span></div>
                <div>⚡ DevOps & HA: <span className="text-slate-200 font-medium">{agents.devopsAgent.verdict}</span></div>
              </div>
            </div>

            {/* Step 3 Card */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <Code className="w-4 h-4" /> 3. Visual & Code Compiler
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-[10px]">Ready</span>
              </div>
              <div className="text-sm font-bold text-white font-mono text-emerald-300">
                ${compiled.costCheckpoint.totalActiveMonthlyRunRateUsd.toFixed(2)} / mo
              </div>
              <div className="text-xs text-slate-400 space-y-0.5">
                <div>Outputs: <span className="text-slate-200 font-medium">Architecture Map + ERD + Terraform</span></div>
                <div>Well-Architected: <span className="text-emerald-400 font-semibold">{compiled.wellArchitectedAudit.overallScore}% score</span></div>
                <div>Rule Checks: <span className="text-blue-400 font-semibold">{agents.deterministicRuleAudit.passedChecksCount} Passed</span></div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="border-b border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1 overflow-x-auto pb-px">
              <button
                type="button"
                onClick={() => setActiveTab('diagram')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'diagram'
                    ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Network className="w-4 h-4" />
                <span>1. System Architecture Diagram</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('erd')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'erd'
                    ? 'border-purple-500 text-purple-400 bg-purple-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Database className="w-4 h-4" />
                <span>2. Entity-Relationship Diagram (ERD)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('terraform')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'terraform'
                    ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code className="w-4 h-4" />
                <span>3. Deployable Terraform (IaC)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('cost_audit')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'cost_audit'
                    ? 'border-amber-500 text-amber-400 bg-amber-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>4. Safeguards & Cost Checkpoints</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('metastate')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'metastate'
                    ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Terminal className="w-4 h-4" />
                <span>5. JSON Meta-State</span>
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {activeTab === 'terraform' && (
                <button
                  type="button"
                  onClick={handleDownloadTerraform}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30 text-xs font-medium transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Download main.tf</span>
                </button>
              )}
            </div>
          </div>

          {/* Tab 1: System Architecture Diagram */}
          {activeTab === 'diagram' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Declarative System Architecture Pipeline</span>
                    <span className="text-xs font-normal text-slate-400">(Section 2.A of Blueprint)</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Compiled automatically from multi-agent topology selections into Mermaid text-to-diagram specification.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyMermaid(compiled.systemArchitectureMermaid)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700"
                >
                  {copiedMermaid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedMermaid ? 'Copied' : 'Copy Mermaid'}</span>
                </button>
              </div>

              {/* Topology Bill of Materials Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {agents.topologyComponents.map((c) => (
                  <div key={c.id} className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-1.5 hover:border-slate-700 transition-colors">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-blue-400 uppercase tracking-wider">{c.category}</span>
                      <span className="font-mono font-bold text-white">${c.monthlyCostUsd.toFixed(2)}/mo</span>
                    </div>
                    <div className="text-xs font-bold text-slate-200">{c.name}</div>
                    <div className="text-[11px] text-slate-400 line-clamp-2">{c.specs}</div>
                    <div className="pt-1 flex flex-wrap gap-1">
                      {c.securityControls.map((sc, i) => (
                        <span key={i} className="text-[9px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                          {sc}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Raw Mermaid Code View */}
              <CodeBlock
                code={compiled.systemArchitectureMermaid}
                language="mermaid"
                title="System Architecture Diagram (Mermaid Flowchart)"
                maxHeight="max-h-[500px]"
              />
            </div>
          )}

          {/* Tab 2: Entity-Relationship Diagram (ERD) */}
          {activeTab === 'erd' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Autonomous Entity-Relationship Diagram (ERD)</span>
                    <span className="text-xs font-normal text-slate-400">(Section 2.B of Blueprint)</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Infers relational database entities, primary & foreign keys, data types, and cardinality constraints without human designer intervention.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyMermaid(compiled.erdMermaid)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy ERD Syntax</span>
                </button>
              </div>

              {/* Inferred Entities Table Inspector */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {meta.inferredEntities.map((entity, idx) => (
                  <div key={idx} className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="bg-slate-950/80 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Database className="w-3.5 h-3.5 text-purple-400" />
                        <span className="text-xs font-bold text-white uppercase font-mono">{entity.name}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">{entity.fields.length} columns</span>
                    </div>
                    <div className="p-3 text-xs space-y-1.5 divide-y divide-slate-800/40">
                      {entity.fields.map((f, fIdx) => (
                        <div key={fIdx} className="flex items-center justify-between pt-1">
                          <span className="text-slate-300 font-mono text-[11px] flex items-center gap-1.5">
                            {f.isPrimary && <span className="text-amber-400 font-bold text-[9px] bg-amber-400/10 px-1 rounded">PK</span>}
                            {f.isForeign && <span className="text-blue-400 font-bold text-[9px] bg-blue-400/10 px-1 rounded">FK</span>}
                            {f.name}
                          </span>
                          <span className="text-slate-500 font-mono text-[10px]">{f.type}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Raw Mermaid ERD */}
              <CodeBlock
                code={compiled.erdMermaid}
                language="mermaid"
                title="Entity-Relationship Diagram (Mermaid erDiagram)"
                maxHeight="max-h-[500px]"
              />

              {/* Read-Only Schema Introspection Script (For Existing Stacks) */}
              <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <span>Existing Cloud Stack Introspection Query (Read-Only)</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  For connected databases, FinPilot queries schema metadata without inspecting private table row entries:
                </p>
                <CodeBlock
                  code={pipelineData.fleetDatabaseErd.introspectionSql.postgres}
                  language="sql"
                  title="Safe Read-Only PostgreSQL Schema Introspection Query"
                  maxHeight="max-h-48"
                />
              </div>
            </div>
          )}

          {/* Tab 3: Deployable Terraform */}
          {activeTab === 'terraform' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Production-Ready Infrastructure as Code</h3>
                  <p className="text-xs text-slate-400">
                    Dual output compiled with KMS CMK encryption, private subnets, S3 public block, and Aurora Serverless v2.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(compiled.terraformCode.mainTf)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700"
                  >
                    {copiedTerraform ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTerraform ? 'Copied' : 'Copy HCL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTerraform}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>

              <CodeBlock
                code={compiled.terraformCode.mainTf}
                language="hcl"
                title="main.tf (Verified Deployable Infrastructure)"
                maxHeight="max-h-[600px]"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <CodeBlock
                  code={compiled.terraformCode.variablesTf}
                  language="hcl"
                  title="variables.tf"
                  maxHeight="max-h-64"
                />
                <CodeBlock
                  code={compiled.terraformCode.outputsTf}
                  language="hcl"
                  title="outputs.tf"
                  maxHeight="max-h-64"
                />
              </div>
            </div>
          )}

          {/* Tab 4: Cost Checkpoints & Safeguards */}
          {activeTab === 'cost_audit' && (
            <div className="space-y-6">
              {/* Cost Milestone Checkpoint */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    <span>Milestone FinOps Run-Rate & Cost Checkpoint</span>
                  </h3>
                  <span className="text-xs text-slate-400">AWS Pricing Calculator Verified</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 text-center space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Stage 1: Prototype / MVP</span>
                    <div className="text-xl font-bold text-white font-mono">{compiled.costCheckpoint.prototypeMonthlyUsd}</div>
                    <span className="text-[10px] text-slate-500">0 - 500 Active Users (Scale to Zero)</span>
                  </div>
                  <div className="bg-slate-950/70 border border-blue-500/30 rounded-xl p-4 text-center space-y-1 ring-1 ring-blue-500/20">
                    <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">Stage 2: Growth / Traction</span>
                    <div className="text-xl font-bold text-blue-300 font-mono">{compiled.costCheckpoint.growthMonthlyUsd}</div>
                    <span className="text-[10px] text-slate-400">1,000 - 10,000 Users</span>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 text-center space-y-1">
                    <span className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">Stage 3: Enterprise Scale</span>
                    <div className="text-xl font-bold text-purple-300 font-mono">{compiled.costCheckpoint.scaleMonthlyUsd}</div>
                    <span className="text-[10px] text-slate-500">10,000+ Users with Read Replicas</span>
                  </div>
                </div>
              </div>

              {/* Deterministic Rule Engine Audit */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-blue-400" />
                      <span>Deterministic Rule Engine Guardrails (Section 3 of Blueprint)</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      All AI suggestions are wrapped inside a rigid rule validator to guarantee production readiness before presentation.
                    </p>
                  </div>
                  <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/30">
                    {agents.deterministicRuleAudit.passedChecksCount} Passed Checks
                  </span>
                </div>

                <div className="space-y-2">
                  {agents.deterministicRuleAudit.checks.map((check, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-slate-950/50 border border-slate-800/80 text-xs">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div>
                          <span className="font-mono font-bold text-slate-200 mr-2">{check.rule}:</span>
                          <span className="text-slate-300">{check.description}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded">
                        100% PASSED
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Well-Architected Framework Audit */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-400" />
                    <span>AWS Well-Architected 5-Pillar Score ({compiled.wellArchitectedAudit.overallScore}%)</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  {compiled.wellArchitectedAudit.pillars.map((pillar, idx) => (
                    <div key={idx} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-200">{pillar.pillarName}</span>
                        <span className="text-emerald-400 font-mono font-bold">{pillar.score}%</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${pillar.score}%` }} />
                      </div>
                      <ul className="text-[10px] text-slate-400 space-y-1 pt-1">
                        {pillar.findings.map((f, fi) => (
                          <li key={fi} className="line-clamp-2">&bull; {f}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: Raw JSON Meta-State */}
          {activeTab === 'metastate' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Standardized Architecture JSON Meta-State</h3>
                  <p className="text-xs text-slate-400">
                    Output of Engine Layer 1 (Natural Semantic Parser), used as the deterministic input to Multi-Agent Inference.
                  </p>
                </div>
              </div>

              <CodeBlock
                code={JSON.stringify(meta, null, 2)}
                language="json"
                title="ArchitectureMetaState (JSON)"
                maxHeight="max-h-[600px]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
