import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  auditAllResources,
  generateRemediationPatches,
} from '@/lib/tag-enforcer/enforcer-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const url = new URL(req.url);
    const statusFilter = url.searchParams.get('status') || 'all';
    const resourceTypeFilter = url.searchParams.get('resourceType') || 'all';

    const fullSummary = auditAllResources();
    fullSummary.tenantId = tenant.id;

    let filteredResources = fullSummary.resources;

    if (resourceTypeFilter !== 'all') {
      filteredResources = filteredResources.filter(
        (r) => r.resourceType === resourceTypeFilter
      );
    }

    if (statusFilter !== 'all') {
      if (statusFilter === 'non_compliant') {
        filteredResources = filteredResources.filter(
          (r) => r.complianceStatus !== 'compliant'
        );
      } else {
        filteredResources = filteredResources.filter(
          (r) => r.complianceStatus === statusFilter
        );
      }
    }

    const patches = generateRemediationPatches(fullSummary.resources);

    return NextResponse.json({
      success: true,
      summary: {
        ...fullSummary,
        resources: filteredResources,
      },
      patches,
    });
  } catch (error: any) {
    console.error('Error in GET /api/tag-enforcer:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
