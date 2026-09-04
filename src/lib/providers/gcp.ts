import { ICloudProvider, CrossCloudServiceSpend, CrossCloudRecommendation } from './cloud-provider';

export class GoogleCloudProvider implements ICloudProvider {
  providerId: 'gcp' = 'gcp';
  providerName = 'Google Cloud Platform (GCP)';

  async fetchMonthlySpend(): Promise<{ totalUsd: number; services: CrossCloudServiceSpend[] }> {
    const rawServices: Array<{ name: string; category: any; amountUsd: number }> = [
      { name: 'Google Kubernetes Engine (GKE)', category: 'compute', amountUsd: 840.0 },
      { name: 'BigQuery (Analysis & Storage)', category: 'analytics', amountUsd: 620.0 },
      { name: 'Compute Engine (VM Instances)', category: 'compute', amountUsd: 380.0 },
      { name: 'Cloud SQL (PostgreSQL)', category: 'database', amountUsd: 290.0 },
      { name: 'Cloud Storage (GCS)', category: 'storage', amountUsd: 110.0 },
      { name: 'Vertex AI (Training & Inference)', category: 'ai', amountUsd: 160.0 },
    ];

    const totalUsd = rawServices.reduce((sum, s) => sum + s.amountUsd, 0);

    const services: CrossCloudServiceSpend[] = rawServices.map((s) => ({
      provider: 'gcp',
      serviceName: s.name,
      category: s.category,
      amountUsd: s.amountUsd,
      spendPercentage: Math.round((s.amountUsd / totalUsd) * 100),
    }));

    return { totalUsd, services };
  }

  async fetchOptimizationRecommendations(): Promise<CrossCloudRecommendation[]> {
    return [
      {
        id: 'gcp-cud-compute',
        provider: 'gcp',
        title: 'GCP Committed Use Discounts (CUD) for Compute Engine',
        resourceTarget: 'gce-production-cluster-pool',
        estimatedMonthlySavingsUsd: 140,
        rationale: 'Attach a 1-year resource-based CUD commitment to steady-state N2 and Tau T2D instances for a 37% direct compute price reduction.',
        actionType: 'commit',
      },
      {
        id: 'gcp-bigquery-slots',
        provider: 'gcp',
        title: 'BigQuery Slot Reservations vs. On-Demand Pricing',
        resourceTarget: 'project-data-warehouse-prod',
        estimatedMonthlySavingsUsd: 95,
        rationale: 'Switch high-frequency automated dbt transformation queries from $6.25/TB on-demand scanning to a baseline 100-slot reservation.',
        actionType: 'tiering',
      },
      {
        id: 'gcp-gcs-lifecycle',
        provider: 'gcp',
        title: 'Cloud Storage Nearline / Coldline Lifecycle Automation',
        resourceTarget: 'gcs-data-lake-raw-archives',
        estimatedMonthlySavingsUsd: 35,
        rationale: 'Enforce automatic transition of raw ingestion objects older than 30 days to Nearline Storage ($0.010/GB vs $0.020/GB).',
        actionType: 'tiering',
      },
    ];
  }
}
