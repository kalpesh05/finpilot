'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Download,
  AlertCircle,
  ArrowRight,
  Loader2,
  Lock,
  Sparkles,
  Info,
  Server,
  Activity
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ActionButton } from '@/components/ActionButton';
import PreflightProbeModal from '@/components/iam/PreflightProbeModal';
import { PreflightReport } from '@/lib/aws/preflight-probe';

export default function ConnectPage() {
  const router = useRouter();
  const [connectedSuccess, setConnectedSuccess] = useState<boolean>(false);
  const [connectedDetails, setConnectedDetails] = useState<{ accountId?: string; roleName?: string } | null>(null);

  const [connectMode, setConnectMode] = useState<'cloudformation' | 'direct_keys'>('cloudformation');

  // Pre-Flight Probe State
  const [preflightOpen, setPreflightOpen] = useState<boolean>(false);
  const [preflightLoading, setPreflightLoading] = useState<boolean>(false);
  const [preflightReport, setPreflightReport] = useState<PreflightReport | null>(null);

  // Cross-Account Role State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [externalId, setExternalId] = useState<string>('');
  const [platformAccountId, setPlatformAccountId] = useState<string>('123456789012');
  const [accountName, setAccountName] = useState<string>('');
  const [region, setRegion] = useState<string>('ap-southeast-1');
  const [roleArn, setRoleArn] = useState<string>('');
  const [roleLoading, setRoleLoading] = useState<boolean>(true);
  const [roleVerifying, setRoleVerifying] = useState<boolean>(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Direct IAM Keys State (For Self-Hosted / Private Testing)
  const [accessKeyId, setAccessKeyId] = useState<string>('');
  const [secretAccessKey, setSecretAccessKey] = useState<string>('');
  const [directRegion, setDirectRegion] = useState<string>('ap-southeast-1');
  const [directLoading, setDirectLoading] = useState<boolean>(false);
  const [directError, setDirectError] = useState<string | null>(null);

  // Initialize Role external ID
  useEffect(() => {
    async function initConnection() {
      try {
        const res = await fetch('/api/connect');
        const data = await res.json();
        if (data.externalId) setExternalId(data.externalId);
        if (data.platformAccountId) setPlatformAccountId(data.platformAccountId);
        if (data.roleArn) setRoleArn(data.roleArn);
        if (data.primaryRegion) {
          setRegion(data.primaryRegion);
          setDirectRegion(data.primaryRegion);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setRoleLoading(false);
      }
    }
    initConnection();
  }, []);

  // Handle Role Verification
  const handleRoleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleVerifying(true);
    setRoleError(null);

    if (!roleArn.startsWith('arn:aws:iam::') || !roleArn.includes(':role/')) {
      setRoleError('Invalid Role ARN format. Expected: arn:aws:iam::<account-id>:role/<role-name>');
      setRoleVerifying(false);
      return;
    }

    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleArn, accountName, region }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setRoleError(data.error || 'Failed to assume role. Please check External ID and trust policy.');
        setRoleVerifying(false);
        return;
      }

      setConnectedDetails({
        accountId: data.accountId || roleArn.split(':')[4],
        roleName: roleArn.split('/').pop(),
      });
      setConnectedSuccess(true);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('finpilot-accounts-updated'));
      }
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    } catch (err: any) {
      setRoleError(err.message || 'Verification error occurred.');
      setRoleVerifying(false);
    }
  };

  // Handle Direct IAM Keys Connection
  const handleDirectConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setDirectLoading(true);
    setDirectError(null);

    if (!accessKeyId.trim() || !secretAccessKey.trim()) {
      setDirectError('Both Access Key ID and Secret Access Key are required.');
      setDirectLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/connect-direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessKeyId: accessKeyId.trim(),
          secretAccessKey: secretAccessKey.trim(),
          region: directRegion,
          accountName,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setDirectError(data.error || 'Failed to authenticate with AWS credentials.');
        setDirectLoading(false);
        return;
      }

      setConnectedDetails({
        accountId: data.accountId,
        roleName: 'Direct IAM User Credentials',
      });
      setConnectedSuccess(true);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('finpilot-accounts-updated'));
      }
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    } catch (err: any) {
      setDirectError(err.message || 'Connection error occurred.');
      setDirectLoading(false);
    }
  };

  const handleRunPreflight = async () => {
    setPreflightLoading(true);
    setPreflightOpen(true);
    try {
      const payload =
        connectMode === 'cloudformation'
          ? { roleArn: roleArn.trim(), externalId: externalId.trim(), region }
          : {
              accessKeyId: accessKeyId.trim(),
              secretAccessKey: secretAccessKey.trim(),
              region: directRegion,
            };

      const res = await fetch('/api/connect/preflight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      setPreflightReport(data.report || null);
    } catch (err: any) {
      console.error('Preflight probe error:', err);
    } finally {
      setPreflightLoading(false);
    }
  };

  const handleProceedFromPreflight = () => {
    setPreflightOpen(false);
    if (connectMode === 'cloudformation') {
      const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
      handleRoleVerify(fakeEvent);
    } else {
      const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
      handleDirectConnect(fakeEvent);
    }
  };

  const handleCopyExternalId = () => {
    navigator.clipboard.writeText(externalId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleDownloadTemplate = () => {
    window.location.href = '/api/cloudformation?download=true';
  };

  const cfnConsoleUrl = `https://console.aws.amazon.com/cloudformation/home?region=${region}#/stacks/create/review?stackName=FinPilotConnection&param_PlatformAccountId=${platformAccountId}&param_ExternalId=${encodeURIComponent(
    externalId
  )}`;

  if (connectedSuccess) {
    return (
      <div className="max-w-2xl mx-auto py-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/10">
          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Connection Verified &bull; Active &bull; Zero Credentials Stored</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            AWS Account Successfully Connected!
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
            Zero-credential read-only session established via STS. Automated scan initialized.
          </p>
        </div>

        {/* First-Session "Wow" Insight Card */}
        <div className="rounded-2xl bg-gradient-to-r from-blue-950/40 via-slate-900 to-blue-950/40 border border-blue-500/40 p-5 sm:p-6 text-left shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <span className="text-xs font-bold text-white block">
                  First Automated Scan Initialized
                </span>
                <span className="text-[10px] text-slate-400">
                  Telemetry sync in progress &bull; Read-Only Auditing
                </span>
              </div>
            </div>
            <span className="text-sm font-black text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
              Active Sync
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            FinPilot is actively connecting to AWS Cost Explorer, Compute Optimizer, and CloudWatch metrics. Your prioritized action deck and waste recovery playbooks will populate immediately.
          </p>
        </div>

        {/* Account Details Box */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 text-xs font-mono text-slate-300 max-w-lg mx-auto text-left space-y-1.5">
          {connectedDetails?.accountId && (
            <div className="flex justify-between">
              <span className="text-slate-500 font-sans">AWS Account:</span>
              <span className="text-white font-bold">{connectedDetails.accountId}</span>
            </div>
          )}
          {connectedDetails?.roleName && (
            <div className="flex justify-between">
              <span className="text-slate-500 font-sans">IAM Role:</span>
              <span className="text-blue-400">{connectedDetails.roleName}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500 font-sans">Security Model:</span>
            <span className="text-emerald-400 font-semibold">100% Read-Only &bull; No Stored Keys</span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            onClick={() => {
              window.location.href = '/';
            }}
            className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl text-sm font-extrabold bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-500/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <span>Go to FinOps Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-4">
      {/* Header */}
      <PageHeader
        badge="Zero-Credential Architecture • 100% Read-Only"
        badgeIcon={<ShieldCheck className="w-3.5 h-3.5" />}
        badgeVariant="blue"
        title="Connect Your AWS Account"
        description="Choose your connection method: 1-Click CloudFormation Role for production SaaS, or Direct IAM Keys for private self-hosted testing."
        className="text-center [&>div]:justify-center [&>div>div]:mx-auto"
      />

      {/* Connection Mode Toggle */}
      <div className="flex items-center justify-center p-1 bg-slate-900 border border-slate-800 rounded-xl max-w-md mx-auto shadow-lg">
        <button
          type="button"
          onClick={() => setConnectMode('cloudformation')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-all ${
            connectMode === 'cloudformation'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          1-Click CloudFormation (SaaS)
        </button>
        <button
          type="button"
          onClick={() => setConnectMode('direct_keys')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-all ${
            connectMode === 'direct_keys'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Direct IAM Keys (Test / Private)
        </button>
      </div>

      {connectMode === 'cloudformation' ? (
        <>
          {/* Stepper Progress Bar */}
          <div className="flex items-center justify-between px-2">
            {[
              { num: 1, title: 'External ID' },
              { num: 2, title: 'CloudFormation' },
              { num: 3, title: 'Verify Role' },
            ].map((s, idx) => (
          <React.Fragment key={s.num}>
            <button
              onClick={() => setStep(s.num as any)}
              className="flex items-center space-x-2 text-xs font-semibold group cursor-pointer"
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] transition-all ${
                  step === s.num
                    ? 'bg-blue-600 text-white ring-4 ring-blue-500/20'
                    : step > s.num
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-400 group-hover:text-white'
                }`}
              >
                {step > s.num ? '✓' : s.num}
              </span>
              <span className={step === s.num ? 'text-white' : 'text-slate-400'}>
                {s.title}
              </span>
            </button>
            {idx < 2 && <div className="flex-1 h-[1px] bg-slate-800 mx-4" />}
          </React.Fragment>
        ))}
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        {roleLoading ? (
          <div className="h-48 flex flex-col items-center justify-center space-y-2 text-xs text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
            <span>Generating cryptographic tenant credentials...</span>
          </div>
        ) : step === 1 ? (
          /* Step 1: External ID */
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">Step 1: Your Organization External ID</h2>
              <p className="text-xs text-slate-400">
                AWS cross-account access requires a unique External ID to prevent the &ldquo;confused deputy&rdquo; problem. This token is uniquely generated for your organization and encrypted at rest.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">
                  Assigned External ID
                </span>
                <span className="font-mono text-sm font-semibold text-emerald-400 select-all">
                  {externalId}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyExternalId}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors flex items-center space-x-1.5"
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-start space-x-3">
              <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>
                Our CloudFormation template will automatically pre-fill this External ID into your trust policy during Step 2.
              </span>
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                onClick={() => setStep(2)}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 transition-all"
              >
                <span>Continue to CloudFormation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : step === 2 ? (
          /* Step 2: Deploy CloudFormation */
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">Step 2: Deploy Read-Only CloudFormation</h2>
              <p className="text-xs text-slate-400">
                Deploy our official CloudFormation stack in your AWS account to create the read-only IAM role.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Fastest &bull; 1-Click</span>
                  <h3 className="text-xs font-bold text-white">Quick-Create in AWS Console</h3>
                  <p className="text-xs text-slate-400">
                    Pre-fills your External ID and Platform Account ID directly in the AWS CloudFormation review console.
                  </p>
                </div>
                <a
                  href={cfnConsoleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center space-x-1.5 w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow transition-all"
                >
                  <span>Open AWS Console</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Manual / Security Review</span>
                  <h3 className="text-xs font-bold text-white">Download YAML Template</h3>
                  <p className="text-xs text-slate-400">
                    Inspect every policy statement for security review or Terraform HCL conversion.
                  </p>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center justify-center space-x-1.5 w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-slate-400" />
                  <span>Download template.yaml</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setStep(1)}
                className="text-xs text-slate-400 hover:text-white"
              >
                &larr; Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 transition-all"
              >
                <span>Proceed to Step 3</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Step 3: Paste Role ARN & Verify */
          <form onSubmit={handleRoleVerify} className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">Step 3: Paste Role ARN &amp; Verify</h2>
              <p className="text-xs text-slate-400">
                Copy the created Role ARN from your CloudFormation stack &ldquo;Outputs&rdquo; tab and paste it below.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Account Nickname (Optional)
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="e.g. Production US-East"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs text-white placeholder-slate-600 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Primary AWS Region / Zone
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs text-white transition-colors"
                >
                  <option value="us-east-1">US East (N. Virginia) — us-east-1 (Default / Global Billing)</option>
                  <option value="us-east-2">US East (Ohio) — us-east-2</option>
                  <option value="us-west-1">US West (N. California) — us-west-1</option>
                  <option value="us-west-2">US West (Oregon) — us-west-2</option>
                  <option value="eu-west-1">Europe (Ireland) — eu-west-1</option>
                  <option value="eu-central-1">Europe (Frankfurt) — eu-central-1</option>
                  <option value="eu-west-2">Europe (London) — eu-west-2</option>
                  <option value="ap-south-1">Asia Pacific (Mumbai) — ap-south-1</option>
                  <option value="ap-southeast-1">Asia Pacific (Singapore) — ap-southeast-1</option>
                  <option value="ap-northeast-1">Asia Pacific (Tokyo) — ap-northeast-1</option>
                  <option value="ap-southeast-2">Asia Pacific (Sydney) — ap-southeast-2</option>
                  <option value="ca-central-1">Canada (Central) — ca-central-1</option>
                  <option value="sa-east-1">South America (São Paulo) — sa-east-1</option>
                </select>
                <p className="text-[11px] text-slate-500">
                  Used for regional infrastructure discovery (EC2, RDS, Lambda). Global billing metrics (Cost Explorer, Budgets) sync automatically.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Created Role ARN <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="arn:aws:iam::123456789012:role/FinPilotCrossAccountRole"
                  value={roleArn}
                  onChange={(e) => setRoleArn(e.target.value.trim())}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono text-white placeholder-slate-600 transition-colors"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 flex items-start space-x-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  <strong className="text-slate-200">Zero-Key Security:</strong> You never share permanent AWS access keys or secret keys. FinPilot requests ephemeral, auto-expiring 1-hour session credentials directly via AWS STS.
                </span>
              </div>
            </div>

            {roleError && (
              <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-800/50 text-xs text-rose-300 flex items-start space-x-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <p>{roleError}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs text-slate-400 hover:text-white"
              >
                &larr; Back
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRunPreflight}
                  disabled={!roleArn || roleVerifying || preflightLoading}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-50 transition-all hover:border-blue-500/50"
                >
                  <Activity className="w-3.5 h-3.5 text-blue-400" />
                  <span>Run Live Pre-Flight Probe</span>
                </button>
                <ActionButton
                  type="submit"
                  variant="emerald"
                  disabled={!roleArn}
                  loading={roleVerifying}
                  icon={<ShieldCheck className="w-3.5 h-3.5" />}
                >
                  {roleVerifying ? 'Verifying STS Role...' : 'Verify & Complete Connection'}
                </ActionButton>
              </div>
            </div>
          </form>
        )}
      </div>
      </>
    ) : (
      /* Direct IAM Keys Card */
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mb-1">
            <Server className="w-3 h-3" />
            <span>Direct Connection &bull; Self-Hosted / Private &bull; Immediate Scan</span>
          </div>
          <h2 className="text-base font-bold text-white">Direct IAM User Credentials</h2>
          <p className="text-xs text-slate-400">
            Connect directly to an AWS account without needing a central SaaS platform. Ideal for personal testing, developer sandboxes, or self-hosted instances.
          </p>
        </div>

        <form onSubmit={handleDirectConnect} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Account Nickname (Optional)
            </label>
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="e.g. Test Lab / Client Staging"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs text-white placeholder-slate-600 transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                AWS Access Key ID <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="AKIAIOSFODNN7EXAMPLE"
                value={accessKeyId}
                onChange={(e) => setAccessKeyId(e.target.value.trim())}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono text-white placeholder-slate-600 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                AWS Secret Access Key <span className="text-rose-400">*</span>
              </label>
              <input
                type="password"
                required
                placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                value={secretAccessKey}
                onChange={(e) => setSecretAccessKey(e.target.value.trim())}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono text-white placeholder-slate-600 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Primary AWS Region / Zone
            </label>
            <select
              value={directRegion}
              onChange={(e) => setDirectRegion(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs text-white transition-colors"
            >
              <option value="us-east-1">US East (N. Virginia) — us-east-1</option>
              <option value="us-east-2">US East (Ohio) — us-east-2</option>
              <option value="us-west-1">US West (N. California) — us-west-1</option>
              <option value="us-west-2">US West (Oregon) — us-west-2</option>
              <option value="eu-west-1">Europe (Ireland) — eu-west-1</option>
              <option value="eu-central-1">Europe (Frankfurt) — eu-central-1</option>
              <option value="eu-west-2">Europe (London) — eu-west-2</option>
              <option value="ap-south-1">Asia Pacific (Mumbai) — ap-south-1</option>
              <option value="ap-southeast-1">Asia Pacific (Singapore) — ap-southeast-1</option>
              <option value="ap-northeast-1">Asia Pacific (Tokyo) — ap-northeast-1</option>
              <option value="ap-southeast-2">Asia Pacific (Sydney) — ap-southeast-2</option>
              <option value="ca-central-1">Canada (Central) — ca-central-1</option>
              <option value="sa-east-1">South America (São Paulo) — sa-east-1</option>
            </select>
            <p className="text-[11px] text-slate-500">
              Requires standard read-only IAM permissions (Cost Explorer, Compute Optimizer, CloudWatch).
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 flex items-start space-x-2.5">
            <Lock className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              <strong className="text-slate-200">AES-256 Encryption at Rest:</strong> Credentials are encrypted with AES-256-GCM before database storage and used strictly for read-only telemetry synchronization.
            </span>
          </div>

          {directError && (
            <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-800/50 text-xs text-rose-300 flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <p>{directError}</p>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleRunPreflight}
              disabled={!accessKeyId || !secretAccessKey || directLoading || preflightLoading}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-50 transition-all hover:border-cyan-500/50"
            >
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>Run Pre-Flight Probe</span>
            </button>
            <ActionButton
              type="submit"
              variant="emerald"
              disabled={!accessKeyId || !secretAccessKey}
              loading={directLoading}
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            >
              {directLoading ? 'Authenticating & Ingesting...' : 'Connect Direct Keys & Start Scan'}
            </ActionButton>
          </div>
        </form>
      </div>
    )}

      {/* Security Guarantee Card */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center space-x-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Need to review our IAM permissions or trust policy first?</span>
        </div>
        <Link href="/security" className="text-cyan-400 hover:text-cyan-300 font-semibold underline ml-2">
          View Security &amp; Trust Center &rarr;
        </Link>
      </div>

      {/* Interactive Pre-Flight Probe Sentinel Modal */}
      <PreflightProbeModal
        isOpen={preflightOpen}
        onClose={() => setPreflightOpen(false)}
        report={preflightReport}
        loading={preflightLoading}
        onRetry={handleRunPreflight}
        onProceed={handleProceedFromPreflight}
      />
    </div>
  );
}
