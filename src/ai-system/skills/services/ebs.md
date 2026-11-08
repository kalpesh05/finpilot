# SERVICE SKILL: Amazon EBS (Elastic Block Store)

## Core Economics & Cost Drivers
1. **Strict EBS Type Lockdown (Rule Framework 02):**
   - **Mandatory `gp3` Default:** Lock down all block storage advice to `gp3`. Recommending `gp2` as a target architecture is flagged as a severe architectural defect.
   - **20% Immediate Cost Savings:** `gp3` baseline is \$0.08/GB-month vs `gp2`'s \$0.10/GB-month.
   - **Decoupled Performance Tuning:** `gp3` explicitly decouples provisioned IOPS and throughput from volume size. Every `gp3` volume receives a baseline of **3,000 IOPS and 125 MB/s throughput for FREE**, regardless of disk capacity. Never suggest paid IOPS/throughput tier jumps until workload metrics verifiably exceed 3,000 IOPS or 125 MB/s.
2. **Snapshot Storage & Lifecycle Management:**
   - EBS Snapshots cost \$0.05/GB-month for incremental delta changes. Cold compliance snapshots should be transitioned to EBS Archive (\$0.0125/GB-month).

## Traps & Operational Pitfalls
- **Orphaned (Zombie) Unattached Volumes:** When EC2 instances terminate, attached data volumes created without `DeleteOnTermination=true` remain in `available` state and continue billing full provisioned rates indefinitely.
- **Unreferenced Manual Snapshots:** Retaining forgotten one-off manual snapshots from years ago that are unattached to any AMI or active volume.
- **Staying on Legacy `gp2`:** Running `gp2` overpays by 20% and couples IOPS to disk size (forcing users to allocate 1TB of empty space just to reach 3,000 IOPS).

## Orphaned Resource Cleanup & Zero-Downtime Migration
```bash
# 1. Zero-Downtime Live Upgrade from gp2 to gp3 (Preserves Data & Latency)
aws ec2 modify-volume --volume-id <VOLUME_ID> --volume-type gp3

# 2. Orphaned Volume Cleanup (Always snapshot before deleting!)
aws ec2 create-snapshot --volume-id <UNATTACHED_VOLUME_ID> --description "Pre-deletion safety snapshot"
aws ec2 delete-volume --volume-id <UNATTACHED_VOLUME_ID>

# 3. Release Idle Elastic IP (EIP)
aws ec2 release-address --allocation-id <EIP_ALLOCATION_ID>
```
