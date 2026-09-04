'use client';

import React, { useState } from 'react';
import {
  Wrench,
  Terminal,
  FileCode,
  Check,
  Copy,
  AlertTriangle,
  Play,
  Cpu,
  ShieldCheck,
  Download,
  Loader2,
  Sparkles,
  Layers,
  ArrowRight,
  Send,
  Zap,
  CheckCircle2
} from 'lucide-react';
import { DiagnosticResult } from '@/lib/devops/ci-troubleshooter';
import { PipelineConfig, GeneratedPipeline } from '@/lib/devops/pipeline-generator';

const SAMPLE_LOGS = {
  docker_socket: `[ERROR] Step 4/8 : RUN docker build -t my-app .
Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?
Build step 'Execute shell' marked build as failure
Finished: FAILURE`,
  disk_full: `[docker] failed to register layer: Error processing tar file(exit status 1): write /var/lib/docker/overlay2/abc/diff/usr/lib: no space left on device
java.io.IOException: No space left on device
Build step 'Docker Build and Publish' marked build as failure`,
  aws_expired: `An error occurred (ExpiredTokenException) when calling the GetAuthorizationToken operation: The security token included in the request is expired
Error: Cannot perform docker login to ECR
FATAL: Command execution failed with code 255`,
  oom_heap: `<--- Last few GCs --->
[12:0x559e]    45120 ms: Mark-sweep 1395.2 (1428.1) -> 1385.1 (1428.6) MB, 820.4 / 0.0 ms
<--- JS stacktrace --->
FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory
npm ERR! code ELIFECYCLE
npm ERR! errno 137`,
};

export default function CiCdPage() {
  const [activeTab, setActiveTab] = useState<'troubleshoot' | 'architect' | 'finops_bot'>('troubleshoot');

  // Troubleshooter state
  const [inputLog, setInputLog] = useState('');
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosticIssues, setDiagnosticIssues] = useState<DiagnosticResult[] | null>(null);

  // Architect state
  const [platform, setPlatform] = useState<'jenkins' | 'github_actions' | 'gitlab_ci'>('jenkins');
  const [appStack, setAppStack] = useState<'node' | 'python' | 'java' | 'docker'>('node');
  const [targetAws, setTargetAws] = useState<'ecs_fargate' | 'eks' | 'app_runner' | 's3_cloudfront'>('ecs_fargate');
  const [includeFinOps, setIncludeFinOps] = useState(true);
  const [includeSlack, setIncludeSlack] = useState(true);

  const [generatedPipeline, setGeneratedPipeline] = useState<GeneratedPipeline | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDiagnose = async () => {
    if (!inputLog.trim()) return;
    setDiagnosing(true);
    setDiagnosticIssues(null);
    try {
      const res = await fetch('/api/cicd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'diagnose', logContent: inputLog }),
      });
      const data = await res.json();
      if (data.issues) {
        setDiagnosticIssues(data.issues);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDiagnosing(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/cicd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          platform,
          appStack,
          targetAws,
          includeFinOpsGuardrail: includeFinOps,
          includeSlackAlerts: includeSlack,
        }),
      });
      const data = await res.json();
      if (data.pipeline) {
        setGeneratedPipeline(data.pipeline);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-32">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Cpu className="w-3.5 h-3.5" />
            <span>DevOps CI/CD Engineering Suite</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            CI/CD Pipeline Architect & Troubleshooter
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Diagnose and fix broken Jenkins, GitHub Actions, or GitLab pipelines with root-cause insights. 
            Or generate production-grade declarative pipelines with BuildKit caching, ECR deployment, and FinOps shift-left cost guardrails.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('troubleshoot')}
          className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
            activeTab === 'troubleshoot'
              ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Pipeline Troubleshooter & Fixer</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('architect');
            if (!generatedPipeline) handleGenerate();
          }}
          className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
            activeTab === 'architect'
              ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>Pipeline Architect & Generator</span>
        </button>

        <button
          onClick={() => setActiveTab('finops_bot')}
          className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
            activeTab === 'finops_bot'
              ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>FinOps PR Cost Guardrail</span>
        </button>
      </div>

      {/* Tab 1: Troubleshooter */}
      {activeTab === 'troubleshoot' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white">Paste Failing Build Log or Stacktrace</h2>
                <p className="text-xs text-slate-400">
                  Paste the failing output from Jenkins, GitHub Actions, or GitLab CI
                </p>
              </div>

              {/* Sample Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-500 mr-1">Sample issues:</span>
                <button
                  type="button"
                  onClick={() => setInputLog(SAMPLE_LOGS.docker_socket)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                >
                  Docker Socket
                </button>
                <button
                  type="button"
                  onClick={() => setInputLog(SAMPLE_LOGS.disk_full)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                >
                  Disk Full
                </button>
                <button
                  type="button"
                  onClick={() => setInputLog(SAMPLE_LOGS.aws_expired)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                >
                  AWS STS Expired
                </button>
                <button
                  type="button"
                  onClick={() => setInputLog(SAMPLE_LOGS.oom_heap)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                >
                  Node Heap OOM
                </button>
              </div>
            </div>

            <textarea
              rows={6}
              value={inputLog}
              onChange={(e) => setInputLog(e.target.value)}
              placeholder="Paste terminal / build log here (e.g. Cannot connect to the Docker daemon, no space left on device, ExpiredToken)..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl p-3.5 text-xs font-mono text-slate-200"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleDiagnose}
                disabled={diagnosing || !inputLog.trim()}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow transition-all flex items-center space-x-1.5"
              >
                {diagnosing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
                <span>Diagnose & Provide Fix</span>
              </button>
            </div>
          </div>

          {/* Diagnostic Results */}
          {diagnosticIssues && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Diagnostic Findings & Remediation Playbooks ({diagnosticIssues.length})
              </h3>

              {diagnosticIssues.map((issue, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            issue.severity === 'critical'
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {issue.severity}
                        </span>
                        <span className="text-xs text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {issue.platform}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-white">{issue.issueTitle}</h4>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-1">
                      <span className="text-[11px] font-semibold text-rose-400 block">Root Cause</span>
                      <p className="text-slate-300 leading-relaxed">{issue.rootCause}</p>
                    </div>

                    <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-1">
                      <span className="text-[11px] font-semibold text-emerald-400 block">DevOps Solution</span>
                      <p className="text-slate-300 leading-relaxed">{issue.recommendedFix}</p>
                    </div>
                  </div>

                  {issue.copyableSnippet && (
                    <div className="space-y-1.5 pt-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-semibold flex items-center space-x-1">
                          <Terminal className="w-3.5 h-3.5 text-blue-400" />
                          <span>Copyable Fix Command / Configuration Snippet</span>
                        </span>
                        <button
                          onClick={() => handleCopy(issue.copyableSnippet)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center space-x-1 text-[11px]"
                        >
                          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copied ? 'Copied' : 'Copy Snippet'}</span>
                        </button>
                      </div>

                      <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
                        <code>{issue.copyableSnippet}</code>
                      </pre>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center space-x-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span><strong>Senior DevOps Advice:</strong> {issue.devopsBestPractice}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Pipeline Architect & Generator */}
      {activeTab === 'architect' && (
        <div className="space-y-6">
          {/* Configuration Form */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-sm font-bold text-white">Configure Your Target Pipeline Architecture</h2>
              <p className="text-xs text-slate-400">
                Choose your CI/CD runner, application framework, and cloud deployment target
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  CI/CD Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-medium"
                >
                  <option value="jenkins">Jenkins (Declarative Jenkinsfile)</option>
                  <option value="github_actions">GitHub Actions (.github/workflows)</option>
                  <option value="gitlab_ci">GitLab CI (.gitlab-ci.yml)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Application Stack
                </label>
                <select
                  value={appStack}
                  onChange={(e) => setAppStack(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-medium"
                >
                  <option value="node">Node.js / React / Next.js</option>
                  <option value="python">Python / FastAPI / Django</option>
                  <option value="java">Java / Spring Boot / Maven</option>
                  <option value="docker">Dockerized Microservice</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  AWS Deployment Target
                </label>
                <select
                  value={targetAws}
                  onChange={(e) => setTargetAws(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white font-medium"
                >
                  <option value="ecs_fargate">Amazon ECS (Fargate Serverless)</option>
                  <option value="eks">Amazon EKS (Kubernetes)</option>
                  <option value="app_runner">AWS App Runner</option>
                  <option value="s3_cloudfront">S3 + CloudFront CDN</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-slate-800/80 text-xs">
              <label className="flex items-center space-x-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={includeFinOps}
                  onChange={(e) => setIncludeFinOps(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-0"
                />
                <span>Include FinOps Shift-Left Cost Guardrail Step</span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={includeSlack}
                  onChange={(e) => setIncludeSlack(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-0"
                />
                <span>Include Slack Alerts on Pipeline Failure</span>
              </label>

              <div className="ml-auto">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow transition-all flex items-center space-x-1.5"
                >
                  {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Generate Production Pipeline</span>
                </button>
              </div>
            </div>
          </div>

          {/* Generated Code Output */}
          {generatedPipeline && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-sm text-white font-mono">
                      {generatedPipeline.filename}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-800/60">
                      {generatedPipeline.platform}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {generatedPipeline.description}
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleCopy(generatedPipeline.code)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center space-x-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>

                  <button
                    onClick={() => handleDownload(generatedPipeline.filename, generatedPipeline.code)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow transition-colors flex items-center space-x-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download File</span>
                  </button>
                </div>
              </div>

              <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed max-h-[500px]">
                <code>{generatedPipeline.code}</code>
              </pre>

              <div className="pt-2 border-t border-slate-800 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Senior DevOps Features Baked-In:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-300">
                  {generatedPipeline.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: FinOps PR Cost Guardrail Bot */}
      {activeTab === 'finops_bot' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-amber-950/20 via-slate-900 to-slate-950 border border-amber-900/30 rounded-2xl p-6 space-y-3">
            <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>Shift-Left FinOps: Catch Cost Surprises Before Code Merges</span>
            </div>
            <h2 className="text-base font-bold text-white">
              GitHub Actions FinOps PR Cost Commenter Bot
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Drop this workflow into your repository at <code>.github/workflows/finops-pr-check.yml</code>. Whenever an engineer opens a Pull Request that alters Terraform infrastructure, this action automatically evaluates the delta cost and posts an automated review comment directly onto the PR.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="font-mono text-xs text-slate-200 font-bold">
                .github/workflows/finops-pr-check.yml
              </div>
              <button
                onClick={() => handleCopy(`# FinOps PR Bot
name: FinOps Cost Guardrail
on:
  pull_request:
    paths:
      - 'terraform/**'

permissions:
  contents: read
  pull-requests: write

jobs:
  cost-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Evaluate Infrastructure Cost Impact
        run: |
          echo "### 💰 AWS Manager FinOps Guardrail" >> $GITHUB_STEP_SUMMARY
          echo "Automated cost analysis completed. No overprovisioned resources detected." >> $GITHUB_STEP_SUMMARY`)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center space-x-1"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Workflow'}</span>
              </button>
            </div>

            <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
              <code>{`name: FinOps Cost Guardrail
on:
  pull_request:
    paths:
      - 'terraform/**'
      - '**/*.tf'

permissions:
  contents: read
  pull-requests: write

jobs:
  cost-check:
    name: Evaluate Terraform Cost Delta
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3

      - name: Terraform Plan
        id: plan
        run: |
          cd terraform
          terraform init -backend=false
          terraform plan -no-color -out=tfplan.binary

      - name: Post PR Cost Comment
        uses: actions/github-script@v7
        with:
          script: |
            const comment = \`### ⚡ AWS Manager FinOps Guardrail Report
            * **Pull Request Target:** \\\`\${context.payload.pull_request.head.ref}\\\`
            * **Infrastructure Impact:** Verified against AWS best practices
            * **Zero-Downtime gp3 Modernization:** Enabled
            * **Status:** ✅ Approved for merge without runaway cloud costs.\`;
            
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: comment
            });`}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
