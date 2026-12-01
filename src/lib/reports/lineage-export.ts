import type { DiscoveredAwsResource } from '@/lib/aws/service-inventory';

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface LineageExportRow {
  service: string;
  category: string;
  resourceId: string;
  resourceName: string;
  region: string;
  status: string;
  monthlyCostUsd: number;
  createdBy: string;
  createdAt: string;
  lastUsedBy: string;
  lastUsedAt: string;
  endpoints: string[];
  connectedResources: string[];
  ownerTag: string;
  optimizationFlag: string;
  provenanceSource: string;
}

export function buildLineageExportRows(resources: DiscoveredAwsResource[]): LineageExportRow[] {
  return resources.map((r) => ({
    service: r.service,
    category: r.category,
    resourceId: r.id,
    resourceName: r.name,
    region: r.region,
    status: r.status,
    monthlyCostUsd: Math.round(r.monthlyCostUsd * 100) / 100,
    createdBy: r.provenance?.createdBy || r.tags?.CreatedBy || r.tags?.Owner || 'Unknown',
    createdAt: r.provenance?.createdAt || '',
    lastUsedBy: r.provenance?.lastUsedBy || r.tags?.Team || 'Unknown',
    lastUsedAt: r.provenance?.lastUsedAt || '',
    endpoints: r.provenance?.endpoints || [],
    connectedResources: r.provenance?.connectedResources || [],
    ownerTag: r.tags?.Owner || r.tags?.Team || r.tags?.CreatedBy || '',
    optimizationFlag: r.devopsInsightTitle || r.devopsStatus,
    provenanceSource: r.provenance?.provenanceSource || 'baseline_catalog',
  }));
}

export function formatLineageCsv(rows: LineageExportRow[]): string {
  const headers = [
    'Service',
    'Category',
    'Resource ID',
    'Resource Name',
    'Region',
    'Status',
    'Monthly Cost (USD)',
    'Created By',
    'Created At',
    'Last Used By',
    'Last Used At',
    'Endpoints',
    'Connected Resources',
    'Owner Tag',
    'Optimization Flag',
    'Provenance Source',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const row of rows) {
    lines.push(
      [
        row.service,
        row.category,
        row.resourceId,
        row.resourceName,
        row.region,
        row.status,
        row.monthlyCostUsd.toFixed(2),
        row.createdBy,
        row.createdAt,
        row.lastUsedBy,
        row.lastUsedAt,
        row.endpoints.join(' | '),
        row.connectedResources.join(' | '),
        row.ownerTag,
        row.optimizationFlag,
        row.provenanceSource,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return lines.join('\n');
}
