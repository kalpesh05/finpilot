# SERVICE SKILL: Amazon ElastiCache (Redis & Memcached)

## Core Economics & Cost Drivers
1. **Node Sizing & Graviton:**
   - Migrate `cache.m5.*` / `cache.r5.*` to Graviton `cache.m7g.*` / `cache.r7g.*` for 20% lower hourly node rates.
   - For dev/staging or small workloads, use `cache.t4g.micro` or `cache.t4g.small` instead of full `m5.large` instances.
2. **Serverless Option:**
   - ElastiCache Serverless is billed per Data Stored (GB-hours) and ElastiCache Processing Units (ECPUs). Cost-effective for intermittent traffic or dev environments.

## Traps & Operational Pitfalls
- **Over-Provisioned Memory:** Running a 26GB `cache.r6g.xlarge` node with only 800MB active key data.
- **Missing Eviction Policies:** Redis running with `noeviction` policy hitting memory limit, throwing out-of-memory errors on writes instead of evicting least-recently-used keys (`volatile-lru` or `allkeys-lru`).
- **Idle Staging Multi-Node Clusters:** Multi-node replication groups running on staging with 3 replicas and Multi-AZ enabled.

## Quick CLI Inspection
```bash
aws elasticache describe-cache-clusters --show-cache-node-info --query "CacheClusters[].[CacheClusterId,CacheNodeType,Engine,NumCacheNodes]"
```
