# ACTION PLAYBOOK: Blast Radius Assessment Protocol

## Purpose
Enforce rigorous pre-flight safety analysis on any mutating or destructive action (deletion, resizing, stopping, cluster reconfiguration).

## Assessment Steps
1. **Target Identification:**
   - Extract exact `ResourceId`, `ResourceType`, `Region`, and `Environment` tag.
   - Cross-check against live account memory to ensure the resource actually exists.

2. **Dependency & Cause Analysis:**
   - **For EBS Volumes:** Check active attachments (`aws ec2 describe-volumes`). Verify 0 volume attachments and 0 CloudWatch Read/Write OPS over the last 14 days.
   - **For Elastic IPs:** Verify association ID is null and DNS records (Route 53) are not pointing to the IP.
   - **For EC2 / RDS Instances:** Check if active production traffic is routed to this target. Verify if it is an Aurora writer or replica.
   - **For Security Groups:** Verify no ENIs or Lambda VPC configs reference the group.

3. **Risk Level Classification:**
   - `LOW`: Resource is completely unattached, idle for >14 days, non-production, zero traffic.
   - `MEDIUM`: Dev/Staging resource modification with short maintenance window or temporary test traffic.
   - `HIGH`: Mutation on shared infrastructure (e.g. NAT Gateway, shared EKS cluster, Transit Gateway).
   - `CRITICAL`: Any mutation on Production writer database, production cluster, or public DNS hosted zone.

4. **Output Requirements:**
   - Emit a structured `BlastRadiusCard` with:
     - `targetResourceId`, `targetResourceType`, `region`, `action`, `riskLevel`
     - `potentialImpact`: List of consequences.
     - `dependenciesChecked`: Specific checks performed.
     - `rollbackPlan`: Reversal instructions.
     - `requiresUserConfirmation`: Set to `true` for all MEDIUM, HIGH, and CRITICAL actions.
