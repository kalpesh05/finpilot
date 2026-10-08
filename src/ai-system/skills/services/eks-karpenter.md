# SERVICE SKILL: Amazon EKS & Karpenter Autoscaling

## Core Economics & Cost Drivers
1. **Control Plane Fee:**
   - Fixed \$0.10/hour (\$73/month) per EKS cluster. Consolidate non-production clusters into shared namespaces with RBAC where possible.
2. **Worker Node Economics & Karpenter:**
   - Karpenter bypasses legacy Kubernetes Node Groups, provisioning right-sized EC2 instances directly based on pending pod CPU/memory requests.
   - Node consolidation automatically drains and terminates under-utilized nodes when workloads can be packed onto fewer instances (saving 30%–50% on worker EC2 costs).
3. **Spot Instance Diversification:**
   - Running stateless pods across multiple Spot instance families eliminates spot interruption downtime while delivering up to 70% savings.

## Traps & Operational Pitfalls
- **Stranded Capacity (Low Packing Density):** Pods requesting 1.1 cores on 2-core nodes leave 0.9 cores stranded and unallocatable.
- **Missing Pod Disruption Budgets (PDBs):** Aggressive Karpenter consolidation can cause temporary outages during node termination if PDBs are not configured.
- **DaemonSet Bloat:** Having 8 different daemonsets (logging, monitoring, security, mesh) consuming 1.5GB RAM per node increases baseline node overhead.

## Quick Karpenter NodePool YAML
```yaml
apiVersion: karpenter.sh/v1beta1
kind: NodePool
metadata:
  name: default
spec:
  template:
    spec:
      requirements:
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: kubernetes.io/arch
          operator: In
          values: ["arm64", "amd64"]
      nodeClassRef:
        name: default
  disruption:
    consolidationPolicy: WhenUnderutilized
    expireAfter: 720h
```
