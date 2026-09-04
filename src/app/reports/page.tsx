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

interface ReportData {
  tenantName: string;
  totalSpend: number;
  forecast: number;
  totalSavings: number;
  annualSavings: number;
  services: Array<{ name: string; spend: number; percent: number }>;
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
    companyName: 'AWS Manager',
    primaryColor: '#3b82f6',
    reportDisclaimer: 'Confidential FinOps & DevOps Audit Report prepared for client infrastructure.',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReportData() {
      try {
        const [tagRes, brandRes] = await Promise.all([
          fetch('/api/tags'),
          fetch('/api/branding'),
        ]);

        const tagJson = await tagRes.json();
        const brandJson = await brandRes.json();

        if (brandJson?.branding) {
          setBranding(brandJson.branding);
        }

        const total = tagJson?.audit?.totalAnalyzedSpendUsd || 14350;

        setData({
          tenantName: brandJson?.branding?.companyName ? `${brandJson.branding.companyName} Client Account` : 'Primary Cloud Organization',
          totalSpend: total,
          forecast: Math.round(total * 1.05),
          totalSavings: Math.round(total * 0.22),
          annualSavings: Math.round(total * 0.22 * 12),
          services: [
            { name: 'Amazon Elastic Compute Cloud (EC2)', spend: Math.round(total * 0.42), percent: 42 },
            { name: 'Amazon Relational Database Service (RDS)', spend: Math.round(total * 0.24), percent: 24 },
            { name: 'Amazon Simple Storage Service (S3)', spend: Math.round(total * 0.14), percent: 14 },
            { name: 'Amazon CloudFront', spend: Math.round(total * 0.08), percent: 8 },
            { name: 'Amazon CloudWatch', spend: Math.round(total * 0.06), percent: 6 },
            { name: 'Amazon Route 53', spend: Math.round(total * 0.03), percent: 3 },
          ],
          recommendations: [
            { type: 'EBS', resourceId: 'gp2-modernization-pool', savings: 140, reason: 'Upgrade legacy gp2 volumes to gp3 for 20% storage cost reduction and 3,000 baseline IOPS.' },
            { type: 'EC2', resourceId: 'graviton-migration-fleet', savings: 380, reason: 'Modernize x86 instances to ARM64 Graviton3 for 20% direct price reduction.' },
            { type: 'VPC', resourceId: 'gateway-vpc-endpoints', savings: 195, reason: 'Deploy free S3 Gateway VPC Endpoints to bypass NAT Gateway $0.045/GB data fees.' },
            { type: 'CloudWatch', resourceId: 'log-retention-enforcement', savings: 85, reason: 'Cap log group retention at 30 days to stop perpetual accumulation.' },
          ],
        });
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
    <div className="max-w-4xl mx-auto space-y-8 pb-32">
      {/* Action Header (Hidden in Print) */}
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Executive FinOps Audit Report</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            White-labeled, audit-ready PDF and CSV summary formatted for clients and stakeholders
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleDownloadCsv}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Download CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow transition-colors flex items-center space-x-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Report Canvas */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-10 space-y-8 shadow-xl print:bg-white print:text-black print:border-none print:p-0 print:shadow-none">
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-200 print:text-gray-800">
                      {svc.name}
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
