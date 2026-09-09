'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Printer,
  TrendingDown,
  ShieldCheck,
  Zap,
  Building,
  Calendar,
  Layers,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ActionButton } from '@/components/ActionButton';

interface ReportData {
  tenantName: string;
  totalSpend: number;
  forecast: number;
  totalSavings: number;
  annualSavings: number;
  services: Array<{ name: string; spend: number; percent: number; isEstimated?: boolean }>;
  recommendations: Array<{
    type: string;
    resourceId: string;
    savings: number;
    reason: string;
  }>;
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
    reportDisclaimer: 'Confidential FinOps & DevOps Audit Report prepared for client infrastructure.',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReportData() {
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
            tenantName: brandJson?.branding?.companyName ? `${brandJson.branding.companyName} Client Account` : 'Primary Cloud Organization',
            totalSpend: report.totalSpend,
            forecast: report.forecast,
            totalSavings: report.totalSavings,
            annualSavings: report.annualSavings,
            services: report.services,
            recommendations: report.recommendations,
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadReportData();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    if (!data) return;
    let csv = `${branding.companyName} Executive FinOps Audit Report\n`;
    csv += `Audit Date: ${new Date().toISOString().slice(0, 10)}\n\n`;
    csv += 'Service,30-Day Spend (USD),Spend Share (%)\n';
    data.services.forEach((s) => {
      csv += `"${s.name}",${s.spend},${s.percent}%\n`;
    });
    csv += '\nRecommendation Type,Target Resource,Monthly Savings (USD),Description\n';
    data.recommendations.forEach((r) => {
      csv += `"${r.type}","${r.resourceId}",${r.savings},"${r.reason}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${branding.companyName.toLowerCase().replace(/\s+/g, '-')}-finops-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading || !data) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-500 space-x-2 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        <span>Generating executive FinOps audit report...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 tabular-nums">
      {/* Action Header (Hidden in Print) */}
      <div className="print:hidden">
        <PageHeader
          badge="Executive Briefing & Client Export"
          badgeIcon={<FileText className="w-3.5 h-3.5" />}
          badgeVariant="blue"
          title="Executive FinOps Audit Report"
          description="White-labeled, audit-ready PDF and CSV summary formatted for clients and stakeholders."
          rightWidget={
            <div className="flex items-center space-x-2">
              <ActionButton
                variant="secondary"
                size="sm"
                onClick={handleDownloadCsv}
                icon={<Download className="w-3.5 h-3.5 text-blue-400" />}
              >
                Download CSV
              </ActionButton>

              <ActionButton
                variant="primary"
                size="sm"
                onClick={handlePrint}
                icon={<Printer className="w-3.5 h-3.5" />}
              >
                Print / Save as PDF
              </ActionButton>
            </div>
          }
        />
      </div>

      {/* Printable Report Canvas */}
      <div id="report-print-area" className="bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-10 space-y-8 shadow-xl print:bg-white print:text-black print:border-none print:p-0 print:shadow-none">
        {/* Document Header with White-Label Branding */}
        <div className="border-b border-slate-800 print:border-gray-200 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt="Logo" className="w-9 h-9 rounded object-contain" />
            ) : (
              <div
                style={{ backgroundColor: branding.primaryColor }}
                className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-base shadow-md"
              >
                {branding.companyName.slice(0, 1)}
              </div>
            )}
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl text-white print:text-black">
                  {branding.companyName}
                </span>
                <span
                  style={{ borderColor: branding.primaryColor, color: branding.primaryColor }}
                  className="text-xs font-bold border px-2 py-0.5 rounded-full print:text-blue-600 print:border-blue-600"
                >
                  FinOps Executive Brief
                </span>
              </div>
              <p className="text-xs text-slate-400 print:text-gray-500 mt-0.5">
                Target Infrastructure: {data.tenantName} {branding.supportEmail && `\u2022 Contact: ${branding.supportEmail}`}
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-slate-400 print:text-gray-500">
            <div>Generated: {new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}</div>
            <div className="font-mono text-[11px]">Audit Cycle: 30-Day Trailing</div>
          </div>
        </div>

        {/* Executive KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-950/70 print:bg-gray-50 border border-slate-800 print:border-gray-200 rounded-xl p-4 space-y-1">
            <span className="text-[11px] text-slate-400 print:text-gray-500 font-semibold block uppercase">
              30-Day Spend
            </span>
            <div className="text-2xl font-extrabold text-white print:text-black">
              ${data.totalSpend.toLocaleString()}
            </div>
          </div>

          <div className="bg-slate-950/70 print:bg-gray-50 border border-slate-800 print:border-gray-200 rounded-xl p-4 space-y-1">
            <span className="text-[11px] text-slate-400 print:text-gray-500 font-semibold block uppercase">
              Month-End Run Rate
            </span>
            <div className="text-2xl font-extrabold text-white print:text-black">
              ${data.forecast.toLocaleString()}
            </div>
          </div>

          <div className="bg-slate-950/70 print:bg-gray-50 border border-slate-800 print:border-gray-200 rounded-xl p-4 space-y-1">
            <span className="text-[11px] text-slate-400 print:text-gray-500 font-semibold block uppercase">
              Monthly Savings
            </span>
            <div className="text-2xl font-extrabold text-emerald-400 print:text-emerald-600">
              ${data.totalSavings.toLocaleString()}
            </div>
          </div>

          <div className="bg-slate-950/70 print:bg-gray-50 border border-slate-800 print:border-gray-200 rounded-xl p-4 space-y-1">
            <span className="text-[11px] text-slate-400 print:text-gray-500 font-semibold block uppercase">
              Projected ROI (1-Yr)
            </span>
            <div className="text-2xl font-extrabold text-emerald-400 print:text-emerald-600">
              ${data.annualSavings.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Breakdown Section: Spend by Core AWS Service */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-white print:text-black uppercase tracking-wider">
            1. Cloud Spend Distribution by Service
          </h2>
          <div className="overflow-x-auto border border-slate-800 print:border-gray-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Service Category</th>
                  <th className="py-2.5 px-4">Historical 30-Day Cost</th>
                  <th className="py-2.5 px-4 text-right">Spend Allocation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-gray-200 font-mono">
                {data.services.map((svc) => (
                  <tr key={svc.name}>
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-200 print:text-gray-800 flex items-center gap-2">
                      <span>{svc.name}</span>
                      {svc.isEstimated && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-sans font-normal">
                          estimated
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300 print:text-gray-700">
                      ${svc.spend.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-200 print:text-gray-800">
                      {svc.percent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recommendations Section */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-white print:text-black uppercase tracking-wider">
            2. High-Impact DevOps & Architectural Optimizations
          </h2>
          <div className="overflow-x-auto border border-slate-800 print:border-gray-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 print:bg-gray-100 text-slate-400 print:text-gray-600 border-b border-slate-800 print:border-gray-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Resource Target</th>
                  <th className="py-2.5 px-4">Technical Optimization Rationale</th>
                  <th className="py-2.5 px-4 text-right">Monthly Net Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-gray-200">
                {data.recommendations.map((rec) => (
                  <tr key={rec.resourceId}>
                    <td className="py-2.5 px-4 font-bold text-blue-400 print:text-blue-700">
                      {rec.type}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-300 print:text-gray-700">
                      {rec.resourceId}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300 print:text-gray-700 max-w-sm leading-relaxed">
                      {rec.reason}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-400 print:text-emerald-700">
                      +${rec.savings}/mo
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signoff Footer with White-Label Disclaimer */}
        <div className="pt-6 border-t border-slate-800 print:border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 print:text-gray-500">
          <span>Prepared by <strong>{branding.companyName}</strong> Cloud FinOps Practice</span>
          <span className="italic">&ldquo;{branding.reportDisclaimer}&rdquo;</span>
        </div>
      </div>
    </div>
  );
}
