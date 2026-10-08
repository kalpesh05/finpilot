# SERVICE SKILL: Amazon EC2 (Elastic Compute Cloud)

## Core Economics & Cost Drivers
1. **Instance Pricing Mechanics:**
   - On-Demand (baseline hourly pricing)
   - Compute Savings Plans & EC2 Instance Savings Plans (up to 40%–66% discount for 1-yr/3-yr steady-state commitments)
   - Spot Instances (up to 70%–90% discount for fault-tolerant, stateless batch/worker fleets)
2. **Architecture Modernization:**
   - Migrating older x86 (m5, c5, r5) to AWS Graviton3 (m7g, c7g, r7g) or Graviton4 (r8g) delivers up to 20% lower cost and up to 30% higher performance.
   - Migrating Intel to AMD EPYC (m6a, c6a, r6a) delivers 10% lower cost with zero architecture changes (both x86_64).

## Traps & Operational Pitfalls
- **Burstable `t3/t4g` Unlimited Credits:** `t3` instances configured with `unlimited` credit specification accumulate \$0.05/vCPU-hour surcharge during prolonged high CPU utilization, often exceeding `c6i`/`m6i` costs.
- **Stopped Instance Costs:** A stopped EC2 instance incurs \$0 compute charges, but attached EBS root and data volumes continue billing for provisioned gigabytes.
- **Old Generation Families:** `t2`, `m4`, `c4` are charged at legacy price points without newer hardware efficiency.

## Remediation & Modernization Action Snippet
```bash
# Safely upgrade instance to AWS Graviton ARM64 (20% savings + 30% performance)
aws ec2 modify-instance-attribute --instance-id <INSTANCE_ID> --instance-type "{\"Value\": \"c7g.xlarge\"}"
```
