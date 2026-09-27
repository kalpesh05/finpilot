'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function PrivacyPolicyPage() {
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
          <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
          <p className="text-xs text-slate-400">
            How FinPilot collects, handles, and protects customer information and cloud telemetry.
          </p>
        </div>

        <div className="space-y-6 text-xs text-slate-300 leading-relaxed border-t border-slate-800/80 pt-6">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">1. Information We Collect</h2>
            <p>
              We collect information necessary to provide cloud cost optimization services:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-400 pl-2">
              <li><strong>Account Credentials:</strong> Full name, work email address, and cryptographically hashed passwords.</li>
              <li><strong>Cloud Connection Metadata:</strong> AWS Account ID, Role ARN, and unique External IDs (encrypted with AES-256-GCM).</li>
              <li><strong>Telemetry Data:</strong> AWS Cost Explorer daily spend, Compute Optimizer recommendations, and CloudWatch performance metrics.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">2. What We Never Collect</h2>
            <p>
              FinPilot adheres to strict data minimization principles. We never inspect, store, or transmit:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-400 pl-2">
              <li>Customer application databases or records.</li>
              <li>S3 bucket file objects or contents.</li>
              <li>Application source code or user personal data stored in your infrastructure.</li>
              <li>Permanent AWS IAM access keys or secret keys.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">3. Data Security &amp; Encryption</h2>
            <p>
              All customer data is encrypted at rest using AES-256-GCM algorithms and in transit via TLS 1.3. Cryptographic salt and hash functions protect user passwords. Multi-tenant database queries are strictly partitioned by tenant ID to prevent unauthorized cross-tenant exposure.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">4. Data Retention &amp; Deletion Rights</h2>
            <p>
              Under GDPR and CCPA guidelines, customers have the right to inspect, export, or permanently delete their data. When you disconnect your cloud account or delete your organization, all cached telemetry is purged from our systems immediately.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-white">5. Contact Information</h2>
            <p>
              For security inquiries, audit inquiries, or data deletion requests, contact our security officer at{' '}
              <a href="mailto:security@finpilot.io" className="text-cyan-400 underline hover:text-cyan-300">
                security@finpilot.io
              </a>.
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
