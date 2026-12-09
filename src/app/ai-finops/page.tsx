'use client';

import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Bot,
  Cpu,
  ShieldAlert,
  AlertTriangle,
  TrendingDown,
  Zap,
  RefreshCw,
  Copy,
  Check,
  Terminal,
  FileCode,
  Play,
  Gauge,
  DollarSign,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import {
  AiFinOpsRecommendation,
  AiFinOpsSummary,
  AiSpendGuardrailAlert,
  BedrockModelUsage,
  BedrockProvisionedThroughputItem,
  ManagedAiServiceUsage,
  ModelEvalComparison,
  SageMakerEndpointItem,
} from '@/lib/ai-finops/types';
import { BEDROCK_MODEL_PRICING } from '@/lib/ai-finops/pricing-catalog';

type ActiveTab = 'bedrock' | 'guardrails' | 'sagemaker' | 'evaluator';

export default function AiFinOpsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('bedrock');
  const [loading, setLoading] = useState(true);
  const [isLiveAws, setIsLiveAws] = useState(false);
  const [dailyBudgetCapUsd, setDailyBudgetCapUsd] = useState(1500);
  const [summary, setSummary] = useState<AiFinOpsSummary | null>(null);
  const [bedrockModels, setBedrockModels] = useState<BedrockModelUsage[]>([]);
  const [provisionedThroughputs, setProvisionedThroughputs] = useState<
    BedrockProvisionedThroughputItem[]
  >([]);
  const [sageMakerEndpoints, setSageMakerEndpoints] = useState<SageMakerEndpointItem[]>([]);
  const [managedAiServices, setManagedAiServices] = useState<ManagedAiServiceUsage[]>([]);
  const [recommendations, setRecommendations] = useState<AiFinOpsRecommendation[]>([]);
  const [guardrails, setGuardrails] = useState<AiSpendGuardrailAlert[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedRecId, setExpandedRecId] = useState<string | null>(null);

  // Model Evaluator State
  const [evalPrompt, setEvalPrompt] = useState(
    'Summarize this customer support ticket in 3 bullet points and classify urgency (low/medium/high).'
  );
  const [currentModelId, setCurrentModelId] = useState('anthropic.claude-3-opus-20240229-v1:0');
  const [requestsPerDay, setRequestsPerDay] = useState(25000);
  const [avgInputTokens, setAvgInputTokens] = useState(850);
  const [avgOutputTokens, setAvgOutputTokens] = useState(180);
  const [evalLoading, setEvalLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<ModelEvalComparison | null>(null);
  const [alertDispatchMsg, setAlertDispatchMsg] = useState<string | null>(null);
  const [dispatchingAlerts, setDispatchingAlerts] = useState(false);

  async function loadAiFinOps(cap = dailyBudgetCapUsd) {
    setLoading(true);
    try {
      const res = await fetch(`/api/ai-finops?dailyBudgetCapUsd=${cap}`);
      const data = await res.json();
      if (data.success) {
        setIsLiveAws(Boolean(data.isLiveAws));
        setSummary(data.summary);
        setBedrockModels(data.fleet?.bedrockModels || []);
        setProvisionedThroughputs(data.fleet?.provisionedThroughputs || []);
        setSageMakerEndpoints(data.fleet?.sageMakerEndpoints || []);
        setManagedAiServices(data.fleet?.managedAiServices || []);
        setRecommendations(data.recommendations || []);
        setGuardrails(data.guardrails || []);
        setWarnings(data.warnings || []);
      }
    } catch (err) {
      console.error('Failed to load AI FinOps telemetry:', err);
    } finally {
      setLoading(false);
    }
  }

  async function runEvaluation(runLive = false) {
    setEvalLoading(true);
    try {
      const res = await fetch('/api/ai-finops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate_models',
          prompt: evalPrompt,
          currentModelId,
          requestsPerDay,
          avgInputTokens,
          avgOutputTokens,
          runLive,
        }),
      });
      const data = await res.json();
      if (data.evaluation) {
        setEvaluation(data.evaluation);
      }
    } catch (err) {
      console.error('Failed to run model evaluation:', err);
    } finally {
      setEvalLoading(false);
    }
  }

  async function dispatchAlertsNow() {
    setDispatchingAlerts(true);
    setAlertDispatchMsg(null);
    try {
      const res = await fetch('/api/ai-finops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'dispatch_guardrail_alerts',
          dailyBudgetCapUsd,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAlertDispatchMsg(
          `Dispatched ${data.alertsTriggered} critical pre-overspend alert(s) across ${data.results?.length || 0} active channel(s).`
        );
      } else {
        setAlertDispatchMsg(data.error || 'Failed to dispatch alerts.');
      }
    } catch (err: any) {
      setAlertDispatchMsg(err?.message || 'Failed to dispatch alerts.');
    } finally {
      setDispatchingAlerts(false);
    }
  }

  useEffect(() => {
    loadAiFinOps(dailyBudgetCapUsd);
    runEvaluation(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading && !summary) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="AWS AI Monitor, Pre-Overspend Guardrails & Model Evaluator"
        description="Track Amazon Bedrock token burn, idle SageMaker GPUs, and managed AI spend in real time — and evaluate cheaper models before your bill spikes."
        badge={isLiveAws ? 'LIVE AWS TELEMETRY' : 'DEMO TELEMETRY'}
        badgeVariant={isLiveAws ? 'emerald' : 'indigo'}
      />

      {/* Live AWS Permission / Telemetry Warnings */}
      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Partial AWS Telemetry Warnings ({warnings.length})</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-amber-200/90 space-y-1">
            {warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Top KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider">
              <span>Projected Monthly AI Spend</span>
              <DollarSign className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-white">
              ${summary.projectedMonthlyAiSpendUsd.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Current burn: ${summary.totalHourlyBurnRateUsd.toFixed(2)}/hr
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
            <div className="flex items-center justify-between text-emerald-300 text-xs uppercase tracking-wider">
              <span>Actionable AI Savings</span>
              <TrendingDown className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-300">
              ${summary.potentialMonthlySavingsUsd.toLocaleString()}/mo
            </div>
            <div className="mt-1 text-xs text-emerald-400/80">
              {recommendations.length} optimization playbooks ready
            </div>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4">
            <div className="flex items-center justify-between text-rose-300 text-xs uppercase tracking-wider">
              <span>Pre-Overspend Alerts</span>
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-300">
              {summary.activeGuardrailAlertsCount}
            </div>
            <div className="mt-1 text-xs text-rose-400/80">
              {summary.runawayRiskCount} runaway model(s), {summary.idleSageMakerEndpointsCount} idle GPU(s)
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider">
              <span>24h Bedrock Token Volume</span>
              <Gauge className="w-4 h-4 text-blue-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-white">
              {(summary.totalBedrockTokens24h / 1_000_000).toFixed(1)}M
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Across {summary.bedrockModelsCount} active foundation model(s)
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'bedrock', label: 'Bedrock & Token Burn', icon: Bot },
          { id: 'guardrails', label: 'Pre-Overspend Guardrails', icon: ShieldAlert },
          { id: 'sagemaker', label: 'SageMaker GPUs & Managed AI', icon: Cpu },
          { id: 'evaluator', label: 'Model Cost-vs-Quality Evaluator', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ActiveTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: BEDROCK & TOKEN BURN */}
      {activeTab === 'bedrock' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {bedrockModels.map((m) => (
              <div
                key={m.modelId}
                className={`rounded-xl border p-5 bg-slate-900/70 ${
                  m.burnRateStatus === 'runaway'
                    ? 'border-rose-500/50'
                    : m.burnRateStatus === 'elevated'
                      ? 'border-amber-500/40'
                      : 'border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{m.modelName}</h3>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {m.provider}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          m.burnRateStatus === 'runaway'
                            ? 'bg-rose-500/20 text-rose-300'
                            : m.burnRateStatus === 'elevated'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {m.burnRateStatus.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 font-mono">{m.modelId}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-white">
                      ${m.projectedMonthlySpendUsd.toLocaleString()}/mo
                    </div>
                    <div className="text-xs text-slate-400">
                      ${m.hourlyBurnRateUsd.toFixed(2)}/hr (base ${m.baselineHourlyBurnUsd.toFixed(2)}/hr)
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800/80 text-xs">
                  <div>
                    <div className="text-slate-500">Invocations (24h)</div>
                    <div className="text-slate-200 font-semibold mt-0.5">
                      {m.invocations24h.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Input Tokens</div>
                    <div className="text-slate-200 font-semibold mt-0.5">
                      {(m.inputTokens24h / 1_000_000).toFixed(1)}M
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Output Tokens</div>
                    <div className="text-slate-200 font-semibold mt-0.5">
                      {(m.outputTokens24h / 1_000_000).toFixed(1)}M
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Avg Latency</div>
                    <div className="text-slate-200 font-semibold mt-0.5">{m.avgLatencyMs} ms</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-4 text-xs">
                  <span
                    className={`px-2 py-1 rounded border ${
                      m.guardrailAttached
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    }`}
                  >
                    {m.guardrailAttached ? 'Guardrail Attached' : 'No Guardrail'}
                  </span>
                  <span
                    className={`px-2 py-1 rounded border ${
                      m.promptCachingEnabled
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    {m.promptCachingEnabled ? 'Prompt Caching On' : 'Prompt Caching Off'}
                  </span>
                  {m.throttleCount24h > 0 && (
                    <span className="px-2 py-1 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300">
                      {m.throttleCount24h} Throttles (24h)
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {bedrockModels.length === 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
              No active AWS/Bedrock CloudWatch metrics found in this region.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRE-OVERSPEND GUARDRAILS */}
      {activeTab === 'guardrails' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Daily AI Spend Budget Cap (Pre-Overspend Countdown)
              </h3>
              <p className="text-xs text-slate-400">
                Uses 5-minute CloudWatch token velocity instead of 24h-delayed billing data to warn
                you hours before a budget breach.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-xs text-slate-400">Daily Cap ($ USD):</label>
              <input
                type="number"
                min={100}
                step={100}
                value={dailyBudgetCapUsd}
                onChange={(e) => setDailyBudgetCapUsd(Number(e.target.value) || 500)}
                className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
              />
              <button
                onClick={() => loadAiFinOps(dailyBudgetCapUsd)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
              >
                Recalculate
              </button>
              <button
                onClick={dispatchAlertsNow}
                disabled={dispatchingAlerts}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium disabled:opacity-50"
              >
                {dispatchingAlerts ? 'Sending...' : 'Notify Alert Channels'}
              </button>
            </div>
          </div>

          {alertDispatchMsg && (
            <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/30 px-4 py-2 text-xs text-indigo-200">
              {alertDispatchMsg}
            </div>
          )}

          <div className="space-y-3">
            {guardrails.map((g) => (
              <div
                key={g.id}
                className={`rounded-xl border p-4 bg-slate-900/70 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  g.status === 'breach_imminent'
                    ? 'border-rose-500/50'
                    : g.status === 'warning'
                      ? 'border-amber-500/40'
                      : 'border-slate-800'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {g.status === 'breach_imminent' ? (
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    ) : g.status === 'warning' ? (
                      <Clock className="w-4 h-4 text-amber-400" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    )}
                    <span className="font-semibold text-white">{g.resourceName}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 uppercase">
                      {g.service}
                    </span>
                    <span className="text-xs text-slate-400">{g.surgeFactor}x baseline</span>
                  </div>
                  <p className="text-xs text-slate-300">{g.recommendedAction}</p>
                </div>

                <div className="flex items-center gap-6 text-right shrink-0">
                  <div>
                    <div className="text-xs text-slate-500">Hourly Burn</div>
                    <div className="text-sm font-bold text-white">
                      ${g.currentHourlyBurnUsd.toFixed(2)}/hr
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Projected 24h</div>
                    <div className="text-sm font-bold text-white">
                      ${g.projectedDailySpendUsd.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Budget Breach ETA</div>
                    <div
                      className={`text-sm font-bold ${
                        g.hoursUntilBudgetBreach !== null && g.hoursUntilBudgetBreach <= 16
                          ? 'text-rose-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {g.hoursUntilBudgetBreach !== null
                        ? `${g.hoursUntilBudgetBreach} hrs`
                        : 'Safe'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SAGEMAKER GPUs & MANAGED AI */}
      {activeTab === 'sagemaker' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
              Amazon SageMaker Endpoints (GPU Utilization & Idle Detection)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sageMakerEndpoints.map((ep) => (
                <div
                  key={ep.endpointName}
                  className={`rounded-xl border p-4 bg-slate-900/70 ${
                    ep.invocations24h === 0 ? 'border-rose-500/50' : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-white text-sm">{ep.endpointName}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {ep.instanceCount}x {ep.instanceType} • {ep.region}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-white">
                      ${ep.monthlyCostUsd.toLocaleString()}/mo
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800 text-xs">
                    <div>
                      <div className="text-slate-500">Calls (24h)</div>
                      <div className="text-slate-200 font-semibold">
                        {ep.invocations24h.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">GPU Util</div>
                      <div className="text-slate-200 font-semibold">{ep.gpuUtilizationPct}%</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Idle (24h)</div>
                      <div
                        className={`font-semibold ${
                          ep.idleHours24h >= 20 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {ep.idleHours24h}h
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {provisionedThroughputs.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                Bedrock Provisioned Throughput Commitments
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {provisionedThroughputs.map((pt) => (
                  <div
                    key={pt.provisionedModelName}
                    className="rounded-xl border border-amber-500/40 bg-slate-900/70 p-4 flex items-center justify-between"
                  >
                    <div>
                      <h4 className="font-semibold text-white text-sm">{pt.provisionedModelName}</h4>
                      <p className="text-xs text-slate-400">
                        {pt.modelUnits} Model Units • {pt.commitmentDuration} • {pt.utilizationPct}% utilized
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold text-white">
                        ${pt.monthlyCostUsd.toLocaleString()}/mo
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {managedAiServices.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                Managed AWS AI Services (Textract, Rekognition, Comprehend, etc.)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {managedAiServices.map((svc) => (
                  <div
                    key={svc.serviceKey}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white text-sm">{svc.serviceName}</span>
                      <span className="text-sm font-bold text-white">
                        ${svc.monthlySpendUsd.toLocaleString()}/mo
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{svc.usageSummary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MODEL COST-VS-QUALITY EVALUATOR */}
      {activeTab === 'evaluator' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-white">
                Bedrock Model Cost-vs-Quality Evaluator
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Benchmark your workload volume and sample prompt across Bedrock models to see exact
                monthly savings before switching in production.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Current Production Model</label>
                <select
                  value={currentModelId}
                  onChange={(e) => setCurrentModelId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  {Object.values(BEDROCK_MODEL_PRICING).map((m) => (
                    <option key={m.modelId} value={m.modelId}>
                      {m.modelName} (${m.inputPer1MUsd}/${m.outputPer1MUsd} per 1M)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Requests / Day</label>
                <input
                  type="number"
                  min={1}
                  value={requestsPerDay}
                  onChange={(e) => setRequestsPerDay(Number(e.target.value) || 1000)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">In Tokens</label>
                  <input
                    type="number"
                    min={10}
                    value={avgInputTokens}
                    onChange={(e) => setAvgInputTokens(Number(e.target.value) || 500)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Out Tokens</label>
                  <input
                    type="number"
                    min={10}
                    value={avgOutputTokens}
                    onChange={(e) => setAvgOutputTokens(Number(e.target.value) || 150)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Sample Evaluation Prompt</label>
              <textarea
                rows={2}
                value={evalPrompt}
                onChange={(e) => setEvalPrompt(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => runEvaluation(false)}
                disabled={evalLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                {evalLoading ? 'Evaluating...' : 'Simulate Cost & Latency'}
              </button>
              {isLiveAws && (
                <button
                  onClick={() => runEvaluation(true)}
                  disabled={evalLoading}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium disabled:opacity-50"
                >
                  <Zap className="w-4 h-4" />
                  Run Live Bedrock Converse Eval
                </button>
              )}
            </div>
          </div>

          {evaluation && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/70 text-xs uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Model</th>
                      <th className="px-4 py-3">Tier</th>
                      <th className="px-4 py-3">Est. Monthly Cost</th>
                      <th className="px-4 py-3">Savings vs Current</th>
                      <th className="px-4 py-3">Latency</th>
                      <th className="px-4 py-3">Best Fit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {evaluation.candidates.map((c) => {
                      const isCurrent = c.modelId === evaluation.currentModelId;
                      return (
                        <tr
                          key={c.modelId}
                          className={isCurrent ? 'bg-indigo-950/30' : 'hover:bg-slate-800/30'}
                        >
                          <td className="px-4 py-3">
                            <div className="font-medium text-white flex items-center gap-2">
                              {c.modelName}
                              {isCurrent && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                                  CURRENT
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 font-mono">{c.modelId}</div>
                            {c.liveOutput && (
                              <div className="mt-2 p-2 rounded bg-slate-950 text-xs text-slate-300 border border-slate-800">
                                {c.liveOutput}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-300 capitalize">{c.tier}</td>
                          <td className="px-4 py-3 font-semibold text-white">
                            ${c.estimatedMonthlyCostUsd.toLocaleString()}/mo
                          </td>
                          <td className="px-4 py-3">
                            {c.monthlySavingsVsCurrentUsd > 0 ? (
                              <span className="text-emerald-400 font-semibold">
                                Save ${c.monthlySavingsVsCurrentUsd.toLocaleString()} ({c.savingsPct}%)
                              </span>
                            ) : c.monthlySavingsVsCurrentUsd < 0 ? (
                              <span className="text-rose-400 text-xs">
                                +${Math.abs(c.monthlySavingsVsCurrentUsd).toLocaleString()} more
                              </span>
                            ) : (
                              <span className="text-slate-500 text-xs">Baseline</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-300">{c.estimatedLatencyMs} ms</td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            {c.recommendedUseCases.slice(0, 2).join(', ')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optimization Playbooks Section (Always visible below tabs) */}
      <div className="space-y-3 pt-4 border-t border-slate-800">
        <h2 className="text-base font-semibold text-white">
          Prioritized AI Cost & Guardrail Playbooks ({recommendations.length})
        </h2>
        <div className="space-y-3">
          {recommendations.map((rec) => {
            const isExpanded = expandedRecId === rec.id;
            return (
              <div
                key={rec.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded font-semibold uppercase ${
                          rec.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-300'
                            : rec.severity === 'high'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-blue-500/20 text-blue-300'
                        }`}
                      >
                        {rec.severity}
                      </span>
                      <span className="text-xs text-slate-400 uppercase">{rec.service}</span>
                      <h3 className="text-sm font-semibold text-white">{rec.title}</h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{rec.description}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-bold text-emerald-400">
                        Save ${rec.projectedMonthlySavingsUsd.toLocaleString()}/mo
                      </div>
                      <div className="text-[11px] text-slate-500">{rec.risk}</div>
                    </div>
                    {(rec.cliCommand || rec.terraformCode) && (
                      <button
                        onClick={() => setExpandedRecId(isExpanded ? null : rec.id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200"
                      >
                        {isExpanded ? 'Hide Fix' : 'View CLI / IaC'}
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    {rec.cliCommand && (
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span className="flex items-center gap-1">
                            <Terminal className="w-3.5 h-3.5" /> AWS CLI
                          </span>
                          <button
                            onClick={() => handleCopy(`${rec.id}-cli`, rec.cliCommand!)}
                            className="flex items-center gap-1 text-slate-300 hover:text-white"
                          >
                            {copiedId === `${rec.id}-cli` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            Copy
                          </button>
                        </div>
                        <pre className="text-xs text-emerald-300 overflow-x-auto whitespace-pre-wrap">
                          {rec.cliCommand}
                        </pre>
                      </div>
                    )}
                    {rec.terraformCode && (
                      <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span className="flex items-center gap-1">
                            <FileCode className="w-3.5 h-3.5" /> Terraform
                          </span>
                          <button
                            onClick={() => handleCopy(`${rec.id}-tf`, rec.terraformCode!)}
                            className="flex items-center gap-1 text-slate-300 hover:text-white"
                          >
                            {copiedId === `${rec.id}-tf` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            Copy
                          </button>
                        </div>
                        <pre className="text-xs text-blue-300 overflow-x-auto whitespace-pre-wrap">
                          {rec.terraformCode}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
