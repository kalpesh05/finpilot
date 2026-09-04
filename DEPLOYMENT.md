# AWS Manager: Production Deployment Guide

This guide covers deploying the **AWS Cost Analyzer & DevOps Decision Platform ("AWS Manager")** to production.

---

## 1. Fast Track: Docker Compose (Any Linux VPS / Cloud VM)

The fastest way to deploy on any Ubuntu/Debian VPS (e.g. AWS EC2, DigitalOcean, Hetzner, Linode):

### Prerequisites
* Docker 24+ and Docker Compose v2 (`sudo apt install docker.io docker-compose-v2`)

### Steps
1. Clone the repository to the server:
   ```bash
   git clone https://github.com/your-org/aws-manager.git /opt/aws-manager
   cd /opt/aws-manager
   ```

2. Copy the production environment template:
   ```bash
   cp .env.production.example .env
   # Generate your encryption key:
   openssl rand -hex 32
   # Paste into APP_ENCRYPTION_KEY in .env
   ```

3. Build and launch in detached mode:
   ```bash
   docker compose up -d --build
   ```

4. Verify health status:
   ```bash
   curl http://localhost:3000/api/health
   # Expected: {"status":"healthy","uptimeSeconds":12,"database":"connected","version":"1.0.0"}
   ```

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
