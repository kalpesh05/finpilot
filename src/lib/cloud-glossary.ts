export interface CloudGlossaryItem {
  id: string;
  term: string;
  category: 'Billing & Cost' | 'Compute & EC2' | 'Storage & S3' | 'Databases' | 'Networking' | 'Kubernetes';
  simpleExplanation: string;
  whyItMatters: string;
  costImpact: string;
  commonMistake: string;
}

export const CLOUD_GLOSSARY: CloudGlossaryItem[] = [
  {
    id: 'nat-gateway',
    term: 'NAT Gateway',
    category: 'Networking',
    simpleExplanation: 'A managed gateway that lets private servers connect to the internet to download updates, but prevents external hackers from reaching them.',
    whyItMatters: 'AWS charges $0.045/hour PLUS $0.045 per gigabyte of data processed. A single leaky server downloading container images can easily generate a $1,000+ monthly bill.',
    costImpact: 'Very High. Often the #1 unexpected cost anomaly on AWS bills.',
    commonMistake: 'Sending internal S3 or DynamoDB traffic through a NAT Gateway instead of creating a free S3 VPC Gateway Endpoint.',
  },
  {
    id: 'gp2-vs-gp3',
    term: 'EBS gp2 vs gp3 Storage',
    category: 'Storage & S3',
    simpleExplanation: 'gp2 is AWS\'s older general-purpose SSD storage disk. gp3 is the newer, faster replacement.',
    whyItMatters: 'gp3 is 20% cheaper than gp2 while offering higher baseline speed (3,000 IOPS and 125 MB/s included free).',
    costImpact: 'Direct 20% savings on every modified EBS drive.',
    commonMistake: 'Leaving legacy servers on gp2 because people don\'t realize upgrading to gp3 takes 1 click with zero reboot or downtime.',
  },
  {
    id: 'savings-plans',
    term: 'AWS Savings Plans',
    category: 'Billing & Cost',
    simpleExplanation: 'A commitment contract where you agree to spend a minimum dollar amount per hour (e.g. $2.00/hr) on AWS compute for 1 or 3 years in exchange for massive discounts.',
    whyItMatters: 'Saves 28% to 52% off standard on-demand prices without touching any code.',
    costImpact: 'The single biggest dollar saver for steady-state workloads.',
    commonMistake: 'Over-committing based on peak traffic rather than lowest baseline traffic.',
  },
  {
    id: 'reserved-instances',
    term: 'Reserved Instances (RIs)',
    category: 'Billing & Cost',
    simpleExplanation: 'Similar to Savings Plans, but tied to specific database instances (like RDS PostgreSQL) or specific EC2 instance families.',
    whyItMatters: 'The only commitment discount mechanism available for Amazon RDS, Redshift, and OpenSearch.',
    costImpact: 'Saves 30% to 60% on steady-state databases.',
    commonMistake: 'Buying RIs on dev/test databases that are shut down on weekends.',
  },
  {
    id: 's3-intelligent-tiering',
    term: 'S3 Intelligent-Tiering',
    category: 'Storage & S3',
    simpleExplanation: 'An automatic storage class for S3 that monitors your file access patterns. If a file isn\'t opened for 30 days, AWS moves it to a cheaper cold tier automatically.',
    whyItMatters: 'Zero retrieval fees and zero risk. If you open the file again, it moves back to frequent access instantly.',
    costImpact: 'Saves 20% to 50% on storage costs without writing any manual lifecycle scripts.',
    commonMistake: 'Storing millions of tiny files under 128KB in Intelligent-Tiering, where per-object automation fees exceed storage savings.',
  },
  {
    id: 'rds-io1-vs-gp3',
    term: 'RDS io1 vs gp3',
    category: 'Databases',
    simpleExplanation: 'io1/io2 is high-speed provisioned IOPS storage designed for massive enterprise databases. gp3 gives high baseline IOPS at a fraction of the price.',
    whyItMatters: 'io1 charges extra for every single provisioned IOPS ($0.065/IOPS). gp3 includes 3,000 IOPS completely free.',
    costImpact: 'Can drop a single RDS database storage bill from $450/mo down to $80/mo.',
    commonMistake: 'Defaulting new RDS staging/dev databases to io1 when gp3 has more than enough throughput.',
  },
  {
    id: 'k8s-pod-slack',
    term: 'Kubernetes Pod Slack & Stranded CPU',
    category: 'Kubernetes',
    simpleExplanation: 'The gap between how much CPU/memory a container asks for (requests) and how much it actually uses in practice.',
    whyItMatters: 'Kubernetes reserves capacity based on requests, not actual usage. If all pods request 4 CPUs but only use 0.2 CPUs, you are paying for 95% empty servers.',
    costImpact: 'Typically 30% to 60% of total EKS cluster spend is wasted on stranded slack.',
    commonMistake: 'Setting high CPU requests "just to be safe" without enabling Horizontal Pod Autoscaling (HPA) or Karpenter.',
  },
  {
    id: 'karpenter',
    term: 'Karpenter Autoscaler',
    category: 'Kubernetes',
    simpleExplanation: 'An intelligent open-source autoscaler for Kubernetes built by AWS. When pods need servers, Karpenter selects the exact cheapest EC2 instances (including Spot) and packs them tightly.',
    whyItMatters: 'Consolidates underutilized nodes automatically and launches replacement nodes in under 45 seconds (compared to 5+ minutes with old Cluster Autoscaler).',
    costImpact: 'Cuts EKS EC2 node compute bills by 40% to 65%.',
    commonMistake: 'Using fixed-size node groups with older Cluster Autoscaler instead of dynamic Spot-friendly Karpenter node pools.',
  },
  {
    id: 'data-egress',
    term: 'Internet Data Egress',
    category: 'Networking',
    simpleExplanation: 'The fee AWS charges whenever data leaves an AWS data center out to the public internet or to a user\'s browser.',
    whyItMatters: 'Data transferred INTO AWS is free, but data transferred OUT costs $0.09 per GB.',
    costImpact: 'High for streaming, large downloads, or high-traffic SaaS APIs.',
    commonMistake: 'Serving large images, videos, or static website bundles directly from EC2/S3 without CloudFront CDN caching.',
  },
  {
    id: 'graviton',
    term: 'AWS Graviton (ARM Processors)',
    category: 'Compute & EC2',
    simpleExplanation: 'Custom ARM-based microchips designed by AWS (e.g. t4g, m7g, r7g instances) as alternatives to Intel/AMD x86 processors.',
    whyItMatters: 'Up to 40% better price-to-performance and 20% cheaper hourly rates for identical vCPU/RAM configurations.',
    costImpact: 'Instant 20% compute savings on EC2, EKS nodes, RDS databases, and ElastiCache.',
    commonMistake: 'Not testing container images on ARM64 architectures before deploying Graviton node groups.',
  },
];
