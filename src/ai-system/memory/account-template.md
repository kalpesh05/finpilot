# CONNECTED ACCOUNT LIVE TELEMETRY SCHEMA

## Account Metadata
- Account ID: <ACCOUNT_ID>
- Active Region: <PRIMARY_REGION>
- Support Tier: <SUPPORT_TIER>
- Trailing 30-Day Total Spend: $<TOTAL_SPEND>
- Primary Workloads / Tags: <PRIMARY_TAGS>

## Active Compute Fleet
- EC2 Total Instances: <COUNT> (Graviton: <GRAVITON_COUNT>, x86: <X86_COUNT>)
- Idle Instances (<5% CPU): <IDLE_COUNT>
- Top Instances: <SAMPLE_INSTANCES>

## Active Database Fleets
- RDS & Aurora Databases: <DB_LIST>
- Writer Instance Class: <WRITER_CLASS> (Graviton Modernized: <IS_GRAVITON>)

## Storage & Containers
- S3 Total Buckets: <BUCKET_COUNT>
- EKS / ECS Clusters: <CONTAINER_CLUSTERS>

## Active Anomalies & Waste Radar
- Unattached EBS Volumes: <ZOMBIE_EBS_COUNT> ($<ZOMBIE_EBS_SPEND>/mo)
- Unattached Elastic IPs: <ZOMBIE_EIP_COUNT>
- Active Cost Anomalies: <ANOMALIES_SUMMARY>
- Active Automation Schedules: <SCHEDULES_SUMMARY>
