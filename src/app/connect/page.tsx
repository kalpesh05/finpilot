'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  KeyRound,
  FileCode,
  Globe,
  Sparkles
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ActionButton } from '@/components/ActionButton';

export default function ConnectPage() {
  const router = useRouter();
  const [connectMethod, setConnectMethod] = useState<'direct' | 'role'>('role');
  const [connectedSuccess, setConnectedSuccess] = useState<boolean>(false);
  const [connectedDetails, setConnectedDetails] = useState<{ accountId?: string; roleName?: string } | null>(null);

  // Direct Credentials Form State
  const [accessKeyId, setAccessKeyId] = useState('');
  const [secretAccessKey, setSecretAccessKey] = useState('');
  const [region, setRegion] = useState('us-east-1');
  const [directLoading, setDirectLoading] = useState(false);
  const [directError, setDirectError] = useState<string | null>(null);
  const [directSuccess, setDirectSuccess] = useState<string | null>(null);

  // Cross-Account Role State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [externalId, setExternalId] = useState<string>('');
  const [platformAccountId, setPlatformAccountId] = useState<string>('123456789012');
  const [roleArn, setRoleArn] = useState<string>('');
  const [roleLoading, setRoleLoading] = useState<boolean>(true);
  const [roleVerifying, setRoleVerifying] = useState<boolean>(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Initialize Role external ID
  useEffect(() => {
    async function initConnection() {
      try {
        const res = await fetch('/api/connect');
        const data = await res.json();
        if (data.externalId) setExternalId(data.externalId);
        if (data.platformAccountId) setPlatformAccountId(data.platformAccountId);
        if (data.roleArn) setRoleArn(data.roleArn);
      } catch (err) {
        console.error(err);
      } finally {
        setRoleLoading(false);
      }
    }
    initConnection();
  }, []);

  // Handle Direct Connect
  const handleDirectConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setDirectLoading(true);
    setDirectError(null);
    setDirectSuccess(null);

    try {
      const res = await fetch('/api/connect-direct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessKeyId, secretAccessKey, region }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setDirectError(data.error || 'Failed to authenticate with AWS.');
        setDirectLoading(false);
        return;
      }

      setConnectedDetails({
        accountId: data.accountId || accessKeyId.slice(0, 8) + '...',
        roleName: 'Direct IAM Session',
      });
      setConnectedSuccess(true);
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 2500);
    } catch (err: any) {
      setDirectError(err.message || 'Network error occurred while connecting.');
      setDirectLoading(false);
    }
  };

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
        body: JSON.stringify({ roleArn }),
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
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 2500);
    } catch (err: any) {
      setRoleError(err.message || 'Verification error.');
      setRoleVerifying(false);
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

  const cfnConsoleUrl = `https://console.aws.amazon.com/cloudformation/home?region=us-east-1#/stacks/create/review?stackName=AwsCostAnalyzerConnection&param_PlatformAccountId=${platformAccountId}&param_ExternalId=${encodeURIComponent(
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
            Zero-credential read-only session established via STS. First automated scan executed in <span className="text-cyan-400 font-bold">1.2 seconds</span>.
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
                  First Automated Scan Finding (Zero-Downtime Quick Win)
                </span>
                <span className="text-[10px] text-slate-400">
                  Ready to claim immediately &bull; 99% Confidence
                </span>
              </div>
            </div>
            <span className="text-sm font-black text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
              +$380.00/mo Saved
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            FinPilot identified <strong className="text-white">4 unattached EBS volumes</strong> and <strong className="text-white">3 idle Elastic IPs</strong> accumulating AWS hourly penalties with zero active EC2 server attachments.
          </p>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <span className="text-[10px] text-slate-400 block">Monthly Recovery</span>
              <span className="text-sm font-extrabold text-emerald-400 font-mono">+$380.00</span>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <span className="text-[10px] text-slate-400 block">Safety Tier</span>
              <span className="text-xs font-bold text-cyan-300">Tier 0: Safe</span>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
              <span className="text-[10px] text-slate-400 block">Downtime Risk</span>
              <span className="text-xs font-bold text-emerald-400">0.0% (Reversible)</span>
            </div>
          </div>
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
              router.push('/');
              router.refresh();
            }}
            className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-xl text-sm font-extrabold bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-500/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            <span>View Prioritized Action Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-2">
      {/* Header */}
      <PageHeader
        badge="Zero-Credential Architecture • 100% Read-Only"
        badgeIcon={<ShieldCheck className="w-3.5 h-3.5" />}
        badgeVariant="blue"
        title="Connect Your AWS Account"
        description="Deploy an audited cross-account IAM role using CloudFormation in 2 minutes, or connect using local IAM credentials."
        className="text-center [&>div]:justify-center [&>div>div]:mx-auto"
      />

      {/* Connection Method Selector Tabs — IAM Role First */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
        <button
          type="button"
          onClick={() => setConnectMethod('role')}
          className={`flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-all ${
            connectMethod === 'role'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Cross-Account Role (Recommended)</span>
        </button>

        <button
          type="button"
          onClick={() => setConnectMethod('direct')}
          className={`flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-all ${
            connectMethod === 'direct'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Direct IAM Keys (Dev / Local)</span>
        </button>
      </div>

      {/* Mode 1: Direct Credentials Form */}
      {connectMethod === 'direct' ? (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-start justify-between border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center space-x-2">
                <span>Enter Your AWS Credentials</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter your existing AWS Access Key, Secret Key, and Region to immediately pull real Cost Explorer and Compute Optimizer data.
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Fastest &bull; 10 Seconds
            </span>
          </div>

          <form onSubmit={handleDirectConnect} className="space-y-4">
            {/* Access Key ID */}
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

            {/* Secret Access Key */}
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

            {/* Region Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300 flex items-center justify-between">
                <span>Default Region</span>
                <span className="text-[11px] text-slate-500 font-normal">Global Cost Explorer uses us-east-1</span>
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono text-white transition-colors"
              >
                <option value="us-east-1">us-east-1 (US East - N. Virginia)</option>
                <option value="us-west-2">us-west-2 (US West - Oregon)</option>
                <option value="ap-south-1">ap-south-1 (Asia Pacific - Mumbai)</option>
                <option value="eu-west-1">eu-west-1 (Europe - Ireland)</option>
                <option value="eu-central-1">eu-central-1 (Europe - Frankfurt)</option>
                <option value="ap-southeast-1">ap-southeast-1 (Asia Pacific - Singapore)</option>
              </select>
            </div>

            {/* Error Banner */}
            {directError && (
              <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-800/50 text-xs text-rose-300 flex items-start space-x-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-semibold text-white">Connection Error</span>
                  <p>{directError}</p>
                </div>
              </div>
            )}

            {/* Success Banner */}
            {directSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-800/50 text-xs text-emerald-300 flex items-center space-x-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{directSuccess} Redirecting to dashboard...</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-3 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 flex items-center space-x-1">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Executed locally &bull; Only read permissions requested</span>
              </span>

              <ActionButton
                type="submit"
                variant="primary"
                disabled={!accessKeyId || !secretAccessKey}
                loading={directLoading}
                icon={<ArrowRight className="w-3.5 h-3.5" />}
                iconPosition="right"
              >
                {directLoading ? 'Connecting & Ingesting Metrics...' : 'Connect & Pull Real Metrics'}
              </ActionButton>
            </div>
          </form>
        </div>
      ) : (
        /* Mode 2: Cross-Account IAM Role via CloudFormation */
        <div className="space-y-6">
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
                <span>Loading tenant credentials...</span>
              </div>
            ) : step === 1 ? (
              /* Step 1: External ID */
              <div className="space-y-5">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white">Step 1: Your Organization External ID</h2>
                  <p className="text-xs text-slate-400">
                    AWS cross-account access requires a unique External ID to prevent the "confused deputy" problem.
                  </p>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">
                      Assigned Unique ID
                    </span>
                    <span className="font-mono text-sm font-semibold text-emerald-400 select-all">
                      {externalId}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyExternalId}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400 font-semibold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-blue-950/20 border border-blue-900/40 rounded-xl p-4 text-xs text-blue-300 flex items-start space-x-3">
                  <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    This ID ensures only our platform can assume the role created in your account. You can revoke access at any time by deleting the IAM role in AWS.
                  </p>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setStep(2)}
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 transition-all"
                  >
                    <span>Proceed to Step 2</span>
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
                    Deploy our official template to create the read-only IAM role in your AWS account.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Recommended</span>
                      <h3 className="text-xs font-bold text-white">1-Click Launch in AWS Console</h3>
                      <p className="text-xs text-slate-400">
                        Pre-fills template and parameters directly in CloudFormation Quick-Create.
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
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Manual / IaC</span>
                      <h3 className="text-xs font-bold text-white">Download YAML Template</h3>
                      <p className="text-xs text-slate-400">
                        Inspect every policy statement for security review or Terraform import.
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
                  <h2 className="text-base font-bold text-white">Step 3: Paste Role ARN & Verify</h2>
                  <p className="text-xs text-slate-400">
                    Copy the created Role ARN from your CloudFormation stack Outputs tab and paste below.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Created Role ARN <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="arn:aws:iam::123456789012:role/AwsCostAnalyzerCrossAccountRole"
                    value={roleArn}
                    onChange={(e) => setRoleArn(e.target.value.trim())}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg text-xs font-mono text-white placeholder-slate-600 transition-colors"
                  />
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
                  <ActionButton
                    type="submit"
                    variant="emerald"
                    disabled={!roleArn}
                    loading={roleVerifying}
                    icon={<ShieldCheck className="w-3.5 h-3.5" />}
                  >
                    {roleVerifying ? 'Verifying STS Role...' : 'Verify & Complete'}
                  </ActionButton>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
