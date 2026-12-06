import React from 'react';
import { db } from '@/lib/db';
import { getOrCreateDefaultTenant } from '@/lib/tenant';
import { SERVICE_STRATEGIES, getServiceStrategyKey } from '@/lib/aws/service-strategies';
import { PageHeader } from '@/components/PageHeader';
import ServicesHubView from '@/components/ServicesHubView';
import { getAwsServiceOriginInventory } from '@/lib/aws/service-inventory';
import { Layers } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ServicesCatalogPage() {
  let tenantId = 'default-tenant';
  let snapshots: any[] = [];

  try {
    const tenant = await getOrCreateDefaultTenant();
    if (tenant?.id) {
      tenantId = tenant.id;
      snapshots = await db.costDailySnapshot.findMany({
        where: { tenantId: tenant.id },
      });
    }
  } catch (err) {
    console.error('Error fetching snapshots in ServicesCatalogPage:', err);
  }

  // 1. Fetch AWS Service Origin Inventory across the whole account
  const inventory = await getAwsServiceOriginInventory(tenantId);

  const totalSpend =
    snapshots.reduce((acc, curr) => acc + curr.amountUsd, 0) ||
    inventory.summary.totalMonthlySpendUsd ||
    14250.0;

  const serviceSpendMap = new Map<string, number>();
  for (const item of snapshots) {
    const curr = serviceSpendMap.get(item.serviceName) || 0;
    serviceSpendMap.set(item.serviceName, curr + item.amountUsd);
  }

  // Sorted list of active services
  let activeServices = Array.from(serviceSpendMap.entries())
    .map(([serviceName, amountUsd]) => {
      const serviceKey = getServiceStrategyKey(serviceName);
      const strategyDef = SERVICE_STRATEGIES[serviceKey];
      return {
        serviceName,
        serviceKey,
        amountUsd: Math.round(amountUsd * 100) / 100,
        percentage: totalSpend > 0 ? (amountUsd / totalSpend) * 100 : 0,
        strategyDef,
      };
    })
    .sort((a, b) => b.amountUsd - a.amountUsd);

  // Fallback to inventory services if snapshots not yet ingested
  if (activeServices.length === 0) {
    activeServices = inventory.services.map((s) => ({
      serviceName: s.service,
      serviceKey: s.serviceKey,
      amountUsd: s.monthlySpendUsd,
      percentage: totalSpend > 0 ? (s.monthlySpendUsd / totalSpend) * 100 : 0,
      strategyDef: SERVICE_STRATEGIES[s.serviceKey],
    }));
  }

  const catalogKeys = Object.keys(SERVICE_STRATEGIES);

  return (
    <div className="space-y-8 pb-24">
      {/* Header */}
      <PageHeader
        badge="AWS Service Origin & Deep FinOps"
        badgeIcon={<Layers className="w-3.5 h-3.5 text-blue-400" />}
        badgeVariant="blue"
        title="AWS Services Origin & Resource Catalog"
        description="Comprehensive audit of all AWS services and resources in use across your account. Correlates real-time infrastructure specs, Availability Zones, and line-item spend with senior DevOps engineer recommendations."
      />

      {/* Main Hub: Resource Catalog, Spend Line Items & DevOps Matrix */}
      <ServicesHubView
        inventory={inventory}
        activeServices={activeServices}
        catalogKeys={catalogKeys}
      />
    </div>
  );
}
