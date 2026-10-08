# SERVICE SKILL: Amazon EBS (Elastic Block Store)

## Core Economics & Cost Drivers
1. **Volume Types:**
   - `gp2`: \$0.10/GB-month. Performance scales strictly with volume size (3 IOPS per GB).
   - `gp3`: **\$0.08/GB-month (20% immediate price cut)**. Includes baseline 3,000 IOPS and 125 MB/s throughput regardless of volume size.
   - `io1`/`io2`: \$0.125/GB-month + \$0.065 per provisioned IOPS-month. Only required for extreme mission-critical database IOPS (>16,000 IOPS).
2. **Snapshot Storage:**
   - EBS Snapshots cost \$0.05/GB-month for incremental delta changes. EBS Archive costs \$0.0125/GB-month for cold compliance snapshots.

## Traps & Operational Pitfalls
- **Unattached (Zombie) Volumes:** When an EC2 instance is terminated, attached EBS data volumes configured without `DeleteOnTermination=true` remain in `available` state and continue billing indefinitely.
- **Staying on gp2:** Running hundreds of gp2 volumes is pure waste: upgrading to gp3 is a 1-click live API call with zero downtime and delivers an immediate 20% discount.
- **Ancient Daily Snapshots:** Automated backup scripts creating daily snapshots that are never pruned by AWS Backup or Amazon Data Lifecycle Manager (DLM).

## Remediation: 1-Click Zero-Downtime gp2 ➔ gp3 Upgrade
```bash
aws ec2 modify-volume --volume-id <VOLUME_ID> --volume-type gp3
```
