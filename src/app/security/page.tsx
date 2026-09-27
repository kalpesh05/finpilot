'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Lock,
  KeyRound,
  Eye,
  Server,
  CheckCircle2,
  FileCode,
  ArrowRight,
  HelpCircle,
  AlertTriangle,
  Database,
  Cloud
} from 'lucide-react';

export default function SecurityPage() {
  const securityPillars = [
    {
      icon: <Eye className="w-5 h-5 text-blue-400" />,
      title: '100% Read-Only Infrastructure Access',
      description:
        'FinPilot never requests, accepts, or requires write or modification permissions in your cloud. Our IAM policies strictly attach AWS SecurityAudit and ViewOnlyAccess, ensuring zero ability to create, delete, restart, or alter your production workloads.',
    },
    {
      icon: <Lock className="w-5 h-5 text-emerald-400" />,
      title: 'Zero-Credential & No Stored Keys',
      description:
        'We never ask for or store permanent AWS Access Keys or Secret Keys. Connections use AWS Security Token Service (STS) to generate temporary, short-lived session tokens (< 1 hour lifetime). If our connection is ever removed in AWS, access is revoked instantly.',
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-cyan-400" />,
      title: 'Confused Deputy Protection via External ID',
      description:
        'Every customer organization is provisioned a unique 128-bit cryptographically random External ID. This token is required by your cross-account IAM trust policy, preventing any unauthorized 3rd-party assumption or cross-tenant impersonation.',
    },
    {
      icon: <Database className="w-5 h-5 text-indigo-400" />,
      title: 'Metadata & Cost Telemetry Only',
      description:
        'FinPilot only reads billing metrics, instance specs, and CloudWatch utilization statistics. We have zero access to your database records, S3 bucket payloads, application source code, or customer personal data.',
    },
    {
      icon: <KeyRound className="w-5 h-5 text-amber-400" />,
      title: 'AES-256-GCM Encryption at Rest & In Transit',
      description:
        'All database records and tenant secrets are encrypted at rest using AES-256-GCM. All communication across web browsers, API endpoints, and AWS SDK clients is strictly encrypted via TLS 1.3.',
    },
    {
      icon: <Server className="w-5 h-5 text-purple-400" />,
      title: '1-Click Instant Disconnect & Data Wipe',
      description:
        'You maintain complete control. Disconnecting your account immediately ceases all background polling, wipes cached telemetry, and provides the exact AWS CLI command to delete the CloudFormation stack in seconds.',
    },
  ];

  const securityFaqs = [
    {
      q: 'Can FinPilot restart, terminate, or delete any of my EC2 or RDS instances?',
      a: 'No. Our CloudFormation template only grants read permissions (ce:GetCostAndUsage, compute-optimizer:Get*, ec2:Describe*). The IAM role policy does not have ec2:TerminateInstances, rds:DeleteDBInstance, or any write APIs.',
    },
    {
      q: 'What AWS permissions does FinPilot require?',
      a: 'We only request access to AWS Cost Explorer, AWS Budgets, AWS Compute Optimizer recommendations, and read-only resource inventory (EC2, EBS, Lambda describe calls) to detect waste.',
    },
    {
      q: 'Can other customers see my AWS cost or account details?',
      a: 'Never. Every API call, database query, and background job is strictly isolated by a cryptographic tenant ID. We maintain automated multi-tenant isolation unit tests to guarantee zero cross-tenant leakage.',
    },
    {
      q: 'How do I revoke FinPilot’s access to my AWS account?',
      a: 'You can revoke access at any second directly in your AWS Management Console by deleting the CloudFormation stack or deleting the IAM Role. Because credentials are short-lived STS tokens, access terminates immediately.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-12">
        {/* Navigation / Header */}
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-6">
          <Link href="/" className="inline-flex items-center space-x-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 p-[1px] shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-[#0a0f1d] rounded-xl flex items-center justify-center">
                <Cloud className="w-4 h-4 text-cyan-400" />
              </div>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              FinPilot
            </span>
          </Link>
          <div className="flex items-center space-x-3">
            <Link
              href="/login"
              className="text-xs font-medium text-slate-400 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all"
            >
              Start Free Audit
            </Link>
          </div>
        </div>

        {/* Hero Title */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
            <ShieldCheck className="w-4 h-4" />
            <span>Enterprise Security &amp; Trust Center</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Security Architecture Built for Zero Trust.
          </h1>
          <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            FinPilot is engineered from the ground up for strict read-only least-privilege, zero-stored-key access, and verifiable tenant data isolation.
          </p>
        </div>

        {/* 6 Security Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {securityPillars.map((p, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-[#0b101e] border border-slate-800/80 p-6 space-y-3 shadow-xl hover:border-slate-700/80 transition-all"
            >
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  {p.icon}
                </div>
                <h3 className="text-sm font-bold text-white">{p.title}</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{p.description}</p>
            </div>
          ))}
        </div>

        {/* CloudFormation Policy Inspection Card */}
        <div className="rounded-2xl bg-gradient-to-r from-blue-950/40 via-slate-900 to-indigo-950/40 border border-blue-500/30 p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                Audited Least-Privilege
              </span>
              <h2 className="text-base font-bold text-white">Inspect Our Official CloudFormation Template</h2>
            </div>
            <a
              href="/api/cloudformation?download=true"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center space-x-2 transition-colors"
            >
              <FileCode className="w-3.5 h-3.5 text-slate-400" />
              <span>Download template.yaml</span>
            </a>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            We believe in total transparency. Our CloudFormation YAML template is completely open and auditable before deploying to your AWS account. You can verify every single statement and condition in your security review.
          </p>
        </div>

        {/* Security FAQs */}
        <div className="space-y-6 pt-4">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold text-white">Security &amp; Compliance FAQs</h2>
            <p className="text-xs text-slate-400">
              Common questions asked by DevOps leads, SecOps teams, and CTOs.
            </p>
          </div>

          <div className="space-y-4">
            {securityFaqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-5 space-y-2"
              >
                <h3 className="text-xs sm:text-sm font-semibold text-white flex items-center space-x-2">
                  <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{faq.q}</span>
                </h3>
                <p className="text-xs text-slate-300 pl-6 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 p-8 text-center text-white space-y-4 shadow-2xl">
          <h2 className="text-2xl font-extrabold tracking-tight">Ready to Audit Your Cloud Waste Safely?</h2>
          <p className="text-xs sm:text-sm text-blue-100 max-w-lg mx-auto">
            Connect in under 2 minutes with our 100% read-only CloudFormation template. No credit card, no access keys.
          </p>
          <div className="pt-2">
            <Link
              href="/register"
              className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-xl transition-all"
            >
              <span>Start Free 30-Day Audit</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-8 border-t border-slate-800/80 text-center text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} FinPilot Technologies, Inc. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
