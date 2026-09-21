'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  Copy,
  Check,
  Terminal,
  FileCode,
  Layers,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Lock,
  ChevronRight,
} from 'lucide-react';
import {
  PermissionTier,
  IAM_TIER_DEFINITIONS,
  ACTION_REQUIRED_PERMISSIONS,
  PermissionCheckResult,
} from '@/lib/aws/iam-wizard';
import { PermissionMissingCard } from './PermissionMissingCard';

export function IamOnboardingWizard() {
  const [selectedTier, setSelectedTier] = useState<PermissionTier>('SAFE_QUICK_WINS');
  const [activeTab, setActiveTab] = useState<'cfn' | 'terraform' | 'cli'>('cfn');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  // Connection data from API
  const [wizardData, setWizardData] = useState<any>(null);

  // Pre-flight test state
  const [testAction, setTestAction] = useState<string>('ec2_amd_switch');
  const [testResult, setTestResult] = useState<PermissionCheckResult | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    async function loadWizardData() {
      try {
        const res = await fetch('/api/iam-wizard');
        const data = await res.json();
        setWizardData(data);
        if (data.security?.currentTier) {
          setSelectedTier(data.security.currentTier);
        }
      } catch (err) {
        console.error('Failed to load IAM wizard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadWizardData();
  }, []);

  // Run pre-flight check whenever tier or action changes
  useEffect(() => {
    async function runTest() {
      setTesting(true);
      try {
        const res = await fetch('/api/iam-wizard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'verify_permission',
            actionType: testAction,
            tier: selectedTier,
          }),
        });
        const result = await res.json();
        setTestResult(result);
      } catch (err) {
        console.error('Permission check failed:', err);
      } finally {
        setTesting(false);
      }
    }
    runTest();
  }, [testAction, selectedTier]);

  const activeTierDef = IAM_TIER_DEFINITIONS[selectedTier];

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-400" />
        <span className="text-xs">Loading Guided IAM Permission Sentinel...</span>
      </div>
    );
  }

  const externalId = wizardData?.security?.externalId || 'finpilot-production';
  const cfnConsoleUrl =
    wizardData?.onboarding?.cfnConsoleUrl ||
    `https://us-east-1.console.aws.amazon.com/cloudformation/home?region=us-east-1#/stacks/quickcreate`;
  const cfnTemplate = wizardData?.onboarding?.cfnTemplate || '';
  const terraformConfig = wizardData?.onboarding?.terraformConfig || '';

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero-Trust Least-Privilege IAM Sentinel</span>
          </div>
          <h2 className="text-base font-bold text-white">
            Guided AWS IAM Role Setup & Pre-Flight Permission Guard
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            FinPilot never requests <code>AdministratorAccess</code>. Select your preferred permission tier to generate
            a 1-click CloudFormation template with a cryptographic ExternalID to prevent Confused Deputy attacks.
          </p>
        </div>

        <a
          href={cfnConsoleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all shrink-0"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Launch 1-Click CloudFormation Stack</span>
        </a>
      </div>

      {/* Permission Tier Selector Cards */}
      <div className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
          Step 1: Choose Your Least-Privilege Permission Tier
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(Object.keys(IAM_TIER_DEFINITIONS) as PermissionTier[]).map((tierKey) => {
            const def = IAM_TIER_DEFINITIONS[tierKey];
            const isSelected = selectedTier === tierKey;

            return (
              <div
                key={tierKey}
                onClick={() => setSelectedTier(tierKey)}
                className={`cursor-pointer rounded-xl p-4 border transition-all relative ${
                  isSelected
                    ? 'bg-blue-950/30 border-blue-500 shadow-md shadow-blue-500/10 ring-1 ring-blue-500'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${def.badgeBg}`}>
                    {def.riskLevel}
                  </span>
                  {isSelected && <Check className="w-4 h-4 text-blue-400 shrink-0" />}
                </div>

                <h3 className="text-xs font-bold text-white mb-1">{def.name}</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed mb-3">{def.description}</p>

                <div className="text-[10px] text-slate-400 font-mono space-y-0.5 border-t border-slate-800/80 pt-2">
                  <div>
                    <strong className="text-slate-300">Managed:</strong> {def.managedPolicies.length} policies
                  </div>
                  <div>
                    <strong className="text-slate-300">Actions:</strong> {def.customPermissions.length} allowed
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Provisioning Code Tabs */}
      <div className="space-y-3 border-t border-slate-800 pt-5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Step 2: Deploy Role via CloudFormation, Terraform, or CLI
          </label>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('cfn')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                activeTab === 'cfn' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              CloudFormation YAML
            </button>
            <button
              onClick={() => setActiveTab('terraform')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                activeTab === 'terraform' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Terraform HCL
            </button>
            <button
              onClick={() => handleCopy(activeTab === 'cfn' ? cfnTemplate : terraformConfig)}
              className="flex items-center gap-1 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md transition text-xs border border-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 font-mono overflow-x-auto max-h-56 leading-5">
          {activeTab === 'cfn' ? cfnTemplate : terraformConfig}
        </pre>
      </div>

      {/* Interactive Pre-Flight Permission Sentinel */}
      <div className="space-y-3 border-t border-slate-800 pt-5">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              Step 3: Interactive Pre-Flight Permission Sentinel
            </label>
            <p className="text-xs text-slate-400">
              Test how FinPilot handles any automated optimization before running it in production.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Simulate Action:</span>
            <select
              value={testAction}
              onChange={(e) => setTestAction(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-blue-500 font-mono"
            >
              <option value="modify_ebs_gp3">EBS gp2 ➔ gp3 Volume Upgrade</option>
              <option value="release_idle_eip">Release Unattached Elastic IP</option>
              <option value="abort_multipart_upload">Abort S3 Multipart Uploads</option>
              <option value="enable_s3_intelligent_tiering">Enable S3 Intelligent-Tiering</option>
              <option value="ec2_amd_switch">In-Place AMD EPYC Switch (t3 ➔ t3a)</option>
              <option value="ec2_graviton_launch">Graviton ARM64 Instance Launch</option>
              <option value="alb_target_cutover">ALB Target Group Zero-Downtime Cutover</option>
              <option value="route53_dns_cutover">Route 53 DNS Switch</option>
              <option value="elasticache_graviton">ElastiCache Graviton3 Modernization</option>
              <option value="opensearch_ultrawarm">OpenSearch UltraWarm S3 Tiering</option>
              <option value="ecs_fargate_spot">ECS Fargate Spot Capacity Provider</option>
            </select>
          </div>
        </div>

        {/* Evaluation Output */}
        {testResult && (
          <div className="pt-2">
            {testResult.allowed ? (
              <div className="bg-emerald-950/20 border border-emerald-500/40 rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/15 text-emerald-400 rounded-lg border border-emerald-500/30">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-300">
                        Pre-Flight Permission Verified: ALLOWED
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                        {testResult.requiredPermissions.join(', ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Your selected tier (<strong className="text-white">{activeTierDef.name}</strong>) grants the
                      exact least-privilege permission required. Action is eligible for guarded execution.
                    </p>
                  </div>
                </div>

                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shrink-0">
                  Ready to Execute
                </span>
              </div>
            ) : (
              <PermissionMissingCard
                checkResult={testResult}
                onRetest={() => {
                  setTesting(true);
                  setTimeout(() => setTesting(false), 800);
                }}
                isRetesting={testing}
              />
            )}
          </div>
        )}
      </div>

      {/* Safety & Blast Radius Guarantee Footer */}
      <div className="bg-gradient-to-r from-blue-950/30 via-slate-950 to-blue-950/30 border border-blue-500/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="text-slate-300">
            <strong className="text-white">Strict Safety Guarantee:</strong> Production-tagged resources are hard-locked
            against automated changes. All modifications generate a 72-hour automated rollback script.
          </span>
        </div>
        <span className="text-blue-400 font-mono font-semibold shrink-0">
          Confused Deputy Protected &bull; ExternalID Enforced
        </span>
      </div>
    </div>
  );
}
