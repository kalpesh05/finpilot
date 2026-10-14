import { InstanceMapping, StorageParity } from './types';

export const CROSS_CLOUD_INSTANCE_CATALOG: InstanceMapping[] = [
  {
    id: 'general-burstable',
    category: 'general_purpose',
    categoryDisplayName: 'General Purpose Burstable',
    vCpu: 2,
    ramGb: 4,
    description: 'Entry-level dev, test, and burstable microservices workloads.',
    aws: {
      instanceType: 't3.medium',
      onDemandHourlyUsd: 0.0416,
      oneYearHourlyUsd: 0.027,
      threeYearHourlyUsd: 0.0195,
    },
    gcp: {
      instanceType: 'e2-medium',
      onDemandHourlyUsd: 0.0336,
      oneYearHourlyUsd: 0.021,
      threeYearHourlyUsd: 0.015,
    },
    azure: {
      instanceType: 'Standard_B2s',
      onDemandHourlyUsd: 0.0416,
      oneYearHourlyUsd: 0.0266,
      threeYearHourlyUsd: 0.0175,
    },
  },
  {
    id: 'general-standard',
    category: 'general_purpose',
    categoryDisplayName: 'General Purpose Production Standard',
    vCpu: 2,
    ramGb: 8,
    description: 'Balanced enterprise web apps, mid-tier APIs, and backend microservices.',
    aws: {
      instanceType: 'm6i.large',
      onDemandHourlyUsd: 0.096,
      oneYearHourlyUsd: 0.063,
      threeYearHourlyUsd: 0.0445,
    },
    gcp: {
      instanceType: 'n2-standard-2',
      onDemandHourlyUsd: 0.0971,
      oneYearHourlyUsd: 0.0612,
      threeYearHourlyUsd: 0.0437,
    },
    azure: {
      instanceType: 'Standard_D2s_v5',
      onDemandHourlyUsd: 0.096,
      oneYearHourlyUsd: 0.0624,
      threeYearHourlyUsd: 0.0442,
    },
  },
  {
    id: 'compute-standard',
    category: 'compute_optimized',
    categoryDisplayName: 'Compute Intensive High-Throughput',
    vCpu: 4,
    ramGb: 8,
    description: 'Batch processing, CPU-intensive algorithms, transcoding, and game servers.',
    aws: {
      instanceType: 'c6i.xlarge',
      onDemandHourlyUsd: 0.17,
      oneYearHourlyUsd: 0.111,
      threeYearHourlyUsd: 0.078,
    },
    gcp: {
      instanceType: 'c2d-highcpu-4',
      onDemandHourlyUsd: 0.1496, // 4 vCPU, 8 GB RAM parity with c6i.xlarge & Standard_F4s_v2
      oneYearHourlyUsd: 0.0942,
      threeYearHourlyUsd: 0.0673,
    },
    azure: {
      instanceType: 'Standard_F4s_v2',
      onDemandHourlyUsd: 0.169,
      oneYearHourlyUsd: 0.1098,
      threeYearHourlyUsd: 0.0777,
    },
  },
  {
    id: 'memory-standard',
    category: 'memory_optimized',
    categoryDisplayName: 'Memory Intensive & In-Memory Cache',
    vCpu: 4,
    ramGb: 32,
    description: 'High-performance in-memory caching (Redis), distributed data mining, and analytics.',
    aws: {
      instanceType: 'r6i.xlarge',
      onDemandHourlyUsd: 0.252,
      oneYearHourlyUsd: 0.165,
      threeYearHourlyUsd: 0.116,
    },
    gcp: {
      instanceType: 'n2-highmem-4',
      onDemandHourlyUsd: 0.2628,
      oneYearHourlyUsd: 0.1656,
      threeYearHourlyUsd: 0.1183,
    },
    azure: {
      instanceType: 'Standard_E4s_v5',
      onDemandHourlyUsd: 0.252,
      oneYearHourlyUsd: 0.1638,
      threeYearHourlyUsd: 0.1159,
    },
  },
  {
    id: 'arm-cloud-native',
    category: 'arm_graviton',
    categoryDisplayName: 'ARM Architecture (Graviton / Tau / Ampere)',
    vCpu: 4,
    ramGb: 8,
    description: 'Energy-efficient cloud-native workloads delivering up to 40% better price-performance.',
    aws: {
      instanceType: 'c7g.xlarge',
      onDemandHourlyUsd: 0.145,
      oneYearHourlyUsd: 0.095,
      threeYearHourlyUsd: 0.067,
    },
    gcp: {
      instanceType: 't2a-standard-4',
      onDemandHourlyUsd: 0.154,
      oneYearHourlyUsd: 0.097,
      threeYearHourlyUsd: 0.069,
    },
    azure: {
      instanceType: 'Standard_D4ps_v5',
      onDemandHourlyUsd: 0.154,
      oneYearHourlyUsd: 0.1001,
      threeYearHourlyUsd: 0.0708,
    },
  },
  {
    id: 'storage-optimized',
    category: 'storage_optimized',
    categoryDisplayName: 'High-IOPS Local NVMe Storage',
    vCpu: 8,
    ramGb: 64,
    description: 'Elasticsearch, ClickHouse, Apache Cassandra, and high-transaction OLTP DBs.',
    aws: {
      instanceType: 'i3en.2xlarge',
      onDemandHourlyUsd: 0.904,
      oneYearHourlyUsd: 0.57,
      threeYearHourlyUsd: 0.398,
    },
    gcp: {
      instanceType: 'z3-highmem-8',
      onDemandHourlyUsd: 0.97,
      oneYearHourlyUsd: 0.61,
      threeYearHourlyUsd: 0.436,
    },
    azure: {
      instanceType: 'Standard_L8s_v3',
      onDemandHourlyUsd: 0.624,
      oneYearHourlyUsd: 0.412,
      threeYearHourlyUsd: 0.275,
    },
  },
];

export const CROSS_CLOUD_STORAGE_PARITY: StorageParity[] = [
  {
    category: 'block_gp',
    name: 'General Purpose Block Storage (SSD)',
    aws: { tierName: 'EBS gp3', costPerGbMonthUsd: 0.08 },
    gcp: { tierName: 'Balanced Persistent Disk', costPerGbMonthUsd: 0.1 },
    azure: { tierName: 'Standard SSD Managed Disk', costPerGbMonthUsd: 0.075 },
  },
  {
    category: 'block_io',
    name: 'Provisioned High-IOPS Block Storage',
    aws: { tierName: 'EBS io2', costPerGbMonthUsd: 0.125 },
    gcp: { tierName: 'Extreme Persistent Disk', costPerGbMonthUsd: 0.125 },
    azure: { tierName: 'Premium SSD v2', costPerGbMonthUsd: 0.115 },
  },
  {
    category: 'object_standard',
    name: 'Standard Object Storage (Hot Tier)',
    aws: { tierName: 'Amazon S3 Standard', costPerGbMonthUsd: 0.023 },
    gcp: { tierName: 'Cloud Storage Standard', costPerGbMonthUsd: 0.02 },
    azure: { tierName: 'Azure Blob Hot', costPerGbMonthUsd: 0.018 },
  },
  {
    category: 'object_archive',
    name: 'Cold Glacier / Archive Storage',
    aws: { tierName: 'S3 Glacier Flexible', costPerGbMonthUsd: 0.0036 },
    gcp: { tierName: 'Cloud Storage Archive', costPerGbMonthUsd: 0.0012 },
    azure: { tierName: 'Azure Blob Archive', costPerGbMonthUsd: 0.00099 },
  },
];

export const NETWORK_EGRESS_PER_GB: Record<'aws' | 'gcp' | 'azure', number> = {
  aws: 0.09,
  gcp: 0.085,
  azure: 0.087,
};
