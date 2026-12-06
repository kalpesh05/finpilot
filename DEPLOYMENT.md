# FinPilot: Production Deployment Guide

This guide covers deploying the **AWS Cost Analyzer & DevOps Decision Platform ("FinPilot")** to production.

---

## 1. Fast Track: Run Locally on Any Machine with Docker (Zero Clone)

Anyone can run the full **FinPilot Web Platform + PostgreSQL** locally without cloning the repository or installing Node.js:

### Prerequisites
* **Docker Desktop** (macOS / Windows) or **Docker Engine + Compose v2** (Linux)

### Steps
1. Download the `docker-compose.yml` file:
   ```bash
   curl -O https://raw.githubusercontent.com/kalpesh05/finpilot/main/docker-compose.yml
   ```

2. Start PostgreSQL and the FinPilot Web App:
   ```bash
   docker compose up -d
   ```
   *(On first boot, FinPilot automatically creates the PostgreSQL tables and starts on port `3000`.)*

3. Open **http://localhost:3000** in your browser, or verify health:
   ```bash
   curl http://localhost:3000/api/health
   # Expected: {"status":"healthy","uptimeSeconds":12,"database":"connected","version":"1.0.0"}
   ```

> **Building from source (Developers):** If you cloned the repo and want to build the image locally instead of pulling from GHCR:
> ```bash
> docker build -t ghcr.io/kalpesh05/finpilot:latest .
> docker compose up -d
> ```
>
> **Prefer no Docker?** Use the lightweight npm CLI (`npx finpilot-aws-cli scan`) documented in [packages/cli/README.md](packages/cli/README.md).

---

## 2. Serverless Cloud: AWS App Runner (Recommended for AWS)

AWS App Runner provides fully managed container execution, automated SSL certificates, zero infrastructure maintenance, and direct IAM role integration.

### Steps:
1. **Push Container to Amazon ECR**:
   ```bash
   aws ecr create-repository --repository-name aws-manager --region us-east-1
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
   docker build -t aws-manager .
   docker tag aws-manager:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/aws-manager:latest
   docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/aws-manager:latest
   ```

2. **Create App Runner Service**:
   * Open **AWS App Runner Console** > **Create Service**.
   * Source: **Container registry** > **Amazon ECR**.
   * Image URI: Select `<ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/aws-manager:latest`.
   * Port: `3000`.

3. **Instance Role & Environment**:
   * Attach an IAM Instance Role with read-only Cost Explorer, Compute Optimizer, and STS permissions.
   * Add environment variables:
     * `NEXT_PUBLIC_APP_URL`: `https://your-service.awsapprunner.com`
     * `APP_ENCRYPTION_KEY`: `<generated-32-byte-hex>`
     * `CRON_SECRET`: `<cron-token>`
     * `DATABASE_URL`: Amazon RDS PostgreSQL endpoint or SQLite.
   * Health check path: `/api/health`.

4. **Click Deploy**:
   * App Runner will provision the service and provide an auto-assigned HTTPS URL with automated TLS certificate management.

---

## 3. High Availability: AWS ECS Fargate + RDS PostgreSQL

For enterprise multi-tenant deployments:

```
                  [ Internet Users ]
                          │
                          ▼
            [ Application Load Balancer ]
            (Health check: /api/health)
                          │
         ┌────────────────┴────────────────┐
         ▼                                 ▼
[ ECS Task (Fargate) ]           [ ECS Task (Fargate) ]
   Next.js App                      Next.js App
         │                                 │
         └────────────────┬────────────────┘
                          ▼
             [ Amazon Aurora / RDS Postgres ]
```

1. **Database Schema**:
   * In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
   * Run `npx prisma db push` to initialize PostgreSQL tables.
2. **Task Definition**:
   * Memory: 1 GB
   * vCPU: 0.5 vCPU
   * Port: 3000
   * Health Check: `CMD-SHELL, wget -qO- http://localhost:3000/api/health || exit 1`
3. **Automate Daily Cron via AWS EventBridge Scheduler**:
   * Create an EventBridge Schedule triggering daily at `00:00 UTC`.
   * Target: **API Destination** > `https://your-domain.com/api/cron/sync-and-alert`.
   * Header: `x-cron-secret: <CRON_SECRET>`.

---

## 4. Production Health Check & Monitoring

The `/api/health` endpoint verifies both web service responsiveness and live database connectivity:

```bash
curl -i https://your-domain.com/api/health
```

**HTTP 200 OK Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-09-03T18:15:00.000Z",
  "uptimeSeconds": 1420,
  "database": "connected",
  "version": "1.0.0"
}
```
