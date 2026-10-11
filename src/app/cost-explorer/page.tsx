import React from 'react';
import { PageHeader } from '@/components/PageHeader';
import CostExplorerInteractiveView from '@/components/CostExplorerInteractiveView';
import { LineChart } from 'lucide-react';

export const revalidate = 0;

export default function CostExplorerPage() {
  return (
    <div className="space-y-6 pb-20">
      <PageHeader
        badge="AWS Cost Explorer & Timeline Telemetry"
        badgeIcon={<LineChart className="w-3.5 h-3.5 text-blue-400" />}
        badgeVariant="blue"
        title="AWS Service Cost Explorer"
        description="Analyze service-by-service cloud spend across any timeline (7D, 14D, 30D, 60D, 90D, MTD, or custom date range) with daily, weekly, and monthly granularity."
      />

      <CostExplorerInteractiveView compactMode={false} initialRange="30d" />
    </div>
  );
}
