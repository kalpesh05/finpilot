import { ICloudProvider, CrossCloudServiceSpend, CrossCloudRecommendation } from './cloud-provider';

export class AzureCloudProvider implements ICloudProvider {
  providerId: 'azure' = 'azure';
  providerName = 'Microsoft Azure';

  async fetchMonthlySpend(): Promise<{ totalUsd: number; services: CrossCloudServiceSpend[] }> {
    const rawServices: Array<{ name: string; category: any; amountUsd: number }> = [
      { name: 'Azure Virtual Machines (Compute)', category: 'compute', amountUsd: 520.0 },
      { name: 'Azure SQL Database', category: 'database', amountUsd: 310.0 },
      { name: 'Azure Kubernetes Service (AKS)', category: 'compute', amountUsd: 280.0 },
      { name: 'Blob Storage', category: 'storage', amountUsd: 85.0 },
      { name: 'Virtual Network & Gateway', category: 'network', amountUsd: 65.0 },
      { name: 'Azure OpenAI Service', category: 'ai', amountUsd: 140.0 },
    ];

    const totalUsd = rawServices.reduce((sum, s) => sum + s.amountUsd, 0);

    const services: CrossCloudServiceSpend[] = rawServices.map((s) => ({
      provider: 'azure',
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
        id: 'azure-hybrid-benefit',
        provider: 'azure',
        title: 'Apply Azure Hybrid Benefit (AHB) to SQL Database',
        resourceTarget: 'sql-enterprise-analytics-prod',
        estimatedMonthlySavingsUsd: 110,
        rationale: 'Bring pre-existing on-premises Windows / SQL Server licenses with Software Assurance to waive compute licensing fees.',
        actionType: 'commit',
      },
      {
        id: 'azure-vm-reservations',
        provider: 'azure',
        title: 'Azure 1-Year Reserved VM Instances (RI)',
        resourceTarget: 'vm-app-services-fleet',
        estimatedMonthlySavingsUsd: 90,
        rationale: 'Commit to steady-state D4s_v5 virtual machines for 1 year to gain up to 38% discount over Pay-As-You-Go rates.',
        actionType: 'commit',
      },
      {
        id: 'azure-blob-cool-tier',
        provider: 'azure',
        title: 'Lifecycle Management: Hot ➔ Cool Blob Storage',
        resourceTarget: 'blob-compliance-audit-logs',
        estimatedMonthlySavingsUsd: 25,
        rationale: 'Transition audit logs unaccessed for >30 days from Hot tier ($0.018/GB) to Cool tier ($0.010/GB).',
        actionType: 'tiering',
      },
    ];
  }
}
