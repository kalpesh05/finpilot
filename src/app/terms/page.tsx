'use client';

import React from 'react';
import Link from 'next/link';
import { Cloud, ArrowLeft } from 'lucide-react';

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-6">
          <Link href="/" className="inline-flex items-center space-x-2 text-xs text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to FinPilot</span>
          </Link>
          <span className="text-xs text-slate-500 font-mono">Last Updated: September 2026</span>
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl font-extrabold text-white">Terms of Service</h1>
          <p className="text-xs text-slate-400">
            Please review these terms before connecting your cloud infrastructure to FinPilot.
          </p>
        </div>

        <div className="space-y-6 text-xs text-slate-300 leading-relaxed border-t border-slate-800/80 pt-6">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">1. Service Description &amp; Scope</h2>
            <p>
              FinPilot provides cloud cost analytics, anomaly detection, resource rightsizing recommendations, and DevOps decision support. FinPilot operates on a strictly read-only basis unless automated remediations are explicitly executed by the customer.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">2. Access &amp; Cloud Permissions</h2>
            <p>
              The customer agrees to connect their cloud environment using FinPilot&apos;s audited cross-account IAM role and provided External ID. The customer retains full ownership and control over their cloud infrastructure and may revoke FinPilot&apos;s access at any time by deleting the IAM Role.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">3. Recommendation Accuracy &amp; Liability</h2>
            <p>
              While FinPilot calculates recommendations based on live AWS Cost Explorer and Compute Optimizer telemetry, all estimated cost savings and architectural rightsizing advice are provided &ldquo;as is&rdquo;. The customer is solely responsible for evaluating the operational impact of applying recommendations before executing infrastructure changes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">4. Data Sovereignty &amp; Privacy</h2>
            <p>
              FinPilot does not access, copy, or retain customer application payloads, database contents, or proprietary business data. We process only aggregated cost numbers, infrastructure specifications, and CloudWatch utilization metrics.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">5. Termination &amp; Cancellation</h2>
            <p>
              Customers may terminate their organization or disconnect cloud accounts at any time from the Platform Settings. Disconnecting an account immediately halts all automated polling and purges cached telemetry.
            </p>
          </section>
        </div>

        <div className="pt-8 border-t border-slate-800 text-center text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} FinPilot Technologies, Inc. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
