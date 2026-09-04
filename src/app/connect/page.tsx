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
  Globe
} from 'lucide-react';

export default function ConnectPage() {
  const router = useRouter();
  const [connectMethod, setConnectMethod] = useState<'direct' | 'role'>('direct');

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

      setDirectSuccess(data.message);
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 1000);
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

      router.push('/');
      router.refresh();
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

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-2 pb-32">
      {/* Header */}
      <div className="text-center space-y-2.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Connect Your AWS Account
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
          Choose your preferred connection mode: use your direct AWS credentials for instant local analysis, or deploy a zero-credential cross-account IAM role.
        </p>
      </div>

      {/* Connection Method Selector Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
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
          <span>Direct Credentials (Instant Connect)</span>
        </button>

        <button
          type="button"
          onClick={() => setConnectMethod('role')}
          className={`flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-all ${
            connectMethod === 'role'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Cross-Account Role (CloudFormation)</span>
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

              <button
                type="submit"
                disabled={directLoading || !accessKeyId || !secretAccessKey}
                className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white shadow-lg shadow-blue-600/20 transition-all"
              >
                {directLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Connecting & Ingesting Metrics...</span>
                  </>
                ) : (
                  <>
                    <span>Connect & Pull Real Metrics</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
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
                  <button
                    type="submit"
                    disabled={roleVerifying || !roleArn}
                    className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-lg shadow-emerald-600/20 transition-all"
                  >
                    {roleVerifying ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Verifying STS Role...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verify & Complete</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
