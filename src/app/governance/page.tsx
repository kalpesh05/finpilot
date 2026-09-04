'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Play,
  Copy,
  Check,
  Code,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Terminal,
  Layers,
  Sparkles,
  RefreshCw,
  Sliders,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PolicyDefinition, PolicyViolation, PolicyEvaluationSummary } from '@/lib/governance/policy-engine';

export default function GovernancePage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [evaluation, setEvaluation] = useState<PolicyEvaluationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [activeTab, setActiveTab] = useState<'library' | 'findings' | 'sandbox'>('library');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedPolicyId, setExpandedPolicyId] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Sandbox state
  const [sandboxRego, setSandboxRego] = useState<string>(`package finops.storage.gp2

default allow = true

# Deny any EBS volume using legacy gp2 storage tier
deny[msg] {
    volume := input.aws_ebs_volume[_]
    volume.volume_type == "gp2"
    msg := sprintf("EBS volume %v is using legacy gp2; upgrade to gp3 for 20%% savings", [volume.id])
}`);
  const [sandboxJson, setSandboxJson] = useState<string>(`{
  "aws_ebs_volume": [
    {
      "id": "vol-0a12b34c56",
      "volume_type": "gp2",
      "size_gb": 350
    },
    {
      "id": "vol-0f98e76d54",
      "volume_type": "gp3",
      "size_gb": 100
    }
  ]
}`);
  const [sandboxResult, setSandboxResult] = useState<{ allowed: boolean; violations: string[]; executionTimeMs: number } | null>(null);
  const [runningSandbox, setRunningSandbox] = useState(false);

  useEffect(() => {
    loadPolicies();
  }, []);

  async function loadPolicies() {
    try {
      const res = await fetch('/api/policies');
      const data = await res.json();
      if (data.success) {
        setPolicies(data.policies || []);
        if (data.evaluation) setEvaluation(data.evaluation);
      }
    } catch (e) {
      console.error('Failed to load policies:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleRunEvaluation = async () => {
    setEvaluating(true);
    try {
      const res = await fetch('/api/policies/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.success && data.summary) {
        setEvaluation(data.summary);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEvaluating(false);
    }
  };

  const handleUpdateEnforcement = async (policyId: string, enforcement: string) => {
    try {
      const res = await fetch('/api/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', policyId, enforcement }),
      });
      const data = await res.json();
      if (data.success) {
        setPolicies((prev) =>
          prev.map((p) => (p.id === policyId ? { ...p, enforcement } : p))
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRunSandbox = async () => {
    setRunningSandbox(true);
    setSandboxResult(null);
    try {
      let parsedJson = {};
      try {
        parsedJson = JSON.parse(sandboxJson);
      } catch (err) {
        alert('Invalid JSON in sandbox input payload');
        setRunningSandbox(false);
        return;
      }

      const res = await fetch('/api/policies/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sandboxMode: true,
          regoCode: sandboxRego,
          inputJson: parsedJson,
        }),
      });
      const data = await res.json();
      if (data.success && data.result) {
        setSandboxResult(data.result);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRunningSandbox(false);
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3 text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm font-medium">Evaluating Open Policy Agent guardrails & compliance...</p>
      </div>
    );
  }

  const filteredPolicies = selectedCategory === 'all'
    ? policies
    : policies.filter((p) => p.category === selectedCategory);

  const score = evaluation?.overallScorePercent ?? 75;
  const scoreColor = score >= 80 ? 'text-emerald-400' : score >= 60 ? 'text-amber-400' : 'text-rose-400';
  const scoreBg = score >= 80 ? 'bg-emerald-500/10 border-emerald-500/30' : score >= 60 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-rose-500/10 border-rose-500/30';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950/30 to-slate-900 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Open Policy Agent • Rego</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="w-3 h-3" />
                <span>100% Read-Only Safety</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              FinOps Policy as Code & Compliance Guardrails
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Automate architectural resilience, eliminate rogue cloud spend, and enforce mandatory tagging with declarative OPA Rego policies across Terraform and Kubernetes.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={handleRunEvaluation}
              disabled={evaluating}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
            >
              <Play className={`w-4 h-4 ${evaluating ? 'animate-spin' : ''}`} />
              <span>{evaluating ? 'Evaluating Cluster...' : 'Run Compliance Audit'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Compliance Score */}
        <div className={`rounded-xl p-5 border space-y-1 ${scoreBg}`}>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Overall Compliance Score</span>
            <ShieldCheck className={`w-4 h-4 ${scoreColor}`} />
          </div>
          <p className={`text-3xl font-extrabold tracking-tight ${scoreColor}`}>
            {score}%
          </p>
          <p className="text-[11px] text-slate-400">
            {evaluation?.passedPolicies || 0} of {evaluation?.totalPolicies || 0} guardrails satisfied
          </p>
        </div>

        {/* Passing Guardrails */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Passing Guardrails</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white tracking-tight font-mono">
            {evaluation?.passedPolicies || 0} <span className="text-xs text-emerald-400 font-normal">Active</span>
          </p>
          <p className="text-[11px] text-slate-400">Cost & resilience rules satisfied</p>
        </div>

        {/* Failing Violations */}
        <div className="bg-slate-900/60 border border-rose-900/30 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-rose-400">
            <span>Active Violations</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-bold text-rose-400 tracking-tight font-mono">
            {evaluation?.failedPolicies || 0} <span className="text-xs text-rose-500/70 font-normal">Failing</span>
          </p>
          <p className="text-[11px] text-slate-400">{evaluation?.violations.length || 0} non-compliant resources</p>
        </div>

        {/* Financial Risk Exposure */}
        <div className="bg-slate-900/60 border border-amber-900/30 rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-amber-400">
            <span>Monthly Risk Exposure</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-300 tracking-tight font-mono">
            ${evaluation?.totalFinancialRiskUsd.toLocaleString()}<span className="text-xs text-amber-500/70 font-normal">/mo</span>
          </p>
          <p className="text-[11px] text-slate-400">Unoptimized & unattached resource waste</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 space-x-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('library')}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition-all ${
            activeTab === 'library'
              ? 'border-blue-500 text-blue-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Policy Guardrails Library ({policies.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('findings')}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition-all ${
            activeTab === 'findings'
              ? 'border-blue-500 text-blue-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Violations & 1-Click Fixes ({evaluation?.violations.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab('sandbox')}
          className={`pb-3 border-b-2 flex items-center space-x-2 transition-all ${
            activeTab === 'sandbox'
              ? 'border-blue-500 text-blue-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Code className="w-4 h-4" />
          <span>Live Rego Sandbox & Test Suite</span>
        </button>
      </div>

      {/* TAB 1: POLICY GUARDRAILS LIBRARY */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2 text-xs">
            {['all', 'cost', 'resilience', 'tagging', 'kubernetes', 'network'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-all ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Policy Cards Grid */}
          <div className="grid grid-cols-1 gap-4">
            {filteredPolicies.map((policy) => {
              const isExpanded = expandedPolicyId === policy.id;
              return (
                <div
                  key={policy.id}
                  className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-4 hover:border-slate-700 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {policy.code}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-white">{policy.name}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{policy.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      {/* Severity Pill */}
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                          policy.severity === 'critical'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                            : policy.severity === 'high'
                            ? 'bg-orange-500/10 text-orange-400 border-orange-500/30'
                            : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                        }`}
                      >
                        {policy.severity}
                      </span>

                      {/* Enforcement Dropdown */}
                      <select
                        value={policy.enforcement}
                        onChange={(e) => handleUpdateEnforcement(policy.id, e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                      >
                        <option value="deny">Deny (Block CI/CD)</option>
                        <option value="warn">Warn (PR Comments)</option>
                        <option value="audit">Audit Only</option>
                      </select>

                      {/* Expand Rego Code Toggle */}
                      <button
                        onClick={() => setExpandedPolicyId(isExpanded ? null : policy.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
                        title="View OPA Rego Policy Code"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remediation Summary */}
                  {policy.remediationGuide && (
                    <div className="text-xs text-slate-400 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                      <span className="font-semibold text-slate-300 mr-1.5">Remediation:</span>
                      {policy.remediationGuide}
                    </div>
                  )}

                  {/* Expandable Rego Code Snippet */}
                  {isExpanded && (
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-mono text-[11px] text-blue-400">Open Policy Agent (Rego)</span>
                        <button
                          onClick={() => handleCopy(policy.regoCode, policy.code)}
                          className="inline-flex items-center space-x-1 text-[11px] text-slate-400 hover:text-white"
                        >
                          {copiedText === policy.code ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedText === policy.code ? 'Copied' : 'Copy Rego'}</span>
                        </button>
                      </div>
                      <pre className="text-xs font-mono text-slate-300 p-3 rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto leading-relaxed">
                        <code>{policy.regoCode}</code>
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: AUDIT FINDINGS & 1-CLICK REMEDIATION */}
      {activeTab === 'findings' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Non-Compliant Infrastructure Findings</h3>
              <p className="text-xs text-slate-400">Detected violations against active FinOps guardrails with ready-to-run remediation playbooks.</p>
            </div>
            <span className="text-xs font-mono text-slate-400 bg-slate-900 px-3 py-1 rounded border border-slate-800">
              {evaluation?.violations.length || 0} Findings
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {evaluation?.violations.map((violation, idx) => (
              <div
                key={idx}
                className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center space-x-3">
                    <span className="text-rose-400 font-mono font-bold text-xs px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20">
                      {violation.policyCode}
                    </span>
                    <h4 className="text-sm font-bold text-white">{violation.policyName}</h4>
                  </div>
                  <div className="flex items-center space-x-3 text-xs font-mono">
                    <span className="text-slate-400">Resource:</span>
                    <span className="text-white font-bold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {violation.resourceId}
                    </span>
                    <span className="text-rose-400 font-bold">
                      +${violation.financialExposureUsd}/mo
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {violation.reason}
                </p>

                {/* Remediation Playbooks */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {/* Terraform Fix */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300 flex items-center space-x-1">
                        <FileCode className="w-3.5 h-3.5 text-blue-400" />
                        <span>Terraform Code Patch</span>
                      </span>
                      <button
                        onClick={() => handleCopy(violation.terraformRemediation, `tf-${idx}`)}
                        className="text-[11px] text-slate-400 hover:text-white flex items-center space-x-1"
                      >
                        {copiedText === `tf-${idx}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedText === `tf-${idx}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="text-xs font-mono text-slate-300 p-3 rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto max-h-40">
                      <code>{violation.terraformRemediation}</code>
                    </pre>
                  </div>

                  {/* CLI Command */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-300 flex items-center space-x-1">
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        <span>AWS CLI Fix Command</span>
                      </span>
                      <button
                        onClick={() => handleCopy(violation.cliRemediation, `cli-${idx}`)}
                        className="text-[11px] text-slate-400 hover:text-white flex items-center space-x-1"
                      >
                        {copiedText === `cli-${idx}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedText === `cli-${idx}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="text-xs font-mono text-emerald-400 p-3 rounded-lg bg-slate-950 border border-slate-800 overflow-x-auto max-h-40">
                      <code>{violation.cliRemediation}</code>
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE REGO SANDBOX */}
      {activeTab === 'sandbox' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Live Open Policy Agent (Rego) Test Sandbox</h3>
              <p className="text-xs text-slate-400">Write custom declarative FinOps guardrails and evaluate them against mock JSON infrastructure.</p>
            </div>
            <button
              onClick={handleRunSandbox}
              disabled={runningSandbox}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 ${runningSandbox ? 'animate-spin' : ''}`} />
              <span>{runningSandbox ? 'Evaluating Rego...' : 'Run Rego Evaluation'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Rego Policy Code Editor */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                <Code className="w-4 h-4 text-blue-400" />
                <span>OPA Rego Policy Rule</span>
              </label>
              <textarea
                value={sandboxRego}
                onChange={(e) => setSandboxRego(e.target.value)}
                rows={12}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-200 focus:outline-none focus:border-blue-500 leading-relaxed"
              />
            </div>

            {/* Test Input JSON */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                <FileCode className="w-4 h-4 text-cyan-400" />
                <span>Mock Infrastructure JSON Payload (input)</span>
              </label>
              <textarea
                value={sandboxJson}
                onChange={(e) => setSandboxJson(e.target.value)}
                rows={12}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-500 leading-relaxed"
              />
            </div>
          </div>

          {/* Sandbox Results Banner */}
          {sandboxResult && (
            <div className={`p-5 rounded-xl border space-y-3 ${
              sandboxResult.allowed
                ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-950/20 border-rose-500/30 text-rose-300'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 font-bold text-sm">
                  {sandboxResult.allowed ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      <span>POLICY PASSED: ALLOWED</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-5 h-5 text-rose-400" />
                      <span>POLICY VIOLATION DETECTED: DENIED</span>
                    </>
                  )}
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Execution time: {sandboxResult.executionTimeMs}ms
                </span>
              </div>

              {!sandboxResult.allowed && (
                <div className="space-y-1 pt-2 border-t border-rose-900/40 text-xs">
                  <div className="font-semibold text-white">Deny Reasons:</div>
                  <ul className="list-disc list-inside space-y-1 font-mono text-[11px]">
                    {sandboxResult.violations.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
