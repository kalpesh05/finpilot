'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Cloud,
  ShieldCheck,
  Zap,
  ArrowRight,
  CheckCircle2,
  Lock,
  ChevronDown,
  Sparkles,
  Server,
  DollarSign,
  AlertTriangle,
  Code,
  Terminal,
  HelpCircle,
  ExternalLink,
  MessageSquare,
  BadgePercent,
  CalendarCheck
} from 'lucide-react';

export default function FoundingPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [formSubmitted, setFormSubmitted] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    monthlySpend: '$500 - $2,500/mo',
    biggestPain: 'Surprise bill spikes & unknown cost drivers',
    environment: 'Staging / Non-prod account first',
    agreed: false
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.agreed) return;
    setFormSubmitted(true);
  };

  const realSavingsFindings = [
    {
      category: 'Idle NAT Gateway',
      detail: 'Leftover NAT gateway in an abandoned dev/test VPC without active routing',
      cost: '$32.40 / mo',
      action: 'Delete idle gateway & associated Elastic IP'
    },
    {
      category: 'Orphaned EBS Disks',
      detail: '4 unattached gp2 volumes remaining after manual EC2 terminations',
      cost: '$42.00 / mo',
      action: 'Snapshot and delete orphaned block storage'
    },
    {
      category: 'Oversized Staging DB',
      detail: 'Staging db.m5.large averaging <4% CPU, eligible for Graviton db.t4g.small',
      cost: '$113.00 / mo',
      action: 'Downsize & switch to ARM-based Graviton3'
    },
    {
      category: 'Legacy gp2 Storage',
      detail: '1.5 TB active EBS volumes running on legacy gp2 instead of gp3',
      cost: '$36.00 / mo',
      action: '1-click zero-downtime gp3 modernization (20% off)'
    }
  ];

  const faqs = [
    {
      q: 'How long does the setup take?',
      a: 'Under 3 minutes. You deploy a pre-configured CloudFormation stack or attach our read-only IAM policy to an IAM role, provide the Role ARN, and FinPilot begins scanning immediately.'
    },
    {
      q: 'Can FinPilot break, alter, or delete anything in my AWS account?',
      a: 'No. FinPilot connects strictly through an AWS STS AssumeRole with read-only permissions (CostExplorerReadOnly and describe/get APIs). It does not have Delete, Terminate, or Modify permissions.'
    },
    {
      q: 'What if a recommendation does not fit our architecture?',
      a: 'Automated algorithms do not always know your business roadmap. That is why every founding report is reviewed manually with you. If an instance is intentionally idle for disaster recovery, you can dismiss it with one click.'
    },
    {
      q: 'Can I test this on a staging or dev account first?',
      a: 'Yes, absolutely. In fact, we encourage starting with a staging or sandbox account so you can verify the read-only findings and assess the report accuracy before connecting production.'
    },
    {
      q: 'How is FinPilot different from AWS Trusted Advisor or native Cost Explorer?',
      a: 'AWS native tools are passive: they give generic alerts weeks after an anomaly occurs and do not understand workload context. FinPilot correlates live CloudWatch metrics with active billing data and provides exact copyable Terraform/CLI playbooks.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white">
      {/* NAVIGATION */}
      <nav className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/landing" className="flex items-center space-x-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:shadow-blue-500/40 transition-all">
              <Cloud className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-base text-white tracking-tight flex items-center gap-1.5">
                FinPilot <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">FOUNDING COHORT</span>
              </span>
            </div>
          </Link>
          <div className="flex items-center space-x-3">
            <Link
              href="/landing"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            >
              Full Platform
            </Link>
            <a
              href="#apply"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-600/20 transition-all flex items-center space-x-1.5"
            >
              <span>Claim Spot</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-16 pb-20 md:pt-24 md:pb-28 border-b border-slate-800/60">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[320px] bg-blue-600/15 blur-[140px] rounded-full pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-white">20 Founding Spots</span>
            <span className="text-slate-500">•</span>
            <span className="text-cyan-400 font-medium">14 of 20 Remaining</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Stop AWS Billing Surprises. <br />
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Automated Audits
            </span>, Reviewed by a Real Dev.
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            FinPilot connects via a secure, <strong>read-only IAM role</strong>, pinpoints unbudgeted cloud waste, and recommends concrete architecture modernization steps.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="#apply"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4 text-cyan-300" />
              <span>Request 1 of 20 Founding Spots</span>
            </a>
            <a
              href="#security"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Read-Only IAM Security Model</span>
            </a>
          </div>

          {/* Micro trust badges */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Strict Read-Only IAM (STS AssumeRole)</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Zero Inbound Firewall Ports</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Personal 1-on-1 Manual Review</span>
            </div>
          </div>
        </div>
      </section>

      {/* REAL FINDINGS SECTION */}
      <section className="py-20 bg-slate-900/40 border-b border-slate-800/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 font-mono">Real Account Findings</span>
            <h2 className="text-3xl font-bold text-white tracking-tight">
              What FinPilot Catches on Day One
            </h2>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Real metrics detected on development and staging environments. No made-up savings claims.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/80 shadow-xl">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/80 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-4">Resource & Issue</th>
                  <th className="px-6 py-4">Root Cause</th>
                  <th className="px-6 py-4">Monthly Cost</th>
                  <th className="px-6 py-4">Recommended Fix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
                {realSavingsFindings.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-semibold text-white">{item.category}</td>
                    <td className="px-6 py-4 text-slate-400 font-sans">{item.detail}</td>
                    <td className="px-6 py-4 text-rose-400 font-bold">{item.cost}</td>
                    <td className="px-6 py-4 text-cyan-400 font-sans">{item.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-900/40 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-300">Total recurring monthly waste detected in minutes:</span>
            <span className="font-mono font-bold text-emerald-400 text-base">$223.40 / mo ($2,680 / yr)</span>
          </div>
        </div>
      </section>

      {/* FOUNDER STORY */}
      <section className="py-20 border-b border-slate-800/60 relative">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="inline-flex items-center space-x-2 text-xs font-mono uppercase text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20">
            <Code className="w-3.5 h-3.5" />
            <span>Developer to Developer</span>
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">
            "I love shipping backend code. I hated opening AWS Cost Explorer."
          </h2>
          <div className="space-y-4 text-slate-300 text-sm sm:text-base leading-relaxed">
            <p>
              Like many backend engineers at fast-growing startups, I ended up owning our cloud infrastructure simply because I was the one who wrote the services running on it.
            </p>
            <p>
              Every month, our AWS invoice arrived with surprise cost line items — forgotten NAT Gateways, zombie unattached EBS volumes, and oversized staging databases idling at 3% CPU. AWS Cost Explorer was too slow and confusing to give clear answers, and enterprise FinOps platforms wanted thousands of dollars upfront before finding a single dime of waste.
            </p>
            <p>
              So I built <strong>FinPilot</strong> to do what I wished an automated Senior DevOps partner would do: inspect live telemetry, calculate waste down to the dollar, and provide exact copyable Terraform and AWS CLI fixes.
            </p>
            <p className="text-slate-400 italic">
              — Kalpesh, Backend Developer & Creator of FinPilot
            </p>
          </div>
        </div>
      </section>

      {/* SECURITY ARCHITECTURE */}
      <section id="security" className="py-20 bg-slate-900/30 border-b border-slate-800/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 font-mono">Zero Trust Architecture</span>
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Enterprise-Grade Read-Only Security
            </h2>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              We never ask for write or mutate access. Zero risk to production environments.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white text-base">Strict Read-Only IAM Role</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Connects using AWS STS AssumeRole with a cryptographically generated External ID to prevent confused-deputy attacks. Only read APIs (<code className="text-cyan-400">describe*</code>, <code className="text-cyan-400">get*</code>) are permitted.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white text-base">Zero Production Blast Radius</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Without <code className="text-rose-400">Delete*</code> or <code className="text-rose-400">Modify*</code> permissions, it is technically impossible for the audit scanner to cause downtime, modify security groups, or disrupt workloads.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/20">
                <Terminal className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white text-base">Auditable CloudFormation & HCL</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Inspect the exact IAM policy template before applying. You retain complete visibility into every single AWS action queried.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 border border-purple-500/20">
                <Server className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-white text-base">Metadata Only, No Customer Data</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                FinPilot queries resource utilization metrics and Cost Explorer dimensions. It never touches database rows, S3 object contents, or application keys.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOUNDING OFFER & APPLICATION FORM */}
      <section id="apply" className="py-20 border-b border-slate-800/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400 font-mono">Founding Cohort</span>
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Claim 1 of 20 Founding Beta Spots
            </h2>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Free comprehensive audit report, 50% locked-in lifetime discount, and a personal review call with the creator.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-start">
            {/* Offer Highlights */}
            <div className="md:col-span-2 space-y-6 bg-slate-900/60 p-6 rounded-2xl border border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Founding Member Perks</span>
              </h3>
              <ul className="space-y-4 text-xs sm:text-sm text-slate-300">
                <li className="flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span><strong>100% Free Audit</strong> covering Compute, RDS, S3, NAT Gateways & CloudWatch.</span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <BadgePercent className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                  <span><strong>50% Lifetime Discount</strong> locked in for all future premium autopilot features.</span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <CalendarCheck className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  <span><strong>1-on-1 Report Walkthrough</strong>: I will personally review findings before you touch anything.</span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <MessageSquare className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                  <span><strong>Direct Slack/Discord Access</strong>: Priority access for feature requests and cloud architecture advice.</span>
                </li>
              </ul>
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
                <span className="text-emerald-400 font-semibold">What we ask:</span> Run the read-only audit and join a quick 20-minute candid feedback session.
              </div>
            </div>

            {/* Application Form */}
            <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
              {formSubmitted ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/20">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Application Received!</h3>
                  <p className="text-sm text-slate-400 max-w-sm mx-auto">
                    Thanks for applying, {formData.name || 'there'}! I personally review each submission and will email you the read-only IAM setup instructions within a few hours.
                  </p>
                  <div className="pt-2">
                    <button
                      onClick={() => setFormSubmitted(false)}
                      className="text-xs text-blue-400 hover:underline"
                    >
                      Submit another application
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Your Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Chen"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Work Email</label>
                    <input
                      type="email"
                      required
                      placeholder="alex@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Monthly AWS Spend</label>
                      <select
                        value={formData.monthlySpend}
                        onChange={(e) => setFormData({ ...formData, monthlySpend: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-blue-500 transition-colors"
                      >
                        <option value="< $500/mo">&lt; $500 / mo</option>
                        <option value="$500 - $2,500/mo">$500 - $2,500 / mo</option>
                        <option value="$2,500 - $10,000/mo">$2,500 - $10,000 / mo</option>
                        <option value="$10,000+/mo">$10,000+ / mo</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">Environment to Scan</label>
                      <select
                        value={formData.environment}
                        onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-blue-500 transition-colors"
                      >
                        <option value="Staging / Sandbox first">Staging / Sandbox first</option>
                        <option value="Production directly">Production directly</option>
                        <option value="Entire AWS Organization">Entire AWS Organization</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Biggest AWS Headache</label>
                    <input
                      type="text"
                      placeholder="e.g. Unexplained bill spikes, forgotten NAT gateways, idle RDS"
                      value={formData.biggestPain}
                      onChange={(e) => setFormData({ ...formData, biggestPain: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div className="pt-2">
                    <label className="flex items-start space-x-2.5 text-xs text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={formData.agreed}
                        onChange={(e) => setFormData({ ...formData, agreed: e.target.checked })}
                        className="mt-0.5 rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0"
                      />
                      <span>
                        I understand this audit uses a <strong>read-only IAM role</strong> and agree to provide candid feedback on the audit report.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2 pt-2.5"
                  >
                    <span>Request Founding Access</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="py-20 bg-slate-900/30 border-b border-slate-800/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 font-mono">Questions & Answers</span>
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between text-sm font-semibold text-white hover:bg-slate-800/40 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-cyan-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/40 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-10 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto px-4 space-y-3">
          <div className="flex items-center justify-center space-x-4 text-slate-400">
            <Link href="/landing" className="hover:text-white transition-colors">Platform</Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <span>•</span>
            <Link href="/security" className="hover:text-white transition-colors">Security Architecture</Link>
          </div>
          <p>© {new Date().getFullYear()} FinPilot Inc. Built for engineering teams who value transparency and zero waste.</p>
        </div>
      </footer>
    </div>
  );
}
