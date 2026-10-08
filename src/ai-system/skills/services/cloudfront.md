# SERVICE SKILL: Amazon CloudFront (CDN)

## Core Economics & Cost Drivers
1. **Price Classes:**
   - `PriceClass_All`: Uses all global edge locations (including expensive locations in South America, Australia, and Africa).
   - `PriceClass_200`: Excludes most expensive edge locations; covers North America, Europe, Asia, Middle East, Africa.
   - `PriceClass_100`: Covers only North America and Europe. Saves 30%–50% on bandwidth for regional products.
2. **Data Transfer Out Rates:**
   - First 1TB/month is free under AWS Free Tier. \$0.085/GB thereafter (discounted vs EC2 direct internet egress of \$0.09/GB).

## Traps & Operational Pitfalls
- **Low Cache-Hit Ratio:** Cache misses trigger expensive origin fetch requests. Setting proper `Cache-Control` headers and MinTTL=86400 on immutable assets keeps requests at the edge.
- **Missing Compression:** Enabling automated Gzip and Brotli compression (`CompressObjectsAutomatically=true`) reduces egress payload size by up to 70%.
- **Origin Shield Misuse:** Enabling Origin Shield in multiple regions for low-traffic sites adds unnecessary centralized request charges.

## Quick CLI Update (Switch to PriceClass_100)
```bash
aws cloudfront get-distribution-config --id <DIST_ID> > config.json
# Edit config.json: "PriceClass": "PriceClass_100"
aws cloudfront update-distribution --id <DIST_ID> --if-match <ETAG> --distribution-config file://config.json
```
