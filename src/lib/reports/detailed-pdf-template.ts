export interface DetailedPdfServiceRow {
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

export interface DetailedPdfRegionRow {
  region: string;
  regionName: string;
  isPrimary: boolean;
  activeResourcesCount: number;
  zombieAssetsCount: number;
  monthlySpendUsd: number;
  monthlyWasteUsd: number;
  plainEnglishSummary: string;
}

export interface DetailedPdfRecommendationRow {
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
  performanceImpact?: string;
  procedureSteps?: string[];
  pros?: string[];
  consAndCaveats?: string[];
  referenceLinks?: Array<{ label: string; url: string }>;
  utilizationEvidence?: Array<{
    label: string;
    value: string;
  }>;
  dryRunCommand?: string;
  rollbackCommand?: string;
}

export interface DetailedPdfVerifiedFixRow {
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

export interface DetailedPdfReportData {
  tenantName: string;
  isLiveAws?: boolean;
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
  services: DetailedPdfServiceRow[];
  regionBreakdown: DetailedPdfRegionRow[];
  recommendations: DetailedPdfRecommendationRow[];
  verifiedFixes: DetailedPdfVerifiedFixRow[];
}

export interface DetailedPdfBranding {
  companyName: string;
  logoUrl?: string;
  primaryColor: string;
  supportEmail?: string;
  reportDisclaimer?: string;
}

function escapeHtml(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function toBulletListHtml(text: string | undefined | null): string {
  if (!text) return '';
  const items = String(text)
    .split(/(?:\.\s+|;\s+|,\s+plus\s+)/i)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter((s) => s.length > 0)
    .slice(0, 3);
  return `<ul style="margin:4px 0 0 16px;padding:0;line-height:1.45;">${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('')}</ul>`;
}

export function buildDetailedAuditReportHtml(
  data: DetailedPdfReportData,
  branding: DetailedPdfBranding,
  reportViewMode: 'unlocked' | 'lead_magnet_masked'
): string {
  const maskId = (id: string) => {
    if (reportViewMode === 'unlocked') return id;
    if (id.length <= 6) return '***-locked';
    return `${id.slice(0, 6)}•••••••• (Masked in Preview)`;
  };

  const reportDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const reportId = `FP-AUDIT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${(data.accountId || 'AWS').slice(-4).toUpperCase()}`;
  const optimizedMonthlyRunRate = Math.max(0, Math.round((data.totalSpend - data.totalSavings) * 100) / 100);
  const optimizedAnnualRunRate = Math.max(0, Math.round((data.totalSpend * 12 - data.annualSavings) * 100) / 100);
  const currentAnnualRunRate = Math.round(data.totalSpend * 12 * 100) / 100;
  const totalZombies = data.regionBreakdown.reduce((sum, r) => sum + r.zombieAssetsCount, 0);
  const totalActiveResources = data.regionBreakdown.reduce((sum, r) => sum + r.activeResourcesCount, 0);

  const brandColor = branding.primaryColor || '#2563eb';

  const servicesTableRows = data.services
    .map((svc, idx) => {
      const postFixSpend = Math.max(0, Math.round((svc.currentMonthSpend - svc.potentialSavingsUsd) * 100) / 100);
      const momPrefix = svc.monthOverMonthDeltaPct >= 0 ? '+' : '';
      const momClass = svc.monthOverMonthDeltaPct > 0 ? 'text-red' : 'text-green';
      return `
        <tr>
          <td class="font-bold">${idx + 1}. ${escapeHtml(svc.name)}</td>
          <td class="mono">${escapeHtml(svc.primaryRegion)}</td>
          <td class="num">$${svc.lastMonthSpend.toLocaleString()}</td>
          <td class="num font-bold">$${svc.currentMonthSpend.toLocaleString()}</td>
          <td class="num ${momClass}">${momPrefix}${svc.monthOverMonthDeltaPct}%</td>
          <td class="num">${svc.spendSharePct}%</td>
          <td class="num text-green font-bold">+$${svc.potentialSavingsUsd.toLocaleString()}/mo</td>
          <td class="num font-bold">$${postFixSpend.toLocaleString()}/mo</td>
        </tr>
      `;
    })
    .join('');

  const servicesDeepDiveCards = data.services
    .map((svc, idx) => {
      const postFixSpend = Math.max(0, Math.round((svc.currentMonthSpend - svc.potentialSavingsUsd) * 100) / 100);
      return `
        <div class="finding-card avoid-break">
          <div class="finding-header">
            <div>
              <span class="badge badge-blue">Service #${idx + 1}</span>
              <strong class="finding-title">${escapeHtml(svc.name)}</strong>
              <span class="mono-pill">${escapeHtml(svc.primaryRegion)}</span>
            </div>
            <div class="finding-metrics">
              <span>Before: <strong>$${svc.currentMonthSpend.toLocaleString()}/mo</strong></span>
              <span>After: <strong>$${postFixSpend.toLocaleString()}/mo</strong></span>
              <span class="badge badge-green">Save: +$${svc.potentialSavingsUsd.toLocaleString()}/mo</span>
            </div>
          </div>
          <div class="two-col">
            <div class="col-box box-red">
              <div class="box-label text-red">KEY WASTE DRIVERS</div>
              ${toBulletListHtml(svc.plainEnglishDiagnosis)}
            </div>
            <div class="col-box box-green">
              <div class="box-label text-green">RECOMMENDED ACTIONS</div>
              ${toBulletListHtml(svc.plainEnglishRemedy)}
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  const regionRows = data.regionBreakdown
    .map((reg) => {
      return `
        <tr>
          <td>
            <div class="font-bold mono">${escapeHtml(reg.region)} ${reg.isPrimary ? '<span class="badge badge-blue">PRIMARY</span>' : ''}</div>
            <div class="subtext">${escapeHtml(reg.regionName)}</div>
          </td>
          <td class="num mono">${reg.activeResourcesCount}</td>
          <td class="num mono ${reg.zombieAssetsCount > 0 ? 'text-red font-bold' : ''}">${reg.zombieAssetsCount} idle</td>
          <td class="num mono">$${reg.monthlySpendUsd.toLocaleString()}/mo</td>
          <td class="num mono text-green font-bold">+$${reg.monthlyWasteUsd.toLocaleString()}/mo</td>
          <td>${escapeHtml(reg.plainEnglishSummary)}</td>
        </tr>
      `;
    })
    .join('');

  const recommendationPlaybookCards = data.recommendations
    .map((rec, idx) => {
      const annual = rec.annualSavings || Math.round(rec.savings * 12 * 100) / 100;
      const tierLabel =
        rec.riskTier === 'TIER_0'
          ? 'TIER 0 • Zero-Risk / Instant'
          : rec.riskTier === 'TIER_1'
          ? 'TIER 1 • Safe Quick Win (Zero Downtime)'
          : 'TIER 2 • Maintenance Window';
      const evidencePills =
        rec.utilizationEvidence && rec.utilizationEvidence.length > 0
          ? `<div class="evidence-row">
              ${rec.utilizationEvidence
                .map(
                  (ev) =>
                    `<span class="evidence-pill"><strong>${escapeHtml(ev.label)}:</strong> ${escapeHtml(
                      ev.label.toLowerCase().includes('id') ? maskId(ev.value) : ev.value
                    )}</span>`
                )
                .join('')}
            </div>`
          : '';

      const cliCmd =
        reportViewMode === 'unlocked'
          ? rec.dryRunCommand || `aws resourcegroupstaggingapi get-resources --resource-arn-list ${rec.resourceId}`
          : '🔒 Unlock Full Report Mode to view exact AWS CLI / Terraform remediation commands';

      const rollbackCmd =
        reportViewMode === 'unlocked' && rec.rollbackCommand
          ? `<div class="code-section">
               <div class="code-label">72-HOUR ROLLBACK &amp; SAFETY REVERT COMMAND:</div>
               <pre class="code-block">${escapeHtml(rec.rollbackCommand)}</pre>
             </div>`
          : '';

      const procedureHtml =
        rec.procedureSteps && rec.procedureSteps.length > 0
          ? `<div style="margin:6px 0;padding:6px 8px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;font-size:8.5px;">
               <div style="font-weight:800;color:#1e40af;text-transform:uppercase;margin-bottom:3px;">Step-by-Step DevOps Procedure:</div>
               <ol style="margin:0;padding-left:14px;color:#334155;">
                 ${rec.procedureSteps.map((s) => `<li>${escapeHtml(s.replace(/^\d+\.\s*/, ''))}</li>`).join('')}
               </ol>
             </div>`
          : '';

      const prosConsHtml =
        (rec.pros && rec.pros.length > 0) || (rec.consAndCaveats && rec.consAndCaveats.length > 0)
          ? `<div class="two-col" style="margin:6px 0;">
               ${
                 rec.pros && rec.pros.length > 0
                   ? `<div class="col-box box-green">
                        <div class="box-label text-green">PROS &amp; PERFORMANCE GAINS</div>
                        <ul style="margin:0;padding-left:12px;font-size:8.5px;color:#1e293b;">
                          ${rec.pros.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
                        </ul>
                      </div>`
                   : '<div></div>'
               }
               ${
                 rec.consAndCaveats && rec.consAndCaveats.length > 0
                   ? `<div class="col-box box-red">
                        <div class="box-label text-red">CAVEATS, CONS &amp; GUARDRAILS</div>
                        <ul style="margin:0;padding-left:12px;font-size:8.5px;color:#1e293b;">
                          ${rec.consAndCaveats.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
                        </ul>
                      </div>`
                   : '<div></div>'
               }
             </div>`
          : '';

      const refsHtml =
        rec.referenceLinks && rec.referenceLinks.length > 0
          ? `<div style="font-size:8px;color:#475569;margin-bottom:4px;">
               <strong>References:</strong> ${rec.referenceLinks.map((r) => `<a href="${escapeHtml(r.url)}" target="_blank" style="color:#2563eb;margin-right:8px;">${escapeHtml(r.label)} (${escapeHtml(r.url)})</a>`).join('')}
             </div>`
          : '';

      return `
        <div class="finding-card avoid-break">
          <div class="finding-header">
            <div>
              <span class="badge badge-dark">Finding #${idx + 1}</span>
              <span class="badge badge-blue">${escapeHtml(rec.type)}</span>
              <span class="badge badge-amber">${escapeHtml(tierLabel)}</span>
              ${rec.confidencePercent ? `<span class="mono-pill">Confidence: ${rec.confidencePercent}%</span>` : ''}
            </div>
            <div class="finding-metrics">
              <span class="badge badge-green">Save +$${rec.savings.toLocaleString()}/mo (+$${annual.toLocaleString()}/yr)</span>
            </div>
          </div>

          <div class="rec-body">
            <div class="rec-title-row">
              <strong>${escapeHtml(rec.title || `${rec.type} Optimization on ${maskId(rec.resourceId)}`)}</strong>
              <span class="mono-pill">Target: ${escapeHtml(maskId(rec.resourceId))} (${escapeHtml(rec.region || data.primaryRegion || 'us-east-1')})</span>
            </div>
            ${rec.summary ? `<div class="rec-summary"><strong>Telemetry Summary:</strong> ${escapeHtml(rec.summary)}</div>` : ''}
            ${rec.performanceImpact ? `<div class="rec-summary" style="color:#0f766e;"><strong>Performance Impact:</strong> ${escapeHtml(rec.performanceImpact)}</div>` : ''}
            ${evidencePills}
            <p class="rec-reason"><strong>Technical &amp; Financial Justification:</strong> ${escapeHtml(rec.reason)}</p>
            ${procedureHtml}
            ${prosConsHtml}
            ${refsHtml}
            <div class="code-section">
              <div class="code-label">AWS CLI DRY-RUN &amp; REMEDIATION PLAYBOOK:</div>
              <pre class="code-block">${escapeHtml(cliCmd)}</pre>
            </div>
            ${rollbackCmd}
          </div>
        </div>
      `;
    })
    .join('');

  const verifiedFixesSection =
    data.verifiedFixes && data.verifiedFixes.length > 0
      ? `
      <div class="section avoid-break">
        <div class="section-header">
          <h2>5. Verified Completed Fixes &amp; Realized Savings Ledger (Live AWS Proof)</h2>
          <span class="badge badge-green">Realized Savings: +$${data.realizedMonthlySavings.toLocaleString()}/mo ($${data.realizedAnnualSavings.toLocaleString()}/yr)</span>
        </div>
        <p class="section-desc">
          The following infrastructure optimizations have already been executed or verified directly via live AWS SDK state inspection, confirming active cost reduction.
        </p>
        <table>
          <thead>
            <tr>
              <th>Verification Source</th>
              <th>Service &amp; Resource ID</th>
              <th>Region</th>
              <th>Optimization Executed &amp; SDK Proof</th>
              <th class="num">Monthly Saved</th>
              <th class="num">Annual Saved</th>
            </tr>
          </thead>
          <tbody>
            ${data.verifiedFixes
              .map(
                (vf) => `
              <tr>
                <td><span class="badge badge-green">${escapeHtml(vf.verificationSource)}</span></td>
                <td>
                  <div class="font-bold">${escapeHtml(vf.service)}</div>
                  <div class="mono subtext">${escapeHtml(vf.resourceId)}</div>
                </td>
                <td class="mono">${escapeHtml(vf.region)}</td>
                <td>
                  <div class="font-bold">${escapeHtml(vf.whatWasDone)}</div>
                  <div class="subtext">${escapeHtml(vf.plainEnglishVerification)}</div>
                </td>
                <td class="num mono text-green font-bold">+$${vf.monthlySavingsRealizedUsd.toLocaleString()}/mo</td>
                <td class="num mono font-bold">+$${vf.annualSavingsRealizedUsd.toLocaleString()}/yr</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(branding.companyName)} - Detailed AWS Cloud FinOps & Architecture Audit Report (${escapeHtml(data.accountId)})</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 11px;
      line-height: 1.45;
    }
    .report-container {
      width: 100%;
      max-width: 100%;
    }
    .doc-banner {
      border-bottom: 3px solid ${brandColor};
      padding-bottom: 12px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-logo {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      background: ${brandColor};
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 900;
    }
    .doc-title {
      font-size: 18px;
      font-weight: 900;
      color: #0f172a;
      margin: 0;
      letter-spacing: -0.02em;
    }
    .doc-subtitle {
      font-size: 11px;
      color: #475569;
      margin: 2px 0 0 0;
      font-weight: 600;
    }
    .doc-meta-right {
      text-align: right;
      font-size: 10px;
      color: #475569;
    }
    .doc-meta-right strong {
      color: #0f172a;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 14px;
    }
    .meta-item {
      font-size: 10px;
    }
    .meta-item .label {
      color: #64748b;
      text-transform: uppercase;
      font-weight: 700;
      font-size: 9px;
      display: block;
    }
    .meta-item .val {
      color: #0f172a;
      font-weight: 800;
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .exec-box {
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-left: 4px solid ${brandColor};
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 14px;
    }
    .exec-box-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
      font-weight: 800;
      font-size: 11px;
      text-transform: uppercase;
      color: #0369a1;
    }
    .exec-box p {
      margin: 0;
      font-size: 11.5px;
      color: #0f172a;
      line-height: 1.5;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
      margin-bottom: 16px;
    }
    .kpi-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      background: #ffffff;
    }
    .kpi-card.highlight {
      background: #ecfdf5;
      border-color: #6ee7b7;
    }
    .kpi-card.target {
      background: #eff6ff;
      border-color: #93c5fd;
    }
    .kpi-label {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      color: #475569;
      display: block;
    }
    .kpi-val {
      font-size: 16px;
      font-weight: 900;
      color: #0f172a;
      margin: 3px 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .kpi-card.highlight .kpi-val {
      color: #047857;
    }
    .kpi-card.target .kpi-val {
      color: #1d4ed8;
    }
    .kpi-sub {
      font-size: 9.5px;
      color: #64748b;
    }
    .section {
      margin-bottom: 18px;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 4px;
      margin-bottom: 8px;
    }
    .section-header h2 {
      font-size: 13px;
      font-weight: 900;
      text-transform: uppercase;
      margin: 0;
      color: #0f172a;
      letter-spacing: 0.02em;
    }
    .section-desc {
      margin: 0 0 8px 0;
      color: #475569;
      font-size: 10.5px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      font-size: 10.5px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #f1f5f9;
      font-weight: 800;
      color: #1e293b;
      text-transform: uppercase;
      font-size: 9.5px;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    .num {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .font-bold {
      font-weight: 700;
    }
    .text-red {
      color: #be123c;
    }
    .text-green {
      color: #047857;
    }
    .subtext {
      font-size: 9.5px;
      color: #64748b;
      margin-top: 2px;
    }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .badge-blue {
      background: #dbeafe;
      color: #1e40af;
      border: 1px solid #93c5fd;
    }
    .badge-green {
      background: #d1fae5;
      color: #065f46;
      border: 1px solid #6ee7b7;
    }
    .badge-amber {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fcd34d;
    }
    .badge-dark {
      background: #1e293b;
      color: #ffffff;
    }
    .mono-pill {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 4px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 9.5px;
      color: #334155;
      margin-left: 4px;
    }
    .finding-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 10px;
      background: #ffffff;
    }
    .finding-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
      margin-bottom: 8px;
      flex-wrap: wrap;
      gap: 6px;
    }
    .finding-title {
      font-size: 12px;
      margin-left: 6px;
    }
    .finding-metrics {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 10px;
    }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .col-box {
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
    }
    .col-box p {
      margin: 4px 0 0 0;
      font-size: 10.5px;
      color: #1e293b;
    }
    .box-red {
      background: #fff1f2;
      border-color: #fecdd3;
    }
    .box-green {
      background: #ecfdf5;
      border-color: #a7f3d0;
    }
    .box-label {
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
    }
    .rec-body {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .rec-title-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11.5px;
    }
    .rec-summary {
      font-size: 10.5px;
      color: #334155;
    }
    .evidence-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 2px 0;
    }
    .evidence-pill {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 2px 7px;
      font-size: 9.5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #0f172a;
    }
    .rec-reason {
      margin: 2px 0;
      font-size: 10.5px;
      color: #1e293b;
    }
    .code-section {
      margin-top: 2px;
    }
    .code-label {
      font-size: 8.5px;
      font-weight: 800;
      color: #475569;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .code-block {
      margin: 0;
      padding: 6px 8px;
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 9.5px;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .avoid-break {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .page-break {
      break-before: page;
      page-break-before: always;
    }
    .footer-signoff {
      margin-top: 18px;
      padding-top: 10px;
      border-top: 2px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 9.5px;
      color: #475569;
    }
    @media print {
      .no-print, .print-toolbar {
        display: none !important;
      }
      body {
        padding: 0 !important;
      }
    }
  </style>
</head>
<body>
  <!-- TOP ACTION TOOLBAR (Hidden in Print/PDF output) -->
  <div class="print-toolbar no-print" style="position:sticky;top:0;z-index:99999;background:#0f172a;color:#ffffff;padding:12px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2563eb;box-shadow:0 4px 20px rgba(0,0,0,0.35);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="display:flex;align-items:center;gap:12px;">
      <span style="font-weight:900;font-size:13px;letter-spacing:-0.01em;">${escapeHtml(branding.companyName)} — Executive Cloud Audit</span>
      <span style="background:#1e293b;padding:3px 10px;border-radius:9999px;font-size:11px;color:#93c5fd;font-weight:700;border:1px solid #3b82f6;">All-Page A4 Presentation Mode</span>
    </div>
    <div style="display:flex;align-items:center;gap:10px;">
      <button onclick="window.print()" style="background:#2563eb;color:#ffffff;border:none;padding:8px 18px;border-radius:8px;font-weight:800;font-size:12px;cursor:pointer;display:flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(37,99,235,0.4);">
        <span>🖨️ Save as PDF / Print All Pages</span>
      </button>
    </div>
  </div>

  <div class="report-container" style="padding: 18px 24px;">
    <!-- HEADER BANNER -->
    <div class="doc-banner">
      <div class="brand-row">
        <div class="brand-logo">${escapeHtml(branding.companyName.slice(0, 1))}</div>
        <div>
          <h1 class="doc-title">${escapeHtml(branding.companyName)} — Detailed Cloud FinOps &amp; Architecture Audit Report</h1>
          <p class="doc-subtitle">Comprehensive Multi-Region AWS Spend Analysis, Wastage Root-Cause Diagnosis &amp; Zero-Downtime Remediation Playbook</p>
        </div>
      </div>
      <div class="doc-meta-right">
        <div><strong>Report ID:</strong> ${escapeHtml(reportId)}</div>
        <div><strong>Generated Date:</strong> ${escapeHtml(reportDate)}</div>
        <div><strong>Classification:</strong> Client Confidential FinOps Deliverable</div>
      </div>
    </div>

    <!-- DOCUMENT CONTROL & AUDIT SCOPE METADATA -->
    <div class="meta-grid avoid-break">
      <div class="meta-item">
        <span class="label">AWS Account ID &amp; Scope</span>
        <span class="val">${escapeHtml(data.accountId)} (${data.isLiveAws ? 'Live Connected' : 'Baseline Audit'})</span>
      </div>
      <div class="meta-item">
        <span class="label">Primary Workload Region</span>
        <span class="val">${escapeHtml(data.primaryRegion || 'ap-southeast-1')} (+${Math.max(0, data.regionsScannedCount - 1)} Secondary)</span>
      </div>
      <div class="meta-item">
        <span class="label">Footprint Inspected</span>
        <span class="val">${data.services.length} Services • ${totalActiveResources} Resources • ${totalZombies} Zombies</span>
      </div>
      <div class="meta-item">
        <span class="label">Audit Mode</span>
        <span class="val">${reportViewMode === 'unlocked' ? 'Full Unlocked Technical Pack' : 'Executive Lead-Magnet Preview'}</span>
      </div>
    </div>

    <!-- EXECUTIVE SUMMARY VERDICT -->
    ${
      !data.isLiveAws
        ? `<div style="background:#fffbeb;border:1.5px solid #f59e0b;border-radius:8px;padding:10px 14px;margin-bottom:12px;color:#92400e;font-size:11px;">
            <strong>SAMPLE PREVIEW REPORT (NO LIVE AWS ACCOUNT CONNECTED):</strong> The spend figures, resource IDs, and savings estimates below are illustrative baseline data. Connect a read-only IAM role to generate a live audit for your AWS account.
          </div>`
        : ''
    }

    <div class="exec-box avoid-break">
      <div class="exec-box-header">
        <span>Executive FinOps &amp; Architecture Verdict</span>
        <span>${data.wastePercentOfBill}% of Current Monthly Bill Is Reducible Waste</span>
      </div>
      <p>${escapeHtml(data.plainEnglishExecutiveSummary)}</p>
    </div>

    <!-- 5-COLUMN EXECUTIVE FINANCIAL RUN-RATE SUMMARY -->
    <div class="kpi-grid avoid-break">
      <div class="kpi-card">
        <span class="kpi-label">Last Month Bill</span>
        <div class="kpi-val">$${data.lastMonthSpend.toLocaleString()}</div>
        <span class="kpi-sub">Prior 30-day billing period</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Current Month Spend</span>
        <div class="kpi-val">$${data.totalSpend.toLocaleString()}</div>
        <span class="kpi-sub">${data.monthOverMonthChangePct >= 0 ? `+${data.monthOverMonthChangePct}%` : `${data.monthOverMonthChangePct}%`} MoM (${data.forecast ? `Forecast: $${data.forecast.toLocaleString()}` : ''})</span>
      </div>
      <div class="kpi-card highlight">
        <span class="kpi-label">Monthly Savings Found</span>
        <div class="kpi-val">+$${data.totalSavings.toLocaleString()}/mo</div>
        <span class="kpi-sub">${data.recommendations.length} actionable zero-downtime fixes</span>
      </div>
      <div class="kpi-card target">
        <span class="kpi-label">Post-Fix Target Bill</span>
        <div class="kpi-val">$${optimizedMonthlyRunRate.toLocaleString()}/mo</div>
        <span class="kpi-sub">Optimized run-rate ($${optimizedAnnualRunRate.toLocaleString()}/yr)</span>
      </div>
      <div class="kpi-card highlight">
        <span class="kpi-label">1-Year Net Savings</span>
        <div class="kpi-val">+$${data.annualSavings.toLocaleString()}/yr</div>
        <span class="kpi-sub">Down from $${currentAnnualRunRate.toLocaleString()}/yr baseline</span>
      </div>
    </div>

    <!-- SECTION 1: CONSOLIDATED SERVICE-BY-SERVICE FINANCIAL COMPARISON TABLE -->
    <div class="section">
      <div class="section-header">
        <h2>1. Service-by-Service Spend Comparison &amp; Optimization Target Table</h2>
        <span class="badge badge-blue">${data.services.length} AWS Services Audited</span>
      </div>
      <p class="section-desc">
        Itemized comparison of Last Month vs. Current Month spend across every active AWS service, including spend share, reducible waste, and post-remediation target run-rate.
      </p>
      <table>
        <thead>
          <tr>
            <th>AWS Service Name</th>
            <th>Primary Region</th>
            <th class="num">Last Month</th>
            <th class="num">This Month</th>
            <th class="num">MoM Delta</th>
            <th class="num">Bill Share</th>
            <th class="num">Monthly Waste / Savings</th>
            <th class="num">Post-Fix Target</th>
          </tr>
        </thead>
        <tbody>
          ${servicesTableRows}
          <tr>
            <td colspan="2" class="font-bold">TOTAL INFRASTRUCTURE RUN-RATE</td>
            <td class="num font-bold mono">$${data.lastMonthSpend.toLocaleString()}</td>
            <td class="num font-bold mono">$${data.totalSpend.toLocaleString()}</td>
            <td class="num font-bold mono">${data.monthOverMonthChangePct >= 0 ? '+' : ''}${data.monthOverMonthChangePct}%</td>
            <td class="num font-bold mono">100%</td>
            <td class="num font-bold mono text-green">+$${data.totalSavings.toLocaleString()}/mo</td>
            <td class="num font-bold mono">$${optimizedMonthlyRunRate.toLocaleString()}/mo</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- SECTION 2: DETAILED SERVICE-BY-SERVICE ROOT CAUSE & REMEDIATION ANALYSIS -->
    <div class="section">
      <div class="section-header">
        <h2>2. Detailed Service-by-Service Root Cause &amp; Zero-Downtime Remediation Plan</h2>
        <span class="badge badge-blue">Plain-English &amp; Architectural Breakdown</span>
      </div>
      <p class="section-desc">
        Detailed explanation of why costs increased or where over-provisioning exists within each AWS service, paired with safe engineering remedies.
      </p>
      ${servicesDeepDiveCards}
    </div>

    <!-- SECTION 3: MULTI-REGION FOOTPRINT & ZOMBIE ASSET INVENTORY -->
    <div class="section avoid-break">
      <div class="section-header">
        <h2>3. Multi-Region Footprint &amp; Forgotten Secondary-Region Zombie Audit</h2>
        <span class="badge badge-blue">${data.regionsScannedCount} AWS Regions Scanned • ${data.regionsWithWasteCount} With Active Waste</span>
      </div>
      <p class="section-desc">
        Cross-region inspection via AWS EC2, EBS, RDS, S3, and VPC APIs to identify orphaned volumes, unassociated Elastic IPs, and forgotten non-production resources outside your primary region.
      </p>
      <table>
        <thead>
          <tr>
            <th>AWS Region</th>
            <th class="num">Active Resources</th>
            <th class="num">Zombie Assets</th>
            <th class="num">Monthly Spend</th>
            <th class="num">Wasted Spend</th>
            <th>Detailed Regional Audit Finding</th>
          </tr>
        </thead>
        <tbody>
          ${regionRows}
        </tbody>
      </table>
    </div>

    <!-- SECTION 4: ITEMIZED TECHNICAL REMEDIATION PLAYBOOK & CLI COMMANDS -->
    <div class="section">
      <div class="section-header">
        <h2>4. Itemized Technical Remediation Playbook (Resource Telemetry, CLI &amp; Rollback)</h2>
        <span class="badge badge-green">${data.recommendations.length} Actionable Engineering Tasks</span>
      </div>
      <p class="section-desc">
        Step-by-step technical findings ranked by monthly financial impact, including live utilization evidence, safety risk tier, AWS CLI dry-run/execution commands, and 72-hour rollback commands.
      </p>
      ${recommendationPlaybookCards}
    </div>

    <!-- SECTION 5: VERIFIED COMPLETED FIXES -->
    ${verifiedFixesSection}

    <!-- SECTION 6: AUDIT METHODOLOGY & SAFETY TIER GOVERNANCE -->
    <div class="section avoid-break">
      <div class="section-header">
        <h2>${data.verifiedFixes && data.verifiedFixes.length > 0 ? '6' : '5'}. Audit Methodology &amp; Zero-Downtime Safety Governance</h2>
        <span class="badge badge-dark">Read-Only IAM + 72-Hour Rollback Guarantee</span>
      </div>
      <div class="two-col">
        <div class="col-box">
          <div class="box-label">1. HOW SAVINGS &amp; TELEMETRY WERE VERIFIED</div>
          <p>
            Cost figures are derived from 60-day trailing AWS Cost Explorer daily snapshots (Last Month vs. Current Month) cross-referenced with live AWS SDK resource descriptors (EC2 DescribeInstances, EBS DescribeVolumes, RDS DescribeDBInstances, S3 Lifecycle &amp; CloudWatch 14-day CPU/Network utilization metrics).
          </p>
        </div>
        <div class="col-box">
          <div class="box-label">2. RISK TIER CLASSIFICATION &amp; ROLLBACK PROTOCOL</div>
          <p>
            <strong>TIER 0 (Zero-Risk):</strong> S3 Gateway Endpoints, Multipart Abort Rules, Unattached EIPs &amp; Orphaned Volumes (with pre-delete snapshot).<br/>
            <strong>TIER 1 (Safe Quick Win):</strong> Online EBS gp2-to-gp3 conversion, Staging Single-AZ conversion, and Graviton3 instance rightsizing with 72-hour automated rollback protection.
          </p>
        </div>
      </div>
    </div>

    <!-- FOOTER SIGNOFF -->
    <div class="footer-signoff avoid-break">
      <div>
        Prepared by <strong>${escapeHtml(branding.companyName)}</strong> Autonomous Cloud FinOps &amp; DevOps Audit Engine • Report ID: <strong>${escapeHtml(reportId)}</strong>
      </div>
      <div>
        <em>&ldquo;${escapeHtml(branding.reportDisclaimer || 'Confidential FinOps & DevOps Audit Report prepared for client infrastructure.')}&rdquo;</em>
      </div>
    </div>
  </div>
</body>
</html>`;
}
