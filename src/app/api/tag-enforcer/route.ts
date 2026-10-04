import { NextResponse } from 'next/server';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import {
  auditAllResources,
  generateRemediationPatches,
} from '@/lib/tag-enforcer/enforcer-engine';

import { getTenantAwsAuth } from '@/lib/aws/tenant-credentials';
import { fetchLiveEc2Fleet, fetchLiveS3Buckets, fetchLiveCloudWaste } from '@/lib/aws/live-discovery';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const tenant = await getOrCreateDefaultTenant();
    const auth = await getTenantAwsAuth(tenant.id);
    const url = new URL(req.url);
    const statusFilter = url.searchParams.get('status') || 'all';
    const resourceTypeFilter = url.searchParams.get('resourceType') || 'all';

    let customResources: any[] | undefined = undefined;
    if (auth?.creds) {
      try {
        const [fleet, s3, waste] = await Promise.all([
          fetchLiveEc2Fleet(auth.creds, auth.region).catch(() => []),
          fetchLiveS3Buckets(auth.creds, auth.region).catch(() => []),
          fetchLiveCloudWaste(auth.creds, auth.region).catch(() => []),
        ]);

        const raw: any[] = [];
        for (const inst of fleet) {
          raw.push({
            id: inst.instanceId,
            name: inst.name || inst.instanceId,
            type: 'ec2',
            region: inst.region || auth.region,
            monthlyCostUsd: 120.0,
            tags: {},
          });
        }
        for (const b of s3) {
          raw.push({
            id: b.bucketName,
            name: b.bucketName,
            type: 's3',
            region: b.region || auth.region,
            monthlyCostUsd: 45.0,
            tags: {},
          });
        }
        for (const item of (Array.isArray(waste) ? waste : [])) {
          raw.push({
            id: item.resourceId,
            name: item.resourceName || item.resourceId,
            type: item.resourceType === 'ebs_volume' ? 'ebs' : item.resourceType,
            region: item.region || auth.region,
            monthlyCostUsd: item.monthlyWasteCostUsd || 15.0,
            tags: item.tags || {},
          });
        }

        if (raw.length > 0) {
          customResources = raw;
        }
      } catch (discoveryErr) {
        console.warn('Tag enforcer live discovery error:', discoveryErr);
      }
    }

    const fullSummary = auditAllResources(customResources);
    fullSummary.tenantId = tenant.id;
    fullSummary.awsAccountId = auth?.accountNumber;
    fullSummary.awsAccountName = auth?.accountName;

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
