'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Cloud,
  TrendingDown,
  ShieldCheck,
  Zap,
  Bot,
  FileCode,
  Radar,
  Boxes,
  Cpu,
  Coins,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  Sparkles,
  Layers,
  ChevronDown,
  Lock,
  Server,
  Star,
  Check,
  Building2,
  Users,
  Globe,
  HelpCircle,
  AlertTriangle,
  XCircle
} from 'lucide-react';

export default function LandingPage() {
  const [monthlySpend, setMonthlySpend] = useState<number>(25000);
  const [isAnnual, setIsAnnual] = useState<boolean>(true);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [pricingEnabled, setPricingEnabled] = useState<boolean>(false);
  const [freeBetaMessage, setFreeBetaMessage] = useState<string>(
    '100% Free Open Beta — Full FinOps & Cloud Audit Access ($0/mo)'
  );

  useEffect(() => {
    fetch('/api/platform-config')
      .then((res) => res.json())
      .then((cfg) => {
        if (typeof cfg?.pricingEnabled === 'boolean') {
          setPricingEnabled(cfg.pricingEnabled);
        }
        if (typeof cfg?.freeBetaMessage === 'string' && cfg.freeBetaMessage) {
          setFreeBetaMessage(cfg.freeBetaMessage);
        }
      })
      .catch(() => {});
  }, []);

  // ROI Calculator Math
  const estimatedSavingsPercent = 0.28; // Industry standard 28% average waste
  const projectedMonthlySavings = Math.round(monthlySpend * estimatedSavingsPercent);
  const projectedAnnualSavings = projectedMonthlySavings * 12;
  const hoursReclaimedWeekly = Math.min(25, Math.round(8 + (monthlySpend / 15000) * 3));
  const annualToolCost = (isAnnual ? 159 : 199) * 12; // Growth plan
  const roiMultiple = Math.max(2, Math.round(projectedAnnualSavings / annualToolCost));

  // Pricing Tiers
  const pricingTiers = [
    {
      name: 'Starter',
      description: 'Ideal for early-stage startups and lean engineering teams taking control of AWS spending.',
      monthlyPrice: isAnnual ? 39 : 49,
      spendLimit: 'Up to $15k/mo cloud spend',
      badge: null,
      highlight: false,
      features: [
        '1 Connected AWS Account',
        'Cost Explorer & 30-Day Spend Trends',
        'Statistical Cost Anomaly Hunter (Z-Score)',
        'Slack Daily Briefing Cards & Webhooks',
        'Basic Idle Resource Detection',
        'Community Support & Discord Access',
      ],
      ctaText: 'Start Free Trial',
      ctaHref: '/connect',
    },
    {
      name: 'Growth',
      description: 'The complete DevOps & FinOps decision engine for fast-growing engineering organizations.',
      monthlyPrice: isAnnual ? 159 : 199,
      spendLimit: 'Up to $75k/mo cloud spend',
      badge: 'MOST POPULAR',
      highlight: true,
      features: [
        'Up to 5 Connected AWS Accounts',
        'Shift-Left IaC Cost Guard (Terraform PRs)',
        'Cloud Drift Radar & 1-Click Import HCL',
        'Conversational AI FinOps Copilot',
        'Kubernetes EKS Pod & Namespace Economics',
        '1-Click DevOps Autopilot Fixes (gp2->gp3)',
        'Role-Based Access Control (Admin, FinOps, Viewer)',
        'Priority Email & Slack Support',
      ],
      ctaText: 'Get Started with Growth',
      ctaHref: '/connect',
    },
    {
      name: 'Agency & Enterprise',
      description: 'White-label multi-cloud intelligence for MSPs, cloud consultancies, and large enterprises.',
      monthlyPrice: isAnnual ? 399 : 499,
      spendLimit: 'Unlimited cloud spend & accounts',
      badge: 'WHITE-LABEL',
      highlight: false,
      features: [
        'Unlimited Connected AWS, GCP & Azure Accounts',
        'Custom Agency Branding & Logo Customization',
        'White-Labeled PDF & CSV Audit Reports',
        'Multi-Cloud Unified Spend Analytics',
        'Custom CI/CD Pipeline FinOps Bot Integrations',
        'Dedicated Solutions Architect & FinOps Review',
        'Custom SLA & 99.9% Uptime Guarantee',
        'Self-Hosted Docker / Air-Gapped Deployment',
      ],
      ctaText: 'Contact Enterprise Sales',
      ctaHref: '/settings',
    },
  ];

  // Core Pillars
  const pillars = [
    {
      icon: FileCode,
      title: 'Shift-Left IaC Cost Guard',
      color: 'from-blue-600 to-cyan-500',
      description:
        'Stop runaway cloud bills before they hit production. Automatically evaluate Terraform plan JSON and CloudFormation templates in GitHub Actions pull requests to predict monthly spend deltas.',
      tag: 'Pre-Deployment CI/CD',
    },
    {
      icon: Radar,
      title: 'Cloud Drift & Shadow Radar',
      color: 'from-amber-500 to-orange-600',
      description:
        'Detect unmanaged shadow infrastructure and out-of-band console changes. Quantify monthly unbudgeted financial leakage and generate 1-click terraform import commands with valid HCL blocks.',
      tag: 'Drift Detection',
    },
    {
      icon: Zap,
      title: '1-Click Autopilot Fixes',
      color: 'from-emerald-500 to-teal-600',
      description:
        'Zero-downtime automated remediation directly via AWS SDK. Seamlessly convert legacy gp2 volumes to gp3 (saving 20%), delete zombie unattached EBS disks, and release idle Elastic IPs in 1 click.',
      tag: 'Zero Downtime',
    },
    {
      icon: Bot,
      title: 'AI FinOps Copilot',
      color: 'from-indigo-500 to-purple-600',
      description:
        'Query your live infrastructure using conversational natural language. Ask questions like "Why did NAT Gateway spike last Tuesday?" and receive instant diagnostic answers and copyable Terraform playbooks.',
      tag: 'LLM Assisted',
    },
    {
      icon: Boxes,
      title: 'Kubernetes Pod Economics',
      color: 'from-sky-500 to-blue-600',
      description:
        'Break monolithic EC2 node bills down into granular per-namespace and per-pod unit costs. Eliminate CPU/RAM overprovisioning with copyable YAML resource patches and Karpenter Spot NodePools.',
      tag: 'EKS FinOps',
    },
    {
      icon: Globe,
      title: 'Multi-Cloud Aggregation',
      color: 'from-violet-500 to-pink-600',
      description:
        'Unify telemetry across Amazon Web Services (AWS), Google Cloud Platform (GCP), and Microsoft Azure into a single pane of glass with cross-cloud architectural optimization playbooks.',
      tag: 'AWS • GCP • Azure',
    },
  ];

  // FAQs
  const faqs = [
    {
      q: 'Does FinPilot require write permissions to our AWS account?',
      a: 'No! By default, FinPilot operates in 100% Read-Only mode using standard AWS Cost Explorer, Compute Optimizer, and STS APIs. You connect via a cross-account IAM Role with an encrypted External ID, or direct read-only IAM keys. Autopilot write remediation is entirely optional and gated behind explicit user clicks.',
    },
    {
      q: 'How does the Shift-Left IaC Cost Guard integrate into GitHub Actions?',
      a: 'You simply add a 4-line GitHub Actions step that runs `terraform show -json tfplan.binary` and posts the JSON payload to FinPilot. The platform evaluates FinOps policies, calculates the dollar diff, and automatically comments a clean Markdown card onto your Pull Request.',
    },
    {
      q: 'Can we self-host FinPilot inside our own private VPC or air-gapped network?',
      a: 'Yes! FinPilot includes an optimized multi-stage Dockerfile and a 1-command docker-compose.yml stack. You can run it on your local laptop, an EC2 instance, or an internal container platform with zero external dependencies.',
    },
    {
      q: 'How quickly will we see cost savings?',
      a: 'Instantly. Upon connecting your account or loading demo data, the engine audits your infrastructure for Quick Wins (e.g. converting legacy gp2 disks to gp3, terminating unattached zombie volumes, and right-sizing overprovisioned instances), generating savings within the first 5 minutes.',
    },
    {
      q: 'Why should we use FinPilot if AWS already has Cost Explorer and Compute Optimizer for free?',
      a: 'AWS native tools are fundamentally retrospective reporting dashboards with a 24–48 hour delay. They do not execute fixes, do not scan multi-region zombie assets simultaneously, do not understand Kubernetes pod economics, have zero pull request (shift-left) visibility, and offer zero pre-flight blast-radius protection. FinPilot provides 1-click zero-downtime automated fixes, safeguards mutations with automated backup snapshots, catches runaway anomalies before the bill arrives, and embeds directly into your developers’ GitHub PRs.',
    },
    {
      q: 'Is there a free trial or demo mode?',
      a: 'Yes! You can explore the entire platform right now using the built-in Interactive Demo Mode without connecting any AWS credentials or entering a credit card.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900/60 via-indigo-900/60 to-slate-900 border-b border-blue-500/20 py-2 px-4 text-center text-xs font-medium text-blue-200 flex items-center justify-center space-x-2">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span>🚀 Opening 20 Founding Beta Spots: Free Comprehensive Audit & 50% Lifetime Discount!</span>
        <Link href="/founding" className="text-white underline hover:text-cyan-300 font-semibold ml-1">
          Claim 1 of 20 Spots &rarr;
        </Link>
      </div>

      {/* Navigation */}
      <nav className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Cloud className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-white tracking-tight">FinPilot</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  FinOps SaaS
                </span>
              </div>
              <span className="text-[11px] text-slate-400 -mt-0.5">DevOps Cost Copilot</span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center space-x-6 text-xs font-medium text-slate-300 whitespace-nowrap">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#vs-aws" className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors">Why FinPilot vs AWS?</a>
            <a href="#calculator" className="hover:text-white transition-colors">ROI Calculator</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#security" className="hover:text-white transition-colors">Security</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-all whitespace-nowrap"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-3.5 sm:px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-600/20 transition-all flex items-center space-x-1.5 whitespace-nowrap"
            >
              <span>Start Free Audit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-20 pb-16 md:pt-28 md:pb-24 border-b border-slate-800/60">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-600/15 blur-[120px] rounded-full pointer-events-none" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-white">Full-Scale DevOps & FinOps Decision Engine</span>
            <span className="text-slate-500">•</span>
            <span className="text-cyan-400">SOC2 Ready</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
            Slash Cloud Waste by <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">30%</span> Before and After You Deploy.
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Catch runaway Terraform costs in pull requests, detect unmanaged shadow infrastructure, and execute 1-click zero-downtime remediations across AWS, GCP, and Azure.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/register"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4 text-cyan-300" />
              <span>Get Started Free</span>
            </Link>
            <Link
              href="/reports"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 transition-all flex items-center justify-center space-x-2"
            >
              <span>Preview Sample Waste Report</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Sign In to Organization</span>
            </Link>
          </div>

          {/* Trust Badges */}
          <div className="pt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>100% Read-Only Safety Default</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Zero Inbound Firewall Ports</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>AES-256-GCM Hardware Encrypted</span>
            </div>
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Self-Hostable with Docker</span>
            </div>
          </div>
        </div>
      </section>

      {/* ROI CALCULATOR SECTION */}
      <section id="calculator" className="py-20 bg-slate-900/40 border-b border-slate-800/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Financial Impact Model</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Calculate Your Instant FinOps Return on Investment
            </h2>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Slide to match your current monthly cloud spending and see projected waste reduction and recovered engineering hours.
            </p>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-10 shadow-xl space-y-8">
            {/* Slider Control */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">Your Current Monthly Cloud Spend:</span>
                <span className="text-2xl sm:text-3xl font-extrabold text-cyan-400 font-mono">
                  ${monthlySpend.toLocaleString()}/mo
                </span>
              </div>
              <input
                type="range"
                min="2000"
                max="150000"
                step="1000"
                value={monthlySpend}
                onChange={(e) => setMonthlySpend(Number(e.target.value))}
                className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                <span>$2,000/mo</span>
                <span>$50,000/mo</span>
                <span>$100,000/mo</span>
                <span>$150,000+/mo</span>
              </div>
            </div>

            {/* Calculated Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
              <div className="bg-slate-950/80 border border-slate-800 p-5 rounded-xl space-y-1">
                <span className="text-xs text-slate-400 font-medium">Projected Annual Savings</span>
                <div className="text-3xl font-extrabold text-emerald-400 font-mono">
                  ${projectedAnnualSavings.toLocaleString()}
                </div>
                <span className="text-[11px] text-slate-500 block pt-1">
                  ~${projectedMonthlySavings.toLocaleString()}/mo waste eliminated
                </span>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-5 rounded-xl space-y-1">
                <span className="text-xs text-slate-400 font-medium">Engineering Time Recovered</span>
                <div className="text-3xl font-extrabold text-blue-400 font-mono">
                  {hoursReclaimedWeekly} hrs/wk
                </div>
                <span className="text-[11px] text-slate-500 block pt-1">
                  Replaces manual billing spreadsheets & audits
                </span>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-5 rounded-xl space-y-1">
                <span className="text-xs text-slate-400 font-medium">Estimated Net ROI Multiple</span>
                <div className="text-3xl font-extrabold text-purple-400 font-mono">
                  {roiMultiple}x ROI
                </div>
                <span className="text-[11px] text-slate-500 block pt-1">
                  Pays for itself in under 18 days
                </span>
              </div>
            </div>

            {/* Bottom CTA Inside Card */}
            <div className="bg-blue-950/20 border border-blue-500/20 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-2 text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Zero billable resources created. Connects via 100% read-only IAM in under 2 minutes.</span>
              </div>
              <Link
                href="/connect"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-all shrink-0"
              >
                Claim Savings Now &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6-PILLAR FEATURE SHOWCASE */}
      <section id="features" className="py-20 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Architecture & Capabilities</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Engineered for Enterprise DevOps Teams
            </h2>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Everything required to enforce shift-left financial guardrails, eliminate shadow cloud drift, and automate continuous infrastructure rightsizing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pillars.map((p, idx) => {
              const Icon = p.icon;
              return (
                <div
                  key={idx}
                  className="bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 p-6 rounded-2xl transition-all hover:-translate-y-1 hover:shadow-xl group space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className={`p-3 rounded-xl bg-gradient-to-tr ${p.color} text-white shadow-md`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                      {p.tag}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {p.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── WHY FINPILOT VS AWS INBUILT TOOLS COMPARISON ────────────────────── */}
      <section id="vs-aws" className="py-20 bg-gradient-to-b from-slate-950 via-slate-900/40 to-slate-950 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>The Architectural Reality</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Why FinPilot Instead of Inbuilt AWS Tools?
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              AWS native tools (Cost Explorer, Trusted Advisor, Compute Optimizer) are designed for <strong className="text-slate-200">reporting retrospective cloud spend</strong>. FinPilot is designed for <strong className="text-cyan-400">active prevention, pre-flight safety, and automated remediation</strong>.
            </p>
          </div>

          {/* Key Differentiator Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3 relative overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">AWS Shows You After the Bill Arrives</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                AWS Cost Explorer lags by 24–48 hours. By the time a NAT Gateway loop or runaway batch task appears on your chart, the financial damage is already done. FinPilot detects statistical spikes in real-time.
              </p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3 relative overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Zero Pre-Flight Blast-Radius Safety</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                AWS Console lets engineers delete unattached volumes or re-bind IPs with zero automated dependency analysis. FinPilot audits 14-day I/O, AZ matches, mount slots, and creates automatic rollback snapshots.
              </p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3 relative overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <FileCode className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Shift-Left Before You Deploy</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                AWS has zero visibility into your Terraform code before it reaches production. FinPilot blocks expensive mistakes directly in GitHub PRs before a single dollar is billed.
              </p>
            </div>
          </div>

          {/* Deep Feature-by-Feature Comparison Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70 shadow-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-300">
                  <th className="py-4 px-6 font-bold text-slate-200">Capability & Operational Feature</th>
                  <th className="py-4 px-6 font-semibold text-slate-400 w-1/3">Inbuilt AWS Tools (Cost Explorer, Optimizer)</th>
                  <th className="py-4 px-6 font-bold text-cyan-400 bg-cyan-950/20 border-l border-r border-cyan-500/20 w-1/3">
                    FinPilot FinOps Platform
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">
                    <span className="block font-semibold">1-Click Automated Remediation</span>
                    <span className="text-[11px] text-slate-400">Execute zero-downtime fixes (gp2 ➔ gp3, zombie volumes)</span>
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>None. Suggests you manually configure in Console</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-emerald-300 bg-cyan-950/10 border-l border-r border-cyan-500/20">
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>1-Click Zero-Downtime AWS SDK execution</span>
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">
                    <span className="block font-semibold">Pre-Flight Blast-Radius Assessment</span>
                    <span className="text-[11px] text-slate-400">Investigate "What could happen?" before deleting or binding</span>
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>None. Blindly executes deletions without safety nets</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-cyan-300 bg-cyan-950/10 border-l border-r border-cyan-500/20">
                    <span className="inline-flex items-center gap-1.5 text-cyan-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400" />
                      <span>Audits I/O, AZ matches, mount slots + auto-backup</span>
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">
                    <span className="block font-semibold">Shift-Left PR Cost Guard</span>
                    <span className="text-[11px] text-slate-400">GitHub Actions comment card on Terraform pull requests</span>
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Zero CI/CD pull request integration</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-emerald-300 bg-cyan-950/10 border-l border-r border-cyan-500/20">
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>Automated PR dollar diff + policy blocking</span>
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">
                    <span className="block font-semibold">Multi-Region Ghost/Zombie Asset Scanner</span>
                    <span className="text-[11px] text-slate-400">Cross-region audit across all 17+ commercial AWS regions</span>
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Must switch region dropdown 1-by-1 manually</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-cyan-300 bg-cyan-950/10 border-l border-r border-cyan-500/20">
                    <span className="inline-flex items-center gap-1.5 text-cyan-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400" />
                      <span>Simultaneous cross-region scan in 1 click</span>
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">
                    <span className="block font-semibold">Conversational AI Copilot with Real Execution</span>
                    <span className="text-[11px] text-slate-400">Ask questions in plain English, paste architecture diagrams</span>
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Q Developer is generic; doesn't audit live account drift</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-cyan-300 bg-cyan-950/10 border-l border-r border-cyan-500/20">
                    <span className="inline-flex items-center gap-1.5 text-cyan-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400" />
                      <span>Multimodal chat, verified live data, internal queries</span>
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">
                    <span className="block font-semibold">Kubernetes Pod Economics (EKS / GKE)</span>
                    <span className="text-[11px] text-slate-400">Per-namespace and per-pod memory/CPU dollar attribution</span>
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>Only shows monolithic EC2 instance node charges</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-cyan-300 bg-cyan-950/10 border-l border-r border-cyan-500/20">
                    <span className="inline-flex items-center gap-1.5 text-cyan-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400" />
                      <span>Granular namespace cost breakdown & Karpenter tuning</span>
                    </span>
                  </td>
                </tr>

                <tr className="hover:bg-slate-900/40 transition-colors">
                  <td className="py-4 px-6 font-medium text-white">
                    <span className="block font-semibold">Automated Schedule & Redundancy Recognition</span>
                    <span className="text-[11px] text-slate-400">Discovers existing EventBridge/tags before proposing changes</span>
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>No awareness; blindly suggests duplicate schedules</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 font-medium text-cyan-300 bg-cyan-950/10 border-l border-r border-cyan-500/20">
                    <span className="inline-flex items-center gap-1.5 text-cyan-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400" />
                      <span>Detects standby & ECS schedules; avoids duplication</span>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* PRICING MATRIX SECTION */}
      <section id="pricing" className="py-20 bg-slate-900/30 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {!pricingEnabled ? (
            <div className="max-w-3xl mx-auto rounded-3xl p-8 sm:p-10 bg-gradient-to-b from-emerald-950/40 via-slate-900 to-slate-950 border-2 border-emerald-500/50 shadow-2xl shadow-emerald-500/10 text-center space-y-6">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <span>Open Beta &bull; $0 Forever Tier</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                {freeBetaMessage}
              </h2>
              <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
                No credit card, no percentage-of-savings fees, and no feature paywalls. Connect your read-only AWS account or run our local CLI (<code className="text-cyan-300">npx finpilot-aws-cli scan</code>) completely free.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-xs text-slate-200 max-w-2xl mx-auto pt-2">
                {[
                  'Full Multi-Region AWS Waste & Savings Report',
                  'Cost Explorer & Anomaly Hunter (Z-Score)',
                  'Shift-Left Terraform & IaC Cost Guard',
                  'AI FinOps Copilot & 1-Click Safe Remediation',
                  'Local Zero-Credential CLI (npx finpilot-aws-cli)',
                  'Slack, Discord & Webhook Alerts Included',
                ].map((feat, idx) => (
                  <div key={idx} className="flex items-center space-x-2 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3.5 py-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/register"
                  className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white text-sm font-bold shadow-lg shadow-emerald-500/20 flex items-center space-x-2 transition-all"
                >
                  <span>Start Free — No Card Required</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/reports"
                  className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-semibold transition-all"
                >
                  View Sample Audit Report
                </Link>
              </div>
            </div>
          ) : (
          <>
          <div className="text-center space-y-3 mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Transparent Subscription</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Predictable Pricing That Scales With Your Team
            </h2>
            <p className="text-sm text-slate-400 max-w-2xl mx-auto">
              No hidden fees, no percentage-of-savings commissions. Every account includes a <strong className="text-emerald-400">$0 Free One-Time Multi-Region Waste Report</strong> (plus <code className="text-cyan-300">npx finpilot-aws-cli scan</code>) before you choose a continuous monitoring plan.
            </p>

            {/* Annual vs Monthly Toggle */}
            <div className="pt-4 flex items-center justify-center space-x-3">
              <span className={`text-xs font-medium ${!isAnnual ? 'text-white' : 'text-slate-400'}`}>Monthly</span>
              <button
                onClick={() => setIsAnnual(!isAnnual)}
                className="w-12 h-6 bg-slate-800 rounded-full p-1 transition-colors relative"
              >
                <div
                  className={`w-4 h-4 rounded-full bg-blue-500 transition-transform ${
                    isAnnual ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
              <div className="flex items-center space-x-1.5">
                <span className={`text-xs font-medium ${isAnnual ? 'text-white' : 'text-slate-400'}`}>
                  Annual Billing
                </span>
                <span className="text-[10px] font-bold text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  Save 20%
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {pricingTiers.map((tier, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-8 flex flex-col justify-between transition-all relative ${
                  tier.highlight
                    ? 'bg-gradient-to-b from-blue-950/60 via-slate-900 to-slate-950 border-2 border-blue-500 shadow-2xl shadow-blue-500/10 scale-105'
                    : 'bg-slate-900/60 border border-slate-800 hover:border-slate-700'
                }`}
              >
                {tier.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md">
                    {tier.badge}
                  </div>
                )}

                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-white">{tier.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 min-h-[36px]">{tier.description}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80">
                    <div className="flex items-baseline space-x-1">
                      <span className="text-4xl font-extrabold text-white font-mono">${tier.monthlyPrice}</span>
                      <span className="text-xs text-slate-400">/ month</span>
                    </div>
                    <span className="text-[11px] text-cyan-400 font-medium block mt-1 font-mono">
                      {tier.spendLimit}
                    </span>
                  </div>

                  <ul className="space-y-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300">
                    {tier.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start space-x-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-8">
                  <Link
                    href={tier.ctaHref}
                    className={`w-full py-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all ${
                      tier.highlight
                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
                        : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                    }`}
                  >
                    <span>{tier.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
          </>
          )}
        </div>
      </section>

      {/* SECURITY GUARANTEE SECTION */}
      <section id="security" className="py-20 border-b border-slate-800/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-blue-950/30 border border-slate-800 rounded-2xl p-8 sm:p-12 space-y-6">
            <div className="flex items-center space-x-3 text-emerald-400">
              <ShieldCheck className="w-8 h-8" />
              <div>
                <h3 className="text-xl font-bold text-white">Enterprise Security & Compliance Guarantee</h3>
                <p className="text-xs text-slate-400">Engineered from day one with a strict principle of least privilege.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 text-xs text-slate-300">
              <div className="space-y-2">
                <div className="flex items-center space-x-2 font-semibold text-white">
                  <Lock className="w-4 h-4 text-cyan-400" />
                  <span>100% Read-Only Access</span>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  We never ask for root or administrative credentials. Read-only IAM roles with unique customer External IDs ensure absolute isolation.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2 font-semibold text-white">
                  <Server className="w-4 h-4 text-indigo-400" />
                  <span>Zero Credential Retention</span>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Temporary STS tokens expire in under 1 hour. All client external IDs are stored encrypted via hardware AES-256-GCM.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-2 font-semibold text-white">
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Air-Gapped & Self-Hostable</span>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Deploy internally in your own AWS VPC, on Docker Desktop, or on private Kubernetes clusters with complete data sovereignty.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="py-20 border-b border-slate-800/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Got Questions?</span>
            <h2 className="text-3xl font-bold text-white tracking-tight">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden transition-colors"
              >
                <button
                  onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between text-sm font-semibold text-white hover:text-cyan-300 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      openFaqIndex === idx ? 'rotate-180 text-cyan-400' : ''
                    }`}
                  />
                </button>
                {openFaqIndex === idx && (
                  <div className="px-5 pb-4 text-xs text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 py-12 border-t border-slate-800/60 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center">
              <Cloud className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-slate-300 font-semibold">FinPilot Platform</span>
            <span>&copy; {new Date().getFullYear()} FinOps Open-Source & Commercial Decision Platform.</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-400">
            <Link href="/security" className="hover:text-white transition-colors">Security Architecture</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/login" className="hover:text-white transition-colors">Sign In</Link>
            <Link href="/register" className="text-cyan-400 hover:text-cyan-300 transition-colors font-medium">Start Free Audit</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
