# ACTION PLAYBOOK: Rollback Guarantee & Reversibility

## Purpose
Every mutating recommendation must specify an exact, verifiable rollback sequence before any change is executed.

## Core Rules
1. **Pre-Action Snapshot Requirement:**
   - Before deleting any EBS volume: take a snapshot (`aws ec2 create-snapshot --volume-id <VOL> --description "Pre-deletion FinPilot snapshot"`).
   - Before modifying an RDS instance: ensure automated backups are active with point-in-time recovery or trigger a manual DB snapshot.

2. **Inverse Execution Pairs:**
   - For every change, provide the exact inverse CLI command or git revert instruction:
     - Deletion $\to$ Restore from snapshot (`aws ec2 create-volume --snapshot-id <SNAP>`).
     - Instance type upgrade $\to$ Re-modify back to previous instance type (`aws rds modify-db-instance --instance-class <OLD_CLASS>`).
     - EventBridge schedule $\to$ Disable or delete schedule (`aws scheduler delete-schedule --name <NAME>`).

3. **Verification Command:**
   - Provide a quick status inspection command to verify whether the rollback succeeded.
