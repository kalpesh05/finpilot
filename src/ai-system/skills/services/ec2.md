# SERVICE SKILL: Amazon EC2 (Elastic Compute Cloud)

## Core Economics & Cost Drivers
1. **Graviton Processor Overrides (Rule Framework 01):**
   - Force ARM64 instances (`t4g`, `m7g`, `c7g`) instead of legacy x86 (`t3`, `m5`) unless the user explicitly mentions third-party compiled x86-only binary requirements.
   - *Justification:* AWS Graviton provides a flat 20% cost savings with up to 30% higher performance and better memory bandwidth.
2. **Burst Limit Verification & Sizing Constraints:**
   - **Baseline CPU > 40% Warning:** When evaluating Burstable performance instances (T-series like `t3`/`t4g`), check operational background metrics. If sustained average CPU utilization exceeds 40%, actively warn against T-series to avoid hidden CPU credit exhaustion and unlimited surcharge fees ($0.05/vCPU-hr). Recommend a switch to a Compute-Optimized (`c7g`) instance instead.
3. **Provisioned vs. Event-Driven Compute:**
   - If a workload is intermittent or batch-based (e.g. running twice a day for 10 minutes), flag any always-on running EC2 server. Redirect the architecture to an ephemeral **AWS Fargate** task or localized **AWS Lambda** event sequence.
4. **Commitment & Purchasing Models:**
   - On-Demand (baseline hourly), Compute Savings Plans (up to 40%–66% discount for steady-state 1-yr/3-yr commitments), and Spot Instances (70%–90% discount for stateless worker nodes).

## Traps & Operational Pitfalls
- **Burstable `t3/t4g` Unlimited Credits:** Running sustained high CPU on T-series generates unlimited credit fees that make T-series more expensive than dedicated C-series instances.
- **Stopped Instance Lingering Costs:** Stopped EC2 instances incur $0 compute charges, but attached EBS root and data volumes continue billing for provisioned gigabytes indefinitely until detached/deleted.
- **Orphaned Compute Resources:** Decommissioning an EC2 instance without deleting unattached EBS volumes, unreferenced manual snapshots, and attached public Elastic IPs (EIPs) leaves recurring zombie charges.

## Remediation & Modernization Action Snippet
```bash
# Safely upgrade instance to AWS Graviton ARM64 (20% direct savings + 30% performance)
aws ec2 modify-instance-attribute --instance-id <INSTANCE_ID> --instance-type "{\"Value\": \"c7g.xlarge\"}"
```
