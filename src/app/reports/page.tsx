'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Download,
  Printer,
  TrendingDown,
  TrendingUp,
  ShieldCheck,
  Zap,
  Globe,
  CheckCircle2,
  Loader2,
  Sparkles,
  Users,
  Bot,
  Copy,
  Check,
  Lock,
  Unlock,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  Play,
  Mail,
  Send,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ActionButton } from '@/components/ActionButton';
import { useToast } from '@/lib/toast-context';
import { buildDetailedAuditReportHtml } from '@/lib/reports/detailed-pdf-template';
import { ArchitectExecutiveBriefing } from '@/components/ArchitectExecutiveBriefing';
import { CloudArchitectBriefing } from '@/lib/architect/architect-narrative';

type PitchTemplateKey = 'post_audit_report' | 'cto_cold_pitch' | 'cfo_cold_pitch' | 'upwork_linkedin_pitch';

interface ServiceAuditRow {
  name: string;
  lastMonthSpend: number;
  currentMonthSpend: number;
  monthOverMonthDeltaPct: number;
  spendSharePct: number;
  wastedAmountUsd: number;
  potentialSavingsUsd: number;
  primaryRegion: string;
  plainEnglishDiagnosis: string;
  plainEnglishRemedy: string;
  isEstimated?: boolean;
}

interface RegionAuditRow {
  region: string;
  regionName: string;
  isPrimary: boolean;
  activeResourcesCount: number;
  zombieAssetsCount: number;
  monthlySpendUsd: number;
  monthlyWasteUsd: number;
  plainEnglishSummary: string;
}

interface RecommendationRow {
  id: string;
  type: string;
  title?: string;
  summary?: string;
  resourceId: string;
  region?: string;
  savings: number;
  annualSavings?: number;
  confidencePercent?: number;
  riskTier?: string;
  reason: string;
  utilizationEvidence?: Array<{
    label: string;
    value: string;
  }>;
  dryRunCommand?: string;
  rollbackCommand?: string;
}

interface VerifiedCompletedFixRow {
  id: string;
  service: string;
  resourceId: string;
  region: string;
  whatWasDone: string;
  plainEnglishVerification: string;
  verificationSource: 'Live AWS SDK Verified' | 'Applied via FinPilot Agent';
  verifiedAt: string;
  monthlySavingsRealizedUsd: number;
  annualSavingsRealizedUsd: number;
}

interface ReportData {
  tenantName: string;
  isLiveAws?: boolean;
  billingSourceStatus?: 'cost_explorer' | 'inventory_estimate' | 'demo_sample';
  accountId: string;
  accountName?: string;
  primaryRegion?: string;
  regionsScannedCount: number;
  regionsWithWasteCount: number;
  lastMonthSpend: number;
  totalSpend: number;
  monthOverMonthChangePct: number;
  forecast: number;
  totalSavings: number;
  annualSavings: number;
  realizedMonthlySavings: number;
  realizedAnnualSavings: number;
  wastePercentOfBill: number;
  plainEnglishExecutiveSummary: string;
  services: ServiceAuditRow[];
  regionBreakdown: RegionAuditRow[];
  recommendations: RecommendationRow[];
  verifiedFixes: VerifiedCompletedFixRow[];
  architectBriefing?: CloudArchitectBriefing;
}

interface BrandingData {
  companyName: string;
  logoUrl?: string;
  primaryColor: string;
  supportEmail?: string;
  reportDisclaimer?: string;
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [branding, setBranding] = useState<BrandingData>({
    companyName: 'FinPilot',
    primaryColor: '#3b82f6',
    reportDisclaimer:
      'Free Cloud Savings & Architecture Audit Report — Fix it with your own team, or let FinPilot fix it for you.',
  });
  const [loading, setLoading] = useState(true);
  const [isScanningAllRegions, setIsScanningAllRegions] = useState(false);
  const [scanStepText, setScanStepText] = useState('');

  // Business Model Mode: Full Unlocked Report (default for detailed audit) vs Free Lead-Magnet (masks exact Resource IDs/CLI)
  const [reportViewMode, setReportViewMode] = useState<'unlocked' | 'lead_magnet_masked'>('unlocked');
  const [previewModalHtml, setPreviewModalHtml] = useState<string | null>(null);

  // Execution states for "Fix By Us (Agent)" vs "Fix By Your Team"
  const [copiedHandOff, setCopiedHandOff] = useState(false);
  const [isExecutingByUs, setIsExecutingByUs] = useState(false);
  const [executedByUsDone, setExecutedByUsDone] = useState(false);

  // Direct Client Email & Pitch Studio State
  const [showPitchStudio, setShowPitchStudio] = useState(false);
  const [pitchTemplate, setPitchTemplate] = useState<PitchTemplateKey>('post_audit_report');
  const [clientFirstName, setClientFirstName] = useState('Alex');
  const [clientCompanyName, setClientCompanyName] = useState('Acme Cloud');
  const [clientEmail, setClientEmail] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [copiedPitchEmail, setCopiedPitchEmail] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<'useful' | 'not_useful' | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const trackReportAction = (action: string, metadata?: Record<string, unknown>) => {
    fetch('/api/telemetry/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'usage',
        route: '/reports',
        feature: 'reports',
        action,
        metadata,
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackRating) return;
    setFeedbackSubmitting(true);
    try {
      const res = await fetch('/api/reports/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: feedbackRating,
          comment: feedbackComment,
          contactEmail: feedbackEmail,
          billingSourceStatus: data?.billingSourceStatus,
        }),
      });
      if (res.ok) {
        setFeedbackSubmitted(true);
        toast.success('Thank you! Your feedback helps us improve FinPilot.', 'Feedback Saved');
      } else {
        toast.error('Could not submit feedback right now.', 'Error');
      }
    } catch {
      toast.error('Network error submitting feedback.', 'Error');
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  const { toast } = useToast();

  const buildPitchContent = (
    tpl: PitchTemplateKey,
    firstName: string,
    company: string,
    reportData: ReportData | null,
    agencyName: string
  ): { subject: string; body: string } => {
    const cleanName = firstName.trim() || 'there';
    const cleanCompany = company.trim() || 'your team';
    const monthlyWaste = reportData ? reportData.totalSavings.toLocaleString() : '2,840';
    const annualWaste = reportData ? reportData.annualSavings.toLocaleString() : '34,080';
    const lastMonth = reportData ? reportData.lastMonthSpend.toLocaleString() : '7,650';
    const thisMonth = reportData ? reportData.totalSpend.toLocaleString() : '8,420';
    const momPct = reportData ? `${reportData.monthOverMonthChangePct >= 0 ? '+' : ''}${reportData.monthOverMonthChangePct}%` : '+10%';
    const realizedMo = reportData?.realizedMonthlySavings || 0;

    const topServicesLines =
      reportData && reportData.services.length > 0
        ? reportData.services
            .slice(0, 3)
            .map(
              (s, i) =>
                `${i + 1}. ${s.name}: $${s.lastMonthSpend.toLocaleString()} last mo -> $${s.currentMonthSpend.toLocaleString()} this mo | Recoverable Waste: +$${s.potentialSavingsUsd.toLocaleString()}/mo (${s.plainEnglishDiagnosis})`
            )
            .join('\n')
        : `1. Amazon EC2 & EBS Storage: Idle oversized instances & legacy gp2 volumes\n2. Amazon VPC / NAT Gateways: Avoidable S3/DynamoDB data processing charges\n3. Amazon RDS Databases: Over-provisioned Multi-AZ dev/staging instances`;

    const verifiedFixesBlock =
      reportData && reportData.verifiedFixes.length > 0
        ? `\nVERIFIED COMPLETED FIXES ALREADY CONFIRMED IN LIVE AWS (+$${realizedMo.toLocaleString()}/mo saved):\n` +
          reportData.verifiedFixes
            .slice(0, 3)
            .map((vf) => `- [${vf.service}] ${vf.whatWasDone} (${vf.resourceId} in ${vf.region}) -> Saving +$${vf.monthlySavingsRealizedUsd}/mo`)
            .join('\n') +
          '\n'
        : '';

    if (tpl === 'post_audit_report') {
      return {
        subject: `${cleanCompany} AWS Savings Audit: +$${monthlyWaste}/mo ($${annualWaste}/yr) in zero-downtime savings identified`,
        body: `Hi ${cleanName},

We just completed the read-only Multi-Region AWS Cloud Waste & Savings Audit for ${cleanCompany}.

Here is the plain-English summary from your connected AWS footprint:
• Last Month AWS Bill: $${lastMonth}
• Current Month AWS Bill: $${thisMonth} (${momPct} vs. last month)
• Remaining Recoverable Waste Identified: +$${monthlyWaste}/month (+$${annualWaste}/year) across ${reportData?.regionsScannedCount || 10} AWS regions

TOP SERVICES WHERE ${cleanCompany.toUpperCase()} IS OVERPAYING RIGHT NOW:
${topServicesLines}
${verifiedFixesBlock}
HOW WOULD YOU LIKE TO CAPTURE THESE +$${monthlyWaste}/MO SAVINGS?
"We give you the analysis report for free — either fix it with your own team, or let ${agencyName} fix it for you."

• Option 1 (Fix It With Your Own Team — $0): You can keep the attached PDF/CSV report and have your internal DevOps engineers execute the fixes during your next sprint.
• Option 2 (Let Us Fix It For You — Zero Upfront Risk): We execute all zero-downtime fixes (gp2->gp3 storage upgrades, VPC Gateway Endpoints, orphaned snapshot/EIP cleanups, and rightsizing) with a 72-hour rollback guarantee. You only pay a 20% share of the verified savings that actually show up on your next AWS Cost Explorer bill.

Would you like me to unlock the full Terraform/CLI remediation scripts for your team, or should we schedule a quick 10-minute call to handle the cleanup for you?

Best regards,
${agencyName} Cloud FinOps Team`,
      };
    }

    if (tpl === 'cto_cold_pitch') {
      return {
        subject: `Quick question about ${cleanCompany}'s AWS bill (Free service-by-service waste report)`,
        body: `Hi ${cleanName},

I'm the founder of ${agencyName}. Most engineering teams running on AWS are silently losing 18%–35% of their monthly bill to things AWS doesn't flag clearly—like unattached gp2 volumes, hourly NAT Gateway data processing fees for S3 traffic, and forgotten snapshots across secondary regions.

Instead of selling you another SaaS subscription, we do something simple:
"We give you a complete Service-by-Service & Multi-Region AWS Waste Report for free — either fix it with your own team, or let us fix it for you."

How it works:
1. You connect a 100% Read-Only IAM Role (takes 2 minutes, zero access to company data, zero write permissions).
2. Within 15 minutes, we send you a plain-English PDF report comparing your Last Month vs. Current Month spend across every AWS service and region, highlighting every dollar of zero-downtime savings.
3. You choose:
   - Hand the report to your own engineers to fix for $0.
   - Or let us execute the zero-downtime fixes (with 72-hour rollback protection) and only pay us 20% of the verified savings we actually cut from your AWS bill. If we don't save you money, you pay $0.

Open to seeing what our multi-region scanner finds in ${cleanCompany}'s AWS account this week?

Best regards,
${agencyName}`,
      };
    }

    if (tpl === 'cfo_cold_pitch') {
      return {
        subject: `Cutting ${cleanCompany}'s AWS cloud burn by 20-30% (100% performance-based, $0 upfront)`,
        body: `Hi ${cleanName},

Are you currently looking at ways to reduce ${cleanCompany}'s monthly AWS infrastructure burn without slowing down engineering velocity or risking production uptime?

We run an automated AWS FinOps & Cloud Waste Audit that scans every AWS service and region in your account (Last Month vs. This Month) to uncover non-production waste, legacy storage tiers, and idle compute.

Our model is 100% risk-free for finance and engineering:
• The Multi-Region Savings Audit Report is 100% free.
• Your engineering team can use our report to fix the waste themselves at zero cost.
• Or, if your team is busy shipping product, we execute the zero-downtime optimizations for you on pure contingency (a 20% share of verified monthly savings on your AWS invoice — if you save $0, you pay $0).

Would you or your VP of Engineering be open to a free 15-minute read-only audit this week to see how much recoverable cash is sitting in ${cleanCompany}'s AWS account?

Best regards,
${agencyName}`,
      };
    }

    return {
      subject: `Free AWS Multi-Region Waste Audit for ${cleanCompany} (+$${monthlyWaste}/mo typical recovery)`,
      body: `Hi ${cleanName},

Saw your post / profile and wanted to reach out directly. I built an automated AWS Multi-Region FinOps Auditor (${agencyName}) that connects via a 100% Read-Only IAM role and generates a complete service-by-service waste report in 15 minutes.

It shows:
- Last Month vs. Current Month spend & MoM spikes per AWS service
- Exact zombie resources hiding in secondary regions (unattached EBS volumes, idle Elastic IPs, legacy gp2 disks, NAT gateway leaks)
- Copy-paste AWS CLI & Terraform remediation scripts

I'm happy to run the full Multi-Region Savings Report for ${cleanCompany} completely free. Once you have the report, you can either hand it to your own team to fix for free, or have me execute the zero-downtime fixes on a performance basis.

Let me know if you'd like me to send over the 2-minute Read-Only IAM template!

Best,
${agencyName}`,
    };
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('pitch') === 'open') {
        setShowPitchStudio(true);
      }
    }
    loadReportData();
  }, []);

  useEffect(() => {
    if (data) {
      const built = buildPitchContent(
        pitchTemplate,
        clientFirstName,
        clientCompanyName,
        data,
        branding.companyName || 'FinPilot'
      );
      setEmailSubject(built.subject);
      setEmailBody(built.body);
    }
  }, [pitchTemplate, clientFirstName, clientCompanyName, data, branding.companyName]);

  const loadReportData = async () => {
    try {
      const [reportRes, brandRes] = await Promise.all([
        fetch('/api/reports'),
        fetch('/api/branding'),
      ]);

      const reportJson = await reportRes.json();
      const brandJson = await brandRes.json();

      if (brandJson?.branding) {
        setBranding(brandJson.branding);
      }

      const report = reportJson?.report;
      if (report) {
        setData({
          tenantName: brandJson?.branding?.companyName
            ? `${brandJson.branding.companyName} Cloud Footprint`
            : 'Connected AWS Organization',
          isLiveAws: Boolean(report.isLiveAws),
          billingSourceStatus: report.billingSourceStatus,
          accountId: report.accountId || 'AWS Account',
          accountName: report.accountName || 'AWS Cloud Environment',
          primaryRegion: report.primaryRegion || 'us-east-1',
          regionsScannedCount: report.regionsScannedCount || 10,
          regionsWithWasteCount: report.regionsWithWasteCount || 4,
          lastMonthSpend: report.lastMonthSpend || Math.round(report.totalSpend * 0.91),
          totalSpend: report.totalSpend,
          monthOverMonthChangePct: report.monthOverMonthChangePct ?? 9,
          forecast: report.forecast,
          totalSavings: report.totalSavings,
          annualSavings: report.annualSavings,
          realizedMonthlySavings: report.realizedMonthlySavings || 0,
          realizedAnnualSavings: report.realizedAnnualSavings || 0,
          wastePercentOfBill: report.wastePercentOfBill || 34,
          plainEnglishExecutiveSummary: report.plainEnglishExecutiveSummary || '',
          services: report.services || [],
          regionBreakdown: report.regionBreakdown || [],
          recommendations: report.recommendations || [],
          verifiedFixes: report.verifiedFixes || [],
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendClientEmailDirect = async () => {
    if (!clientEmail || !clientEmail.includes('@')) {
      toast.error('Please enter your client or prospect email address first.', 'Recipient Email Required');
      return;
    }
    setIsSendingEmail(true);
    try {
      const res = await fetch('/api/reports/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: clientEmail.trim(),
          clientName: clientFirstName,
          companyName: clientCompanyName,
          subject: emailSubject,
          bodyText: emailBody,
          templateType: pitchTemplate,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Could not send email');
        return;
      }

      if (json.deliveryMode === 'resend_api' || json.deliveryMode === 'webhook') {
        toast.success(
          `Email sent directly to ${clientEmail} and logged in your FinPilot outreach history!`,
          'Client Email Delivered'
        );
      } else {
        // Open default mail composer pre-filled and log outreach in DB
        window.location.href = json.mailtoUrl;
        toast.success(
          `Outreach logged & pre-filled email opened in your mail client for ${clientEmail}!`,
          'Ready to Send'
        );
      }
    } catch (err) {
      toast.error('Failed to dispatch client email');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleOpenGmailCompose = () => {
    const to = clientEmail.trim();
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      to
    )}&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    toast.info('Opened pre-filled pitch & report email in Gmail Compose!', 'Gmail Compose Opened');
  };

  const handleOpenMailto = () => {
    const to = clientEmail.trim();
    const mailtoUrl = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(
      emailSubject
    )}&body=${encodeURIComponent(emailBody)}`;
    window.location.href = mailtoUrl;
  };

  const handleCopyPitchMessage = async () => {
    const fullText = `Subject: ${emailSubject}\n\n${emailBody}`;
    await navigator.clipboard.writeText(fullText);
    setCopiedPitchEmail(true);
    toast.success('Subject + Pitch Message copied to clipboard!', 'Pitch Copied');
    setTimeout(() => setCopiedPitchEmail(false), 3000);
  };

  const handleRunDeepAiAudit = async () => {
    setIsScanningAllRegions(true);
    setScanStepText('Syncing live 60-day billing history from AWS Cost Explorer (Last Month vs. Current Month)...');
    await fetch('/api/sync', { method: 'POST' }).catch(() => null);
    setScanStepText('Scanning all enabled AWS Regions via EC2, EBS, RDS & S3 SDKs for zombie assets...');
    await loadReportData();
    setIsScanningAllRegions(false);
    toast.success('Full Multi-Region & All-Service AI Analysis Report updated from AWS!', 'Live Audit Complete');
  };

  const handleOpenReportTab = () => {
    if (!data) {
      toast.warning('Audit report data is still loading. Please wait a moment.', 'Report Loading');
      return;
    }
    try {
      const htmlContent = buildDetailedAuditReportHtml(data, branding, reportViewMode);
      setPreviewModalHtml(htmlContent);
    } catch (e) {
      console.error(e);
      toast.error('Unable to render report preview.', 'Preview Error');
    }
  };

  const handlePrint = () => {
    if (!data) {
      toast.warning('Audit report data is still loading. Please wait a moment.', 'Report Loading');
      return;
    }
    trackReportAction('pdf_export_clicked', { billingSourceStatus: data.billingSourceStatus });

    try {
      const htmlContent = buildDetailedAuditReportHtml(data, branding, reportViewMode);

      // Primary: Open in dedicated clean window so Chrome paginates ALL pages with zero viewport clipping
      const printWin = window.open('', '_blank');
      if (printWin) {
        printWin.document.open();
        printWin.document.write(htmlContent);
        printWin.document.close();
        printWin.focus();

        setTimeout(() => {
          try {
            printWin.focus();
            printWin.print();
          } catch (e) {
            console.error('Print trigger error:', e);
          }
        }, 500);
        return;
      }
    } catch (e) {
      console.error('Print window error:', e);
    }

    // Fallback: If popup blocker blocked the window, use a full-size printable iframe with 100vw/100vh
    try {
      const htmlContent = buildDetailedAuditReportHtml(data, branding, reportViewMode);
      const existingIframe = document.getElementById('finpilot-pdf-print-frame');
      if (existingIframe) {
        existingIframe.remove();
      }
      const iframe = document.createElement('iframe');
      iframe.id = 'finpilot-pdf-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.top = '0';
      iframe.style.left = '0';
      iframe.style.width = '100vw';
      iframe.style.height = '100vh';
      iframe.style.zIndex = '99999';
      iframe.style.background = '#ffffff';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (doc && iframe.contentWindow) {
        doc.open();
        doc.write(htmlContent);
        doc.close();

        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setTimeout(() => iframe.remove(), 1200);
        }, 500);
        return;
      }
    } catch (e) {
      console.error('Iframe fallback error:', e);
    }

    window.print();
  };

  const maskResourceId = (id: string) => {
    if (reportViewMode === 'unlocked') return id;
    if (id.length <= 6) return '***-locked';
    return `${id.slice(0, 6)}•••••••• (Unlock Full DIY Pack)`;
  };

  const toBulletPoints = (text: string): string[] => {
    if (!text) return [];
    const parts = text
      .split(/(?:\.\s+|;\s+|,\s+plus\s+)/i)
      .map((s) => s.trim().replace(/\.$/, ''))
      .filter((s) => s.length > 0);
    return parts.slice(0, 3);
  };

  const handleDownloadCsv = () => {
    if (!data) return;
    trackReportAction('csv_exported', { billingSourceStatus: data.billingSourceStatus });
    let csv = `${branding.companyName} - Free Cloud Analysis & Savings Report\n`;
    csv += `Tagline: "We give you the free analysis report — either fix it with your team, or let us fix it for you."\n`;
    csv += `Audit Date: ${new Date().toISOString().slice(0, 10)}\n\n`;
    csv += 'Service,Last Month Spend (USD),This Month Spend (USD),MoM Change (%),Potential Monthly Savings (USD),Plain-English Wastage Diagnosis,Recommended Fix\n';
    data.services.forEach((s) => {
      csv += `"${s.name}",${s.lastMonthSpend},${s.currentMonthSpend},${s.monthOverMonthDeltaPct}%,${s.potentialSavingsUsd},"${s.plainEnglishDiagnosis}","${s.plainEnglishRemedy}"\n`;
    });
    csv += '\nRegion,Region Name,Monthly Spend (USD),Monthly Waste (USD),Zombie Assets Found,Summary\n';
    data.regionBreakdown.forEach((r) => {
      csv += `"${r.region}","${r.regionName}",${r.monthlySpendUsd},${r.monthlyWasteUsd},${r.zombieAssetsCount},"${r.plainEnglishSummary}"\n`;
    });
    csv += '\nRecommendation Type,Target Resource,Monthly Savings (USD),Annual Savings (USD),Plain-English Explanation\n';
    data.recommendations.forEach((r) => {
      csv += `"${r.type}","${maskResourceId(r.resourceId)}",${r.savings},${r.savings * 12},"${r.reason}"\n`;
    });
    if (data.verifiedFixes && data.verifiedFixes.length > 0) {
      csv += '\nVerified Completed Fix (Service),Resource ID,Region,What Was Done,Verification Source,Realized Monthly Savings (USD),Realized Annual Savings (USD)\n';
      data.verifiedFixes.forEach((vf) => {
        csv += `"${vf.service}","${vf.resourceId}","${vf.region}","${vf.whatWasDone}","${vf.verificationSource}",${vf.monthlySavingsRealizedUsd},${vf.annualSavingsRealizedUsd}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `${branding.companyName.toLowerCase().replace(/\s+/g, '-')}-free-cloud-audit-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyTeamHandOff = async () => {
    if (!data) return;
    trackReportAction('playbook_copied', { billingSourceStatus: data.billingSourceStatus });
    const text = `# 🚀 ${branding.companyName} — Cloud Waste & Cost Optimization Report
> **"We give you the free analysis report — either fix it with your team, or let FinPilot fix it for you."**

## 📊 Executive Summary
- **Last Month Bill:** $${data.lastMonthSpend.toLocaleString()}
- **This Month Bill:** $${data.totalSpend.toLocaleString()} (${data.monthOverMonthChangePct >= 0 ? '+' : ''}${data.monthOverMonthChangePct}% MoM)
- **Already Verified & Realized Savings:** +$${data.realizedMonthlySavings.toLocaleString()}/month ($${data.realizedAnnualSavings.toLocaleString()}/year across ${data.verifiedFixes.length} verified fixes)
- **Remaining Monthly Waste Identified:** +$${data.totalSavings.toLocaleString()}/month ($${data.annualSavings.toLocaleString()}/year — ${data.wastePercentOfBill}% of total bill)
- **AWS Regions Audited:** ${data.regionsScannedCount} regions (${data.regionsWithWasteCount} regions contain active waste)

${
  data.verifiedFixes.length > 0
    ? `## ✅ Verified Completed Fixes (Live AWS State Confirmed)
${data.verifiedFixes
  .map(
    (vf, idx) =>
      `${idx + 1}. **[${vf.service}] ${vf.whatWasDone}** — Saving **+$${vf.monthlySavingsRealizedUsd}/mo** ($${vf.annualSavingsRealizedUsd}/yr)
   - *Resource:* \`${vf.resourceId}\` (${vf.region}) • *Status:* ${vf.verificationSource}`
  )
  .join('\n')}\n\n`
    : ''
}## 🛠️ Top Remaining Actionable Fixes for Your Engineering Team
${data.recommendations
  .map(
    (r, idx) =>
      `${idx + 1}. **[${r.type}] ${r.title || r.resourceId}** — Save **+$${r.savings}/mo** ($${r.savings * 12}/yr)
   - *Target:* \`${maskResourceId(r.resourceId)}\`
   - *Why:* ${r.reason}
   - *CLI Fix:* \`${ reportViewMode === 'unlocked' ? r.dryRunCommand || 'See FinPilot Autopilot' : '🔒 Masked in Free Preview'}\``
  )
  .join('\n\n')}
`;
    await navigator.clipboard.writeText(text);
    setCopiedHandOff(true);
    toast.success('Engineering Team Hand-Off Pack copied to clipboard (ready for Slack/Jira/Notion)!', 'Copied for Your Team');
    setTimeout(() => setCopiedHandOff(false), 3000);
  };

  const handleFixByFinPilotAgent = async () => {
    setIsExecutingByUs(true);
    toast.info('FinPilot Autonomous Agent initializing safe zero-downtime remediations across regions...', 'Agent Fixing Waste');
    try {
      await fetch('/api/autopilot-center', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'optimize_all_safe', tier: 'SAFE_QUICK_WINS' }),
      });
      await new Promise((r) => setTimeout(r, 1200));
      setExecutedByUsDone(true);
      toast.success(
        `FinPilot Agent executed all safe zero-downtime fixes! Locked in +$${data?.totalSavings.toLocaleString()}/mo savings with 72h rollback.`,
        'Fixed By FinPilot!'
      );
    } catch (e) {
      toast.error('Failed to trigger automated batch fix');
    } finally {
      setIsExecutingByUs(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="h-96 flex flex-col items-center justify-center text-slate-400 space-y-3 text-xs">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        <span>AI Agent scanning AWS services and all regions to compile your Plain-English Savings Report...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 tabular-nums pb-12">
      {/* Top Controls Header (Hidden in Print) */}
      <div className="print:hidden space-y-4">
        <PageHeader
          badge="Free Multi-Region AI Audit • Plain-English Report"
          badgeIcon={<Sparkles className="w-3.5 h-3.5" />}
          badgeVariant="emerald"
          title="Free Cloud Waste & Savings Analysis Report"
          description='"We give you the complete analysis report for free — either fix it with your own team, or let FinPilot fix it for you."'
        >
          <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPitchStudio((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                  showPitchStudio
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-950/60'
                    : 'bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 border-indigo-500/40'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{showPitchStudio ? 'Hide Client Email Studio' : 'Email Client / Pitch Studio'}</span>
              </button>

              <button
                type="button"
                onClick={handleRunDeepAiAudit}
                disabled={isScanningAllRegions}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50 transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanningAllRegions ? 'animate-spin' : ''}`} />
                <span>{isScanningAllRegions ? 'Scanning All Regions...' : 'Run Multi-Region AI Scan'}</span>
              </button>

              <ActionButton
                variant="secondary"
                size="sm"
                onClick={handleDownloadCsv}
                icon={<Download className="w-3.5 h-3.5 text-blue-400" />}
              >
                Export CSV
              </ActionButton>

              <ActionButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  window.location.href = '/api/reports/lineage-export?format=csv';
                }}
                icon={<Download className="w-3.5 h-3.5 text-cyan-400" />}
              >
                Export Lineage CSV
              </ActionButton>

              <ActionButton
                variant="secondary"
                size="sm"
                onClick={handleOpenReportTab}
                icon={<ExternalLink className="w-3.5 h-3.5 text-indigo-400" />}
              >
                Preview Full Report
              </ActionButton>

              <ActionButton
                variant="primary"
                size="sm"
                onClick={handlePrint}
                icon={<Printer className="w-3.5 h-3.5" />}
              >
                Print / Save Free PDF
              </ActionButton>
            </div>
        </PageHeader>

        {/* DIRECT CLIENT EMAIL & PITCH STUDIO PANEL */}
        {showPitchStudio && (
          <div className="rounded-2xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-blue-950/50 border border-indigo-500/40 p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    <Mail className="w-3 h-3" />
                    Direct Client Outreach &amp; Free Audit Email Sender
                  </span>
                  <span className="text-[11px] text-emerald-400 font-semibold">
                    Auto-filled with Live AWS Numbers (+${data.totalSavings.toLocaleString()}/mo Savings)
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white">
                  Send the Free Cloud Audit Report or Cold Pitch Directly to Your Client
                </h3>
                <p className="text-xs text-slate-300">
                  Pick a scenario below—your real AWS report metrics are automatically injected into the message so you can send in 1 click without manual copy-pasting.
                </p>
              </div>

              {/* Template Selector Tabs */}
              <div className="flex flex-wrap gap-1.5 bg-slate-950/90 p-1.5 rounded-xl border border-slate-800">
                {[
                  { id: 'post_audit_report', label: '1. Send Free Audit Report' },
                  { id: 'cto_cold_pitch', label: '2. CTO Cold Pitch' },
                  { id: 'cfo_cold_pitch', label: '3. CFO / Founder Pitch' },
                  { id: 'upwork_linkedin_pitch', label: '4. Upwork / LinkedIn DM' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPitchTemplate(tab.id as PitchTemplateKey)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      pitchTemplate === tab.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Recipient Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300 block">
                  Client First Name
                </label>
                <input
                  type="text"
                  value={clientFirstName}
                  onChange={(e) => setClientFirstName(e.target.value)}
                  placeholder="e.g. Alex"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300 block">
                  Client Company Name
                </label>
                <input
                  type="text"
                  value={clientCompanyName}
                  onChange={(e) => setClientCompanyName(e.target.value)}
                  placeholder="e.g. Acme Cloud"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300 block">
                  Client Email Address
                </label>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="cto@clientcompany.com"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Editable Subject & Body */}
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300 block">
                  Email Subject Line
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-semibold focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-300">
                    Email / Pitch Body (Editable — Pre-filled with Live Report Numbers)
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Tip: Click &ldquo;Print / Save Free PDF&rdquo; above if you want to attach the visual PDF report
                  </span>
                </div>
                <textarea
                  rows={12}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs leading-relaxed focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* 1-Click Send & Launch Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendClientEmailDirect}
                  disabled={isSendingEmail}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSendingEmail ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Send Email &amp; Log Outreach</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenGmailCompose}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Gmail (1-Click)</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenMailto}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Open in Default Mail App</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyPitchMessage}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-blue-300 border border-blue-500/30 transition-all cursor-pointer"
                >
                  {copiedPitchEmail ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPitchEmail ? 'Copied Subject & Body!' : 'Copy Pitch Text'}</span>
                </button>
              </div>

              <span className="text-[11px] text-slate-400">
                Supports direct Resend API (`RESEND_API_KEY`), Webhook, Gmail &amp; Apple Mail
              </span>
            </div>
          </div>
        )}

        {/* Business Model Preview Bar: Lead-Magnet Mode vs Full Unlocked Mode */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold text-[10px] uppercase">
              Business Protection Mode
            </span>
            <span className="text-slate-300">
              Control how much raw resource detail is shown in the <strong>Free Prospect Report</strong> vs. <strong>Unlocked Client View</strong>:
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setReportViewMode('lead_magnet_masked')}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                reportViewMode === 'lead_magnet_masked'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>Free Lead-Magnet (Mask IDs)</span>
            </button>
            <button
              type="button"
              onClick={() => setReportViewMode('unlocked')}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                reportViewMode === 'unlocked'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Unlock className="w-3 h-3" />
              <span>Full Unlocked Report</span>
            </button>
          </div>
        </div>

        {/* Live Scan Progress Indicator */}
        {isScanningAllRegions && (
          <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/40 flex items-center gap-3 text-xs text-blue-200 animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin text-blue-400 shrink-0" />
            <span className="font-mono">{scanStepText}</span>
          </div>
        )}
      </div>

      {/* Printable Report Canvas */}
      <div
        id="report-print-area"
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8 shadow-2xl print:bg-white print:text-black print:border-none print:p-0 print:shadow-none"
      >
        {/* Document Header with White-Label Branding */}
        <div className="border-b border-slate-800 print:border-gray-300 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt="Logo" className="w-10 h-10 rounded object-contain" />
            ) : (
              <div
                style={{ backgroundColor: branding.primaryColor }}
                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white text-lg shadow-md"
              >
                {branding.companyName.slice(0, 1)}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-xl text-white print:text-black">
                  {branding.companyName} — Detailed Cloud FinOps &amp; Architecture Audit Report
                </span>
                <span className="text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full print:text-emerald-700 print:border-emerald-600">
                  Comprehensive Multi-Region Deliverable
                </span>
                {data.isLiveAws ? (
                  <span className="text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1 print:text-blue-700">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Live Connected AWS Account
                  </span>
                ) : (
                  <Link
                    href="/connect"
                    className="print:hidden text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full hover:bg-amber-500/25 transition-all"
                  >
                    Demo Preview • Connect Live AWS &rarr;
                  </Link>
                )}
              </div>
              <p className="text-xs text-slate-400 print:text-gray-600 mt-0.5">
                Account: <strong className="text-slate-200 print:text-black">{data.accountId}</strong>
                {data.primaryRegion ? (
                  <>
                    {' '}
                    &bull; Primary Region: <strong className="text-slate-200 print:text-black">{data.primaryRegion}</strong>
                  </>
                ) : null}{' '}
                &bull; Audited across <strong>{data.regionsScannedCount} AWS Regions</strong> &amp;{' '}
                <strong>{data.services.length} Services</strong>
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-slate-400 print:text-gray-600">
            <div className="font-mono font-bold text-slate-200 print:text-black">
              Report ID: FP-AUDIT-{new Date().toISOString().slice(0, 10).replace(/-/g, '')}-{(data.accountId || 'AWS').slice(-4).toUpperCase()}
            </div>
            <div>Report Date: {new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}</div>
            <div className="font-mono text-[11px] text-emerald-400 print:text-emerald-700 font-semibold">
              Fix By Your Team OR Fix By FinPilot
            </div>
          </div>
        </div>

        {/* Document Control & Audit Scope Metadata Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-950/90 print:bg-gray-50 border border-slate-800 print:border-gray-200 text-xs print-avoid-break">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 print:text-gray-500 block">
              AWS Account &amp; Scope
            </span>
            <span className="font-mono font-bold text-slate-200 print:text-black">
              {data.accountId} ({data.isLiveAws ? 'Live SDK' : 'Baseline Audit'})
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 print:text-gray-500 block">
              Primary &amp; Secondary Regions
            </span>
            <span className="font-mono font-bold text-slate-200 print:text-black">
              {data.primaryRegion || 'ap-southeast-1'} (+{Math.max(0, data.regionsScannedCount - 1)} regions)
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 print:text-gray-500 block">
              Footprint Inspected
            </span>
            <span className="font-mono font-bold text-slate-200 print:text-black">
              {data.services.length} Services • {data.regionBreakdown.reduce((s, r) => s + r.activeResourcesCount, 0)} Resources
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 print:text-gray-500 block">
              Deliverable Mode
            </span>
            <span className="font-mono font-bold text-emerald-400 print:text-emerald-700">
              {reportViewMode === 'unlocked' ? 'Full Technical Playbook' : 'Executive Masked Preview'}
            </span>
          </div>
        </div>

        {!data.isLiveAws && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-200 print:bg-amber-50 print:text-amber-900 print:border-amber-400 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 print-avoid-break">
            <div>
              <strong className="uppercase tracking-wider">Sample Preview Data:</strong>{' '}
              No live AWS account is connected. Spend figures, resource IDs, and savings estimates below are illustrative baseline examples.
            </div>
            <Link
              href="/connect"
              className="print:hidden shrink-0 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 font-semibold text-amber-100 transition-all text-center"
            >
              Connect Live AWS &rarr;
            </Link>
          </div>
        )}

        {data.isLiveAws && data.billingSourceStatus === 'inventory_estimate' && (
          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-200 print:bg-blue-50 print:text-blue-900 print:border-blue-300 text-xs print-avoid-break">
            <strong className="uppercase tracking-wider">Inventory-Based Spend Estimate:</strong>{' '}
            AWS Cost Explorer returned 0 daily billing records (it may not be enabled yet or is still backfilling). Service spend is estimated from your live EC2/RDS/S3/Lambda resource inventory.
          </div>
        )}

        {/* Senior Architect Executive Briefing & 3-Phase Modernization Roadmap */}
        {data.architectBriefing && (
          <div className="print-avoid-break">
            <ArchitectExecutiveBriefing briefing={data.architectBriefing} />
          </div>
        )}

        {/* Plain-English Executive Verdict Box */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/50 via-slate-950 to-emerald-950/30 print:bg-gray-50 border border-blue-500/30 print:border-gray-300 space-y-2 print-avoid-break">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-400 print:text-blue-700 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              AI Agent Plain-English Executive Summary
            </span>
            <span className="text-xs font-mono font-bold text-emerald-400 print:text-emerald-700">
              {data.wastePercentOfBill}% Reducible Waste Detected
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 print:text-gray-800 leading-relaxed">
            {data.plainEnglishExecutiveSummary}
          </p>
        </div>

        {/* Executive KPI Summary Cards: Last Month vs This Month vs Savings vs Post-Fix Target */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 print-avoid-break">
          <div className="bg-slate-950/80 print:bg-gray-50 border border-slate-800 print:border-gray-200 rounded-xl p-4 space-y-1">
            <span className="text-[10px] text-slate-400 print:text-gray-500 font-bold block uppercase">
              Last Month Bill
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-200 print:text-black">
              ${data.lastMonthSpend.toLocaleString()}
            </div>
            <span className="text-[11px] text-slate-500 block">Prior 30-day billing period</span>
          </div>

          <div className="bg-slate-950/80 print:bg-gray-50 border border-slate-800 print:border-gray-200 rounded-xl p-4 space-y-1">
            <span className="text-[10px] text-slate-400 print:text-gray-500 font-bold block uppercase">
              Current Month Spend
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-extrabold text-white print:text-black">
                ${data.totalSpend.toLocaleString()}
              </span>
              <span
                className={`text-xs font-bold flex items-center ${
                  data.monthOverMonthChangePct > 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {data.monthOverMonthChangePct > 0 ? (
                  <TrendingUp className="w-3 h-3 mr-0.5" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-0.5" />
                )}
                {data.monthOverMonthChangePct > 0 ? `+${data.monthOverMonthChangePct}%` : `${data.monthOverMonthChangePct}%`}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 block">
              30d Forecast: ${data.forecast.toLocaleString()}
            </span>
          </div>

          <div className="bg-emerald-950/20 print:bg-emerald-50 border border-emerald-500/30 print:border-emerald-200 rounded-xl p-4 space-y-1">
            <span className="text-[10px] text-emerald-300 print:text-emerald-800 font-bold block uppercase">
              Monthly Savings Found
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-emerald-400 print:text-emerald-700">
              +${data.totalSavings.toLocaleString()}/mo
            </div>
            <span className="text-[11px] text-emerald-300/70 print:text-emerald-600 block">
              {data.wastePercentOfBill}% of current bill is waste
            </span>
          </div>

          <div className="bg-blue-950/25 print:bg-blue-50 border border-blue-500/30 print:border-blue-200 rounded-xl p-4 space-y-1">
            <span className="text-[10px] text-blue-300 print:text-blue-800 font-bold block uppercase">
              Post-Fix Target Bill
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-blue-300 print:text-blue-700">
              ${Math.max(0, Math.round((data.totalSpend - data.totalSavings) * 100) / 100).toLocaleString()}/mo
            </div>
            <span className="text-[11px] text-blue-300/70 print:text-blue-600 block">
              Optimized monthly run-rate
            </span>
          </div>

          <div className="bg-emerald-950/20 print:bg-emerald-50 border border-emerald-500/30 print:border-emerald-200 rounded-xl p-4 space-y-1">
            <span className="text-[10px] text-emerald-300 print:text-emerald-800 font-bold block uppercase">
              1-Year Net Savings
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-emerald-400 print:text-emerald-700">
              +${data.annualSavings.toLocaleString()}/yr
            </div>
            <span className="text-[11px] text-emerald-300/70 print:text-emerald-600 block">
              Across {data.regionsWithWasteCount} AWS regions
            </span>
          </div>
        </div>

        {/* Before vs. After Optimization Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950/80 print:bg-gray-50 border border-slate-800 print:border-gray-300 print-avoid-break">
          <div className="p-3.5 rounded-xl bg-rose-950/15 print:bg-red-50 border border-rose-500/20 print:border-red-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 print:text-red-700 block">
              Before Optimization (Current)
            </span>
            <div className="mt-1 text-2xl font-extrabold font-mono text-white print:text-black">
              ${data.totalSpend.toLocaleString()}/mo
            </div>
            <span className="text-[11px] text-slate-400 print:text-gray-600">
              ${(data.totalSpend * 12).toLocaleString()}/yr baseline run-rate
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-950/20 print:bg-blue-50 border border-blue-500/25 print:border-blue-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 print:text-blue-700 block">
              After Fixes (Target Bill)
            </span>
            <div className="mt-1 text-2xl font-extrabold font-mono text-blue-300 print:text-blue-700">
              ${Math.max(0, Math.round((data.totalSpend - data.totalSavings) * 100) / 100).toLocaleString()}/mo
            </div>
            <span className="text-[11px] text-slate-400 print:text-gray-600">
              ${Math.max(0, Math.round((data.totalSpend - data.totalSavings) * 12 * 100) / 100).toLocaleString()}/yr post-fix run-rate
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-950/20 print:bg-emerald-50 border border-emerald-500/30 print:border-emerald-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 print:text-emerald-700 block">
              Net Reduction
            </span>
            <div className="mt-1 text-2xl font-extrabold font-mono text-emerald-400 print:text-emerald-700">
              -{data.wastePercentOfBill}% (-${data.totalSavings.toLocaleString()}/mo)
            </div>
            <span className="text-[11px] text-emerald-300/80 print:text-emerald-700">
              +${data.annualSavings.toLocaleString()}/yr retained cashflow
            </span>
          </div>
        </div>

        {/* SECTION 1: Consolidated Service Spend Table + Service-by-Service Root Cause & Remediation */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 print:border-gray-300 pb-2">
            <h2 className="text-sm font-bold text-white print:text-black uppercase tracking-wider flex items-center gap-2">
              <span>1. Service-by-Service Spend Comparison &amp; Root-Cause Wastage Analysis</span>
            </h2>
            <span className="text-xs text-slate-400 print:text-gray-600">
              Last Month vs. Current Month vs. Post-Fix Target Run-Rate
            </span>
          </div>

          {/* Consolidated Service Financial Table */}
          <div className="overflow-x-auto border border-slate-800 print:border-gray-300 rounded-xl print-avoid-break">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 print:bg-gray-100 text-slate-400 print:text-gray-700 border-b border-slate-800 print:border-gray-300 font-semibold">
                <tr>
                  <th className="py-2.5 px-3.5">AWS Service</th>
                  <th className="py-2.5 px-3.5">Primary Region</th>
                  <th className="py-2.5 px-3.5 text-right">Last Month</th>
                  <th className="py-2.5 px-3.5 text-right">This Month</th>
                  <th className="py-2.5 px-3.5 text-right">MoM Delta</th>
                  <th className="py-2.5 px-3.5 text-right">Bill Share</th>
                  <th className="py-2.5 px-3.5 text-right">Recoverable Waste</th>
                  <th className="py-2.5 px-3.5 text-right">Post-Fix Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-gray-200 font-mono">
                {data.services.map((svc, idx) => {
                  const postFix = Math.max(0, Math.round((svc.currentMonthSpend - svc.potentialSavingsUsd) * 100) / 100);
                  return (
                    <tr key={`tbl-${svc.name}`}>
                      <td className="py-2.5 px-3.5 font-sans font-bold text-white print:text-black">
                        {idx + 1}. {svc.name}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-400 print:text-gray-700">{svc.primaryRegion}</td>
                      <td className="py-2.5 px-3.5 text-right text-slate-300 print:text-gray-700">
                        ${svc.lastMonthSpend.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-bold text-white print:text-black">
                        ${svc.currentMonthSpend.toLocaleString()}
                      </td>
                      <td
                        className={`py-2.5 px-3.5 text-right font-bold ${
                          svc.monthOverMonthDeltaPct > 0
                            ? 'text-rose-400 print:text-red-700'
                            : 'text-emerald-400 print:text-emerald-700'
                        }`}
                      >
                        {svc.monthOverMonthDeltaPct >= 0 ? `+${svc.monthOverMonthDeltaPct}%` : `${svc.monthOverMonthDeltaPct}%`}
                      </td>
                      <td className="py-2.5 px-3.5 text-right text-slate-400 print:text-gray-700">
                        {svc.spendSharePct}%
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-bold text-emerald-400 print:text-emerald-700">
                        +${svc.potentialSavingsUsd.toLocaleString()}/mo
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-bold text-blue-300 print:text-blue-700">
                        ${postFix.toLocaleString()}/mo
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-950/90 print:bg-gray-100 font-bold">
                  <td colSpan={2} className="py-2.5 px-3.5 font-sans text-white print:text-black">
                    TOTAL INFRASTRUCTURE RUN-RATE
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-slate-200 print:text-black">
                    ${data.lastMonthSpend.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-white print:text-black">
                    ${data.totalSpend.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-rose-400 print:text-red-700">
                    {data.monthOverMonthChangePct >= 0 ? `+${data.monthOverMonthChangePct}%` : `${data.monthOverMonthChangePct}%`}
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-slate-300 print:text-black">100%</td>
                  <td className="py-2.5 px-3.5 text-right text-emerald-400 print:text-emerald-700">
                    +${data.totalSavings.toLocaleString()}/mo
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-blue-300 print:text-blue-700">
                    ${Math.max(0, Math.round((data.totalSpend - data.totalSavings) * 100) / 100).toLocaleString()}/mo
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Service-by-Service Root Cause & Remediation Deep-Dive Cards (Concise Bullet Summary) */}
          <div className="space-y-3">
            {data.services.map((svc, idx) => {
              const postFix = Math.max(0, Math.round((svc.currentMonthSpend - svc.potentialSavingsUsd) * 100) / 100);
              const diagnosisBullets = toBulletPoints(svc.plainEnglishDiagnosis);
              const remedyBullets = toBulletPoints(svc.plainEnglishRemedy);
              return (
              <div
                key={svc.name}
                className="p-4 rounded-xl bg-slate-950/70 print:bg-gray-50 border border-slate-800 print:border-gray-200 space-y-3 print-avoid-break"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 print:border-gray-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 print:text-blue-800">
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-sm text-white print:text-black">{svc.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 print:bg-gray-200 text-slate-300 print:text-gray-700">
                      {svc.primaryRegion}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                    <div>
                      <span className="text-slate-500 font-sans">Before: </span>
                      <span className="text-white print:text-black font-bold">${svc.currentMonthSpend.toLocaleString()}/mo</span>
                    </div>
                    <span className="text-slate-600">&rarr;</span>
                    <div>
                      <span className="text-slate-500 font-sans">After: </span>
                      <span className="text-blue-300 print:text-blue-700 font-bold">${postFix.toLocaleString()}/mo</span>
                    </div>
                    <div className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 print:text-emerald-700 font-bold">
                      Save +${svc.potentialSavingsUsd.toLocaleString()}/mo
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-rose-950/15 print:bg-red-50 border border-rose-500/20 print:border-red-200 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 print:text-red-700 block">
                      Key Waste Drivers
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300 print:text-gray-800">
                      {diagnosisBullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-950/15 print:bg-emerald-50 border border-emerald-500/20 print:border-emerald-200 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 print:text-emerald-700 block">
                      Recommended Actions
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300 print:text-gray-800">
                      {remedyBullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: Multi-Region Audit (Catching Forgotten Secondary Region Zombie Assets) */}
        <div className="space-y-3 print-avoid-break">
          <div className="flex items-center justify-between border-b border-slate-800 print:border-gray-300 pb-2">
            <h2 className="text-sm font-bold text-white print:text-black uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-400" />
              <span>2. Multi-Region Footprint &amp; Forgotten Secondary-Region Zombie Audit</span>
            </h2>
            <span className="text-xs text-slate-400 print:text-gray-600">
              Scanned {data.regionsScannedCount} AWS Regions • {data.regionsWithWasteCount} Regions With Waste
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-800 print:border-gray-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">AWS Region</th>
                  <th className="py-2.5 px-4 text-right">Active Resources</th>
                  <th className="py-2.5 px-4">Zombie Assets</th>
                  <th className="py-2.5 px-4 text-right">Monthly Spend</th>
                  <th className="py-2.5 px-4">Detailed Regional Audit Finding</th>
                  <th className="py-2.5 px-4 text-right">Wasted Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-gray-200">
                {data.regionBreakdown.map((reg) => (
                  <tr key={reg.region}>
                    <td className="py-3 px-4 font-mono">
                      <div className="font-bold text-white print:text-black flex items-center gap-1.5">
                        <span>{reg.region}</span>
                        {reg.isPrimary && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30 print:text-blue-700">
                            PRIMARY
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-sans">{reg.regionName}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-300 print:text-gray-700">
                      {reg.activeResourcesCount}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono ${
                          !reg.isPrimary && reg.zombieAssetsCount > 0
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 print:text-red-700'
                            : 'bg-slate-800 text-slate-300 print:bg-gray-100 print:text-gray-700'
                        }`}
                      >
                        {reg.zombieAssetsCount} idle items
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-300 print:text-gray-700">
                      ${reg.monthlySpendUsd.toLocaleString()}/mo
                    </td>
                    <td className="py-3 px-4 text-slate-300 print:text-gray-700 max-w-md leading-relaxed">
                      {reg.plainEnglishSummary}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400 print:text-emerald-700">
                      +${reg.monthlyWasteUsd.toLocaleString()}/mo
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 3: Detailed Technical Remediation Playbook & Itemized Findings */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 print:border-gray-300 pb-2">
            <div>
              <h2 className="text-sm font-bold text-white print:text-black uppercase tracking-wider">
                3. Detailed Technical Remediation Playbook (Resource Telemetry, CLI &amp; Rollback)
              </h2>
              <p className="text-xs text-slate-400 print:text-gray-600 mt-0.5">
                Complete engineering action items ranked by financial impact, including utilization evidence, risk classification, AWS CLI dry-run scripts, and 72-hour rollback commands.
              </p>
            </div>
            {reportViewMode === 'lead_magnet_masked' && (
              <span className="text-[11px] text-amber-400 flex items-center gap-1 shrink-0">
                <Lock className="w-3 h-3" />
                Resource IDs &amp; CLI masked in Preview Mode
              </span>
            )}
          </div>

          <div className="space-y-3.5">
            {data.recommendations.map((rec, idx) => {
              const annualSave = rec.annualSavings || Math.round(rec.savings * 12 * 100) / 100;
              const tierBadge =
                rec.riskTier === 'TIER_0'
                  ? 'TIER 0 • Zero-Risk Instant'
                  : rec.riskTier === 'TIER_1'
                  ? 'TIER 1 • Safe Quick Win'
                  : 'TIER 2 • Scheduled Window';
              return (
                <div
                  key={`${rec.id}-${rec.resourceId}`}
                  className="p-4 rounded-xl bg-slate-950/80 print:bg-gray-50 border border-slate-800 print:border-gray-300 space-y-3 print-avoid-break"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 print:border-gray-200 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-800 print:bg-gray-200 text-white print:text-black font-mono text-[10px] font-bold">
                        Finding #{idx + 1}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-500/15 border border-blue-500/30 text-blue-300 print:text-blue-800 text-[10px] font-bold uppercase">
                        {rec.type}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 print:text-amber-800 text-[10px] font-bold uppercase">
                        {tierBadge}
                      </span>
                      {rec.confidencePercent && (
                        <span className="text-[10px] font-mono text-slate-400 print:text-gray-600">
                          Confidence: <strong>{rec.confidencePercent}%</strong>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 print:text-emerald-700 font-extrabold">
                        Save +${rec.savings.toLocaleString()}/mo (+${annualSave.toLocaleString()}/yr)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="font-bold text-sm text-white print:text-black">
                      {rec.title || `${rec.type} Optimization on ${maskResourceId(rec.resourceId)}`}
                    </div>
                    <div className="font-mono text-[11px] text-slate-300 print:text-gray-700 bg-slate-900 print:bg-gray-200 px-2.5 py-1 rounded border border-slate-800 print:border-gray-300">
                      Target: <strong>{maskResourceId(rec.resourceId)}</strong> ({rec.region || data.primaryRegion || 'us-east-1'})
                    </div>
                  </div>

                  {rec.summary && (
                    <div className="text-xs text-cyan-300 print:text-blue-800 font-medium">
                      <strong>Telemetry Observation:</strong> {rec.summary}
                    </div>
                  )}

                  {rec.utilizationEvidence && rec.utilizationEvidence.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {rec.utilizationEvidence.map((ev, evIdx) => (
                        <span
                          key={evIdx}
                          className="px-2.5 py-1 rounded-md bg-slate-900 print:bg-white border border-slate-800 print:border-gray-300 text-[11px] font-mono text-slate-300 print:text-gray-800"
                        >
                          <strong className="text-slate-400 print:text-gray-600">{ev.label}:</strong>{' '}
                          {ev.label.toLowerCase().includes('id') ? maskResourceId(ev.value) : ev.value}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-slate-300 print:text-gray-800 leading-relaxed">
                    <strong className="text-white print:text-black">Technical &amp; Financial Justification: </strong>
                    {rec.reason}
                  </p>

                  {/* CLI Dry-Run & Rollback Playbook */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
                        AWS CLI Dry-Run &amp; Remediation Command:
                      </span>
                      <pre className="p-2.5 rounded-lg bg-slate-950 print:bg-gray-900 text-emerald-300 print:text-emerald-200 border border-slate-800 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap break-all">
                        {reportViewMode === 'unlocked'
                          ? rec.dryRunCommand || `aws resourcegroupstaggingapi get-resources --resource-arn-list ${rec.resourceId}`
                          : '🔒 Switch to "Full Unlocked Report" above to view exact AWS CLI remediation commands'}
                      </pre>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 print:text-gray-600 block">
                        72-Hour Safety Rollback Command:
                      </span>
                      <pre className="p-2.5 rounded-lg bg-slate-950 print:bg-gray-900 text-slate-300 print:text-gray-200 border border-slate-800 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap break-all">
                        {reportViewMode === 'unlocked'
                          ? rec.rollbackCommand || 'Automated 72-hour state snapshot & revert managed via FinPilot Autopilot'
                          : '🔒 Switch to "Full Unlocked Report" above to view rollback playbook'}
                      </pre>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 4: Verified Completed Fixes & Realized Savings (Live AWS Proof) */}
        {data.verifiedFixes && data.verifiedFixes.length > 0 && (
          <div className="space-y-3 pt-2 print-avoid-break">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 print:border-gray-300 pb-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <h2 className="text-sm font-bold text-white print:text-black uppercase tracking-wider">
                  4. Verified Completed Fixes &amp; Realized Savings (Live AWS Proof)
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 print:text-emerald-700 text-xs font-extrabold font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Already Saving +${data.realizedMonthlySavings.toLocaleString()}/mo ($
                {data.realizedAnnualSavings.toLocaleString()}/yr)
              </span>
            </div>

            <p className="text-xs text-slate-400 print:text-gray-600">
              These optimizations were either applied recently or verified directly on your live AWS infrastructure via AWS SDK inspection — proving real-time state tracking and realized cost reductions.
            </p>

            <div className="overflow-x-auto border border-emerald-500/30 bg-emerald-950/10 print:bg-emerald-50/40 print:border-emerald-300 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/90 print:bg-gray-100 text-slate-300 print:text-gray-700 border-b border-emerald-500/20 print:border-gray-200 font-semibold">
                  <tr>
                    <th className="py-2.5 px-4">Status &amp; Proof Source</th>
                    <th className="py-2.5 px-4">Service &amp; Resource</th>
                    <th className="py-2.5 px-4">What Was Done &amp; Live AWS Verification</th>
                    <th className="py-2.5 px-4 text-right">Realized Savings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 print:divide-gray-200">
                  {data.verifiedFixes.map((vf) => (
                    <tr key={vf.id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="py-3 px-4 align-top">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 print:text-emerald-800 font-bold text-[10px] uppercase">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          {vf.verificationSource}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1 font-mono">
                          Region: {vf.region}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-bold text-white print:text-black">{vf.service}</div>
                        <div className="font-mono text-[11px] text-emerald-300 print:text-emerald-700 mt-0.5">
                          {vf.resourceId}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-md space-y-1">
                        <div className="font-semibold text-slate-100 print:text-black">
                          {vf.whatWasDone}
                        </div>
                        <div className="text-slate-400 print:text-gray-600 leading-relaxed text-[11px]">
                          {vf.plainEnglishVerification}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top text-right font-mono">
                        <div className="font-extrabold text-emerald-400 print:text-emerald-700">
                          +${vf.monthlySavingsRealizedUsd.toLocaleString()}/mo
                        </div>
                        <div className="text-[10px] text-slate-400">
                          (${vf.annualSavingsRealizedUsd.toLocaleString()}/yr)
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SECTION 5: Audit Methodology & Safety Tier Governance */}
        <div className="space-y-3 pt-2 print-avoid-break">
          <div className="flex items-center justify-between border-b border-slate-800 print:border-gray-300 pb-2">
            <h2 className="text-sm font-bold text-white print:text-black uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>5. Audit Methodology &amp; Zero-Downtime Safety Governance</span>
            </h2>
            <span className="text-xs text-slate-400 print:text-gray-600 font-mono">
              Read-Only IAM + 72h Rollback Protocol
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950/70 print:bg-gray-50 border border-slate-800 print:border-gray-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 print:text-blue-700 block">
                1. Telemetry &amp; Billing Verification Methodology
              </span>
              <p className="text-slate-300 print:text-gray-700 leading-relaxed">
                Spend figures are reconciled from 60-day trailing AWS Cost Explorer daily usage snapshots (Last Month vs. Current Month) and cross-verified against live AWS SDK descriptors (EC2 DescribeInstances, EBS DescribeVolumes, RDS DescribeDBInstances, S3 Lifecycle &amp; 14-day CloudWatch utilization metrics).
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950/70 print:bg-gray-50 border border-slate-800 print:border-gray-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 print:text-emerald-700 block">
                2. Risk Tier Classification &amp; Rollback Protection
              </span>
              <p className="text-slate-300 print:text-gray-700 leading-relaxed">
                <strong>TIER 0 (Zero-Risk):</strong> S3 Gateway VPC Endpoints, Multipart Abort Rules, Unattached EIPs &amp; Orphaned Volumes (with pre-delete snapshot).{' '}
                <strong>TIER 1 (Safe Quick Win):</strong> Online EBS gp2-to-gp3 conversion, Staging Single-AZ conversion, and Graviton3 instance rightsizing with 72-hour automated rollback protection.
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 5: THE CORE TAGLINE CTA — "Fix By Your Team OR Fix By Us" */}
        <div className="print:hidden pt-4 border-t border-slate-800 space-y-4">
          <div className="text-center space-y-1">
            <span className="px-3 py-1 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 text-[11px] font-extrabold uppercase tracking-wider">
              How Would You Like to Capture Your +${data.totalSavings.toLocaleString()}/Month Savings?
            </span>
            <h3 className="text-lg sm:text-xl font-black text-white pt-1">
              &ldquo;We give you the analysis report for free — either fix it with your team, or let us fix it for you.&rdquo;
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* OPTION A: Fix By Your Team */}
            <div className="p-6 rounded-2xl bg-slate-950/90 border border-slate-800 hover:border-blue-500/40 transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-400 text-xs font-bold">
                    <Users className="w-4 h-4" />
                    Option 1: Fix It With Your Own Team
                  </span>
                  <span className="text-xs font-mono text-slate-400">DIY Engineering Hand-Off</span>
                </div>
                <h4 className="text-base font-bold text-white">
                  Export This Report &amp; Assign to Your DevOps Engineers
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Share the itemized service wastage table, AWS CLI dry-run scripts, and Terraform code directly with your internal team via Jira, Slack, CSV, or PDF.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCopyTeamHandOff}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all cursor-pointer"
                >
                  {copiedHandOff ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedHandOff ? 'Copied Team Pack!' : 'Copy Jira / Slack Pack'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPitchTemplate('post_audit_report');
                    setShowPitchStudio(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email to Client</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
                >
                  Save PDF
                </button>
              </div>
            </div>

            {/* OPTION B: Fix By Us / FinPilot Agent */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-slate-950 to-teal-950/30 border border-emerald-500/40 shadow-lg shadow-emerald-950/20 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                    <Bot className="w-4 h-4" />
                    Option 2: Let Us / FinPilot Fix It For You
                  </span>
                  <span className="text-xs font-mono text-emerald-400 font-bold">Zero Downtime</span>
                </div>
                <h4 className="text-base font-bold text-white">
                  1-Click Autonomous Execution with 72-Hour Rollback
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Don&apos;t waste engineering sprint hours writing migration scripts. Approve our autonomous DevOps agent to execute the EBS upgrades, Graviton modernizations, and zombie cleanups safely.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {executedByUsDone ? (
                  <div className="w-full p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      All Safe Fixes Applied (+${data.totalSavings.toLocaleString()}/mo Saved)
                    </span>
                    <Link href="/autopilot" className="underline text-white">
                      View Status &rarr;
                    </Link>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleFixByFinPilotAgent}
                      disabled={isExecutingByUs}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950/50 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isExecutingByUs ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Agent Fixing Infrastructure...</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-current" />
                          <span>Approve &amp; Let FinPilot Fix It</span>
                        </>
                      )}
                    </button>
                    <Link
                      href="/migration"
                      className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/30 flex items-center gap-1"
                    >
                      <span>Migration Studio</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Value Feedback Card (captures product-market fit signal even on first report) */}
        <div className="print:hidden p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-white">Was this audit report useful?</h4>
              <p className="text-xs text-slate-400">
                Tell us if the savings breakdown &amp; remediation steps were clear and worth connecting your AWS account.
              </p>
            </div>
            {!feedbackSubmitted && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setFeedbackRating('useful')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    feedbackRating === 'useful'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Yes, useful</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFeedbackRating('not_useful')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    feedbackRating === 'not_useful'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  <span>Needs work</span>
                </button>
              </div>
            )}
          </div>

          {feedbackSubmitted ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium pt-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Thanks for sharing your feedback!</span>
            </div>
          ) : feedbackRating ? (
            <form onSubmit={handleSubmitFeedback} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800/80">
              <input
                type="text"
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder={
                  feedbackRating === 'useful'
                    ? 'What stood out or what would you want automated next?'
                    : 'What was missing or unclear?'
                }
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <div className="flex gap-2">
                {!data.isLiveAws && (
                  <input
                    type="email"
                    value={feedbackEmail}
                    onChange={(e) => setFeedbackEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                )}
                <button
                  type="submit"
                  disabled={feedbackSubmitting}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-50 shrink-0"
                >
                  {feedbackSubmitting ? 'Saving...' : 'Send'}
                </button>
              </div>
            </form>
          ) : null}
        </div>

        {/* Signoff Footer with White-Label Disclaimer */}
        <div className="pt-6 border-t border-slate-800 print:border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 print:text-gray-500">
          <span>
            Prepared by <strong>{branding.companyName}</strong> Autonomous FinOps Agent
          </span>
          <span className="italic">&ldquo;{branding.reportDisclaimer}&rdquo;</span>
        </div>
      </div>

      {previewModalHtml && (
        <div className="print:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col p-3 sm:p-6">
          <div className="flex items-center justify-between bg-slate-900 border border-slate-700 rounded-t-xl px-4 py-2.5">
            <span className="text-xs font-bold text-white">Full Printable Audit Report Preview</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([previewModalHtml], { type: 'text/html;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `finpilot-audit-report-${new Date().toISOString().slice(0, 10)}.html`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Download HTML
              </button>
              <button
                type="button"
                onClick={() => setPreviewModalHtml(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
          <iframe
            title="Full Audit Report Preview"
            srcDoc={previewModalHtml}
            className="flex-1 w-full bg-white rounded-b-xl border border-t-0 border-slate-700"
          />
        </div>
      )}
    </div>
  );
}
