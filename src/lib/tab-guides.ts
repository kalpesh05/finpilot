export interface TabGuideInfo {
  title: string;
  subtitle: string;
  whatIsIt: string;
  benefit: string;
  whenToUse: string[];
  tips?: string;
  primaryAction?: {
    label: string;
    href?: string;
  };
}

export const TAB_GUIDES: Record<string, TabGuideInfo> = {
  '/': {
    title: 'Executive & FinOps Command Center',
    subtitle: 'High-level cost health, active anomalies, and immediate ROI wins',
    whatIsIt: 'Your bird\'s-eye view of your connected AWS cloud infrastructure. It tracks your current monthly spend run-rate, flags cost spikes, and highlights verified zero-downtime savings opportunities.',
    benefit: 'Gives non-technical leaders and engineers immediate peace of mind by showing total spend, budget trajectory, and quick fixes that save money without risking production.',
    whenToUse: [
      'Daily morning check-in to ensure no runaway spend spikes occurred overnight.',
      'Weekly standup meetings with engineering or finance to review monthly burn rate.',
      'Whenever you need a fast executive summary before a leadership review.',
    ],
    tips: 'Check the "Priority Actions Today" card first for highest ROI quick wins.',
  },

  '/services': {
    title: 'Services Spend Breakdown',
    subtitle: 'Transparent service-by-service cost allocation and historical trends',
    whatIsIt: 'A granular breakdown of every AWS service you are paying for (EC2, RDS, S3, NAT Gateway, EKS, CloudWatch, Lambda, etc.) over the last 30 to 90 days.',
    benefit: 'Eliminates billing mysteries. You can see precisely which AWS service accounts for your highest spend and whether it is growing or shrinking month-over-month.',
    whenToUse: [
      'When your overall monthly bill increases and you need to find which exact service caused it.',
      'During monthly budget allocation and vendor invoice verification.',
      'Before planning architecture refactors to target the most expensive infrastructure.',
    ],
    tips: 'Use the filter input to quickly search for specific services like RDS or S3.',
  },

  '/anomalies': {
    title: 'Cost Anomaly Hunter',
    subtitle: 'Statistical Z-score detection for sudden, unexpected cloud spend spikes',
    whatIsIt: 'An automated sentinel that uses 7-day rolling statistical baselines to catch abnormal spend surges (like accidental runaway loops, un-indexed DB queries, or leaky NAT Gateways) in near real-time.',
    benefit: 'Prevents end-of-month billing shock. Catching a $150/day leak within hours saves over $4,500/month before the AWS invoice arrives.',
    whenToUse: [
      'Immediately after deploying a major release, database migration, or new microservice.',
      'Whenever you receive an alert or Slack notification about unexpected cloud activity.',
      'Weekly cost review to audit and resolve unresolved cost incidents.',
    ],
    tips: 'Click "Inspect Anomaly" to see the root cause and copy the 1-click AWS CLI remediation.',
  },

  '/savings-plans': {
    title: 'Savings Plans & Reserved Instances',
    subtitle: 'Mathematical scenario simulator for 1-year and 3-year commitment discounts',
    whatIsIt: 'A commitment simulator that analyzes your predictable baseline compute usage (EC2, Fargate, Lambda) and calculates the optimal Savings Plans or Reserved Instances to buy.',
    benefit: 'Saves between 25% and 65% on your compute bill with zero code changes or architectural downtime.',
    whenToUse: [
      'When your company has predictable baseline compute traffic and is paying on-demand rates.',
      'Quarterly finance reviews to lock in long-term cloud discounts.',
      'When your monthly EC2/Compute bill consistently exceeds $1,500/month.',
    ],
    tips: 'Start with 1-Year No-Upfront Compute Savings Plans for the safest balance of savings and flexibility.',
  },

  '/sp-autopilot': {
    title: 'Savings Plans Autopilot',
    subtitle: 'Automated commitment forecasting and auto-purchasing governance',
    whatIsIt: 'An automated commitment coordinator that monitors your hourly compute usage curves and recommends phased micro-commitments to prevent over-commitment risk.',
    benefit: 'Eliminates the fear of committing to AWS long-term by calculating rolling hourly safety buffers so you never overpay for idle commitments.',
    whenToUse: [
      'When managing volatile or growing cloud workloads where fixed commitments feel too risky.',
      'To automate hourly compute coverage audits without spreadsheets.',
    ],
  },

  '/database-tuner': {
    title: 'RDS & DynamoDB Performance / Cost Tuner',
    subtitle: '1-click database storage modernization and dev multi-AZ elimination',
    whatIsIt: 'A dedicated database optimizer that inspects RDS PostgreSQL/MySQL and DynamoDB tables. It finds over-provisioned IOPS (io1/io2), non-production multi-AZ databases, and unread DynamoDB secondary indexes.',
    benefit: 'Direct 20% to 50% reduction in database monthly costs, plus instant Terraform code to modernize storage to gp3 with zero data loss.',
    whenToUse: [
      'Before end-of-month billing cutoffs to clean up dev/staging database multi-AZ waste.',
      'When RDS storage bills are high due to legacy io1 provisioned IOPS.',
      'When building serverless apps with DynamoDB and needing to audit provisioned vs on-demand mode.',
    ],
    tips: 'Converting RDS storage from io1 to gp3 requires zero reboot or downtime.',
  },

  '/rds-mysql': {
    title: 'Amazon Aurora & RDS MySQL Performance & DBA Studio',
    subtitle: 'Deep-dive MySQL & Aurora DBA tuning, query EXPLAIN plan analyzer & parameter group calculator',
    whatIsIt: 'An expert-level MySQL DBA workspace built for Amazon Aurora MySQL and Amazon RDS MySQL. It features an interactive SQL query analyzer with automated composite index generation, Aurora distributed 6-way storage quorum inspector, sub-10ms replica lag mechanics, engine parameter group calculator (Buffer Pool, Redo Log, Connections), and zero-downtime DDL runbooks.',
    benefit: 'Enables developers and DBAs to solve slow queries, eliminate lock contention, prevent connection spikes via RDS Proxy, and save 20-40% on Aurora I/O storage fees.',
    whenToUse: [
      'When diagnosing slow MySQL queries, high CPU spikes, or missing composite indexes.',
      'When deciding between Aurora Provisioned vs Aurora Serverless v2, or Standard vs I/O-Optimized storage.',
      'When tuning MySQL engine variables (innodb_buffer_pool_size, redo log, max_connections).',
      'When running schema migrations on large tables without taking locks.',
    ],
    tips: 'Use the SQL Query Tuner to paste queries and get instant EXPLAIN plan breakdowns with copyable CREATE INDEX ... ALGORITHM=INPLACE DDL.',
  },

  '/storage-lens': {
    title: 'S3 Storage Lens & Lifecycle Autopilot',
    subtitle: 'Object tiering optimizer, incomplete upload cleanup, and archive rules',
    whatIsIt: 'A deep analyzer for your AWS S3 buckets. It reveals data distribution across Standard, Intelligent-Tiering, Glacier, and Deep Archive, and detects orphaned multipart uploads.',
    benefit: 'Cuts storage costs by up to 60% by automatically transitioning older assets and backups to cold storage tiers, and purging abandoned failed uploads.',
    whenToUse: [
      'When S3 storage or data lake costs are climbing steadily month-over-month.',
      'To audit compliance archives and backup retention policies.',
      'Whenever developers frequently upload large files or container images to S3.',
    ],
    tips: 'Enabling Intelligent-Tiering has no retrieval fee risk for data with unknown access patterns.',
  },

  '/cleanup': {
    title: 'Cloud Waste Safe-Cleaner',
    subtitle: 'Zero-risk garbage collector for abandoned and orphaned cloud resources',
    whatIsIt: 'A non-destructive scanner that finds abandoned AWS resources: unattached EBS disks, idle Elastic IPs, detached load balancers, and obsolete snapshots that are generating bills with zero usage.',
    benefit: 'Immediate, 100% risk-free cash savings. Deleting orphaned resources drops your AWS invoice without touching any active servers or applications.',
    whenToUse: [
      'Bi-weekly routine maintenance to keep AWS accounts clean.',
      'Immediately after terminating temporary test or demo environments.',
      'Whenever onboarding a new AWS account to achieve instant quick-win savings.',
    ],
    tips: 'Resources are verified to be in an "Available" (unattached) state before being marked for cleanup.',
  },

  '/devops': {
    title: 'DevOps & Architecture Playbooks',
    subtitle: '1-click remediation scripts and copyable Terraform pull requests',
    whatIsIt: 'A catalog of pre-engineered, zero-downtime infrastructure optimization playbooks. It replaces days of reading AWS documentation with copy-paste Terraform, CLI commands, and 1-click fixes.',
    benefit: 'Saves 3 to 5 hours of senior DevOps research per ticket. Allows software developers to independently resolve cloud waste tickets with zero risk to production.',
    whenToUse: [
      'During engineering sprint planning to prioritize quick-win infrastructure tickets.',
      'When upgrading legacy AWS resources (like gp2 to gp3 or Graviton conversions).',
      'To implement security and cost best practices without writing Terraform from scratch.',
    ],
    tips: 'Every playbook includes both an automated 1-click action and a copyable Terraform PR snippet.',
  },

  '/kubernetes': {
    title: 'Kubernetes (EKS) Pod Economics',
    subtitle: 'In-cluster container unit economics, namespace cost splits, and idle slack',
    whatIsIt: 'A container economics analyzer that maps EKS/Kubernetes node infrastructure down to individual namespaces, workloads, and pods.',
    benefit: 'Uncovers "stranded" CPU and memory cores in your cluster. Shows you which team or service is consuming cluster capacity versus what is actually utilized.',
    whenToUse: [
      'When your EKS EC2 node bill is high but CPU utilization looks low.',
      'For internal engineering team showback and shared cluster cost allocation.',
      'Before tuning Kubernetes container resource requests and limits.',
    ],
    tips: 'High "Idle Slack" means you are paying for empty server capacity that Karpenter can consolidate.',
  },

  '/k8s-autoscale': {
    title: 'Kubernetes Autoscale Simulator',
    subtitle: 'HPA/VPA right-sizing and spot instance fleet simulation',
    whatIsIt: 'A simulation engine that models what would happen to your Kubernetes cluster spend and reliability if you enable Karpenter spot node consolidation or Horizontal Pod Autoscaling (HPA).',
    benefit: 'Lets you test aggressive cost-cutting autoscale configurations virtually before applying them to live production clusters.',
    whenToUse: [
      'When preparing for major traffic spikes (e.g. Black Friday or product launches).',
      'Before migrating on-demand worker node groups to Spot instances.',
    ],
  },

  '/k8s-headroom': {
    title: 'Kubernetes Fleet Headroom & Karpenter',
    subtitle: 'Node bin-packing efficiency and unallocated container capacity',
    whatIsIt: 'Visualizes the packing density of your Kubernetes pods across physical worker nodes, highlighting over-provisioned nodes that are under 30% utilized.',
    benefit: 'Identifies node consolidation opportunities where 5 partially filled servers can be safely packed into 2 servers, cutting node costs by 50%.',
    whenToUse: [
      'Weekly SRE infrastructure reviews to audit Karpenter or Cluster Autoscaler efficiency.',
    ],
  },

  '/edge-optimizer': {
    title: 'Edge & Latency Optimizer',
    subtitle: 'CloudFront CDN cache efficiency, Origin Shield, and egress reduction',
    whatIsIt: 'An edge network analyzer that audits your CloudFront distribution cache-hit ratio, Anycast latency routing, Brotli/TLS 1.3 compression, and cross-region origin requests.',
    benefit: 'Reduces expensive internet data egress bills ($0.09/GB) by up to 65% while accelerating global website and API response times by up to 6x.',
    whenToUse: [
      'When data egress (data transfer out) is a noticeable percentage of your monthly bill.',
      'When global users complain about slow API or asset loading speeds.',
      'Before streaming media, static assets, or high-volume REST APIs to public traffic.',
    ],
    tips: 'Enabling CloudFront Origin Shield consolidates multi-region cache misses into a single request to your origin.',
  },

  '/data-transfer': {
    title: 'Data Transfer Radar',
    subtitle: 'Inter-AZ traffic visualizer, NAT Gateway bypass, and egress radar',
    whatIsIt: 'A network traffic analyzer that reveals hidden data transfer costs: cross-Availability Zone traffic, inter-region replication, and expensive NAT Gateway data processing fees ($0.045/GB).',
    benefit: 'Helps you eliminate the infamous "NAT Gateway bill shock" by providing ready-made VPC Gateway Endpoints to route S3/DynamoDB traffic internally for free.',
    whenToUse: [
      'Whenever NAT Gateway appears as a top 5 expense on your AWS bill.',
      'When deploying microservices that communicate heavily across multiple AWS Availability Zones.',
    ],
  },

  '/forecast': {
    title: 'Budget Forecast & Monte Carlo Simulator',
    subtitle: 'Stochastic 90-day budget projections with variance confidence intervals',
    whatIsIt: 'A statistical forecasting model that simulates 1,000 probable future spending scenarios based on your historical daily cloud burn rate and recent volatility.',
    benefit: 'Provides finance teams and CTOs with an accurate 30, 60, and 90-day bill projection with P10, P50, and P95 worst-case risk corridors.',
    whenToUse: [
      'Monthly and quarterly budget planning meetings with executive leadership.',
      'To test "What-If" scenarios (e.g. "What if our app traffic grows 40% next quarter?").',
      'To prevent budget overruns before they happen.',
    ],
  },

  '/quotas': {
    title: 'Team Quotas & Department Showback',
    subtitle: 'Department budget limits, threshold alerts, and chargeback allocation',
    whatIsIt: 'A governance platform that assigns spending limits to specific teams, environments, or cost centers, with automated Slack/Teams threshold warning sirens.',
    benefit: 'Prevents any single team from accidentally blowing the entire engineering cloud budget, and generates clean showback reports for finance.',
    whenToUse: [
      'At the start of each fiscal quarter to establish team and environment budgets.',
      'Whenever engineering teams want visibility into how much their specific microservices cost.',
    ],
  },

  '/cicd': {
    title: 'CI/CD Cost Guard & PR Bot',
    subtitle: 'Pull request Terraform cost preview and runaway pipeline troubleshooter',
    whatIsIt: 'A developer guardrail that calculates the financial impact of infrastructure code (Terraform, CloudFormation) directly inside GitHub pull requests before code is merged.',
    benefit: 'Catches costly infrastructure mistakes before they deploy. Prevents developers from accidentally provisioning high-tier EC2 instances or uncompressed databases.',
    whenToUse: [
      'In pull requests modifying Terraform or CloudFormation infrastructure.',
      'To troubleshoot slow or stuck CI/CD deployment pipelines.',
    ],
  },

  '/iac': {
    title: 'Infrastructure as Code Guard & Drift Radar',
    subtitle: 'Terraform drift detection and Open Policy Agent (OPA) compliance checks',
    whatIsIt: 'Detects discrepancies between your git repository code and what is actually running in AWS, catching out-of-band manual changes made in the AWS console.',
    benefit: 'Enforces security and cost policies before code reaches production, maintaining 100% auditability for SOC 2 and ISO 27001.',
    whenToUse: [
      'During security and compliance audits.',
      'To catch accidental manual changes made by engineers in the AWS Web Console.',
    ],
  },

  '/reports': {
    title: 'Executive Reports & Audits',
    subtitle: 'White-labeled PDF/CSV client deliverables with 30-day trailing metrics',
    whatIsIt: 'Generates polished, audit-ready PDF and CSV reports summarizing cloud spend, savings achieved, active anomalies, and optimization roadmaps.',
    benefit: 'Perfect for consultancies, MSPs, or engineering leads presenting monthly cost performance to boards of directors or external clients.',
    whenToUse: [
      'Monthly executive meetings, investor updates, and client billing deliveries.',
      'To demonstrate tangible engineering ROI from cost-optimization initiatives.',
    ],
  },

  '/copilot': {
    title: 'AI FinOps & DevOps Copilot',
    subtitle: 'Conversational assistant with live read-access to your cloud telemetry',
    whatIsIt: 'An AI assistant that understands your live AWS environment. Ask questions in plain English, and it diagnoses anomalies, explains billing concepts, and writes ready-to-merge automation scripts.',
    benefit: 'Acts as your personal Senior DevOps and FinOps engineer on call 24/7 to answer any technical or financial cloud question.',
    whenToUse: [
      'When you see an unfamiliar AWS charge and need a plain-English explanation.',
      'To quickly generate Terraform or AWS CLI remediation code.',
      'To ask "Why did our database cost increase yesterday?" and get an instant answer.',
    ],
  },
};
