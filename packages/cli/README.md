# finpilot-aws-cli

> **Autonomous Cloud Waste Scanner & Instant FinOps Optimizer for AWS**

Scan your AWS infrastructure for orphaned EBS disks, legacy `gp2` volumes, idle Elastic IPs, and stopped EC2 instances directly from your terminal—without installing Docker or running the full web platform.

- **100% Read-Only:** Zero credentials stored, zero mutating API calls.
- **Zero Install:** Run instantly via `npx`.
- **CI/CD Ready:** Evaluate Terraform plans against monthly budget limits.

> Want the **full FinPilot web dashboard** (with PostgreSQL persistence, multi-account cost explorer, RDS/K8s/Serverless tuners, and AI copilot)? Run it locally with Docker using the root [docker-compose.yml](../../docker-compose.yml).

---

## Prerequisites

- **Node.js 18+**
- **AWS Credentials** configured locally via any standard AWS method:
  - `aws configure` (`~/.aws/credentials`), or
  - `AWS_PROFILE=<name>`, or
  - `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY`

---

## Quickstart

### 1. Scan Your AWS Account for Waste

```bash
npx finpilot-aws-cli scan
```

Scan a specific region or AWS profile:

```bash
npx finpilot-aws-cli scan --region eu-west-1 --profile prod
```

Output clean JSON (for scripts or CI):

```bash
npx finpilot-aws-cli scan --json
```

Point remediation links to your local Docker FinPilot instance (default: `http://localhost:3000`):

```bash
npx finpilot-aws-cli scan --app-url http://localhost:3000
```

### 2. CI/CD Terraform Cost Guard

Fail a CI pipeline if a Terraform plan increases monthly spend beyond your budget:

```bash
terraform plan -out=tfplan.binary
terraform show -json tfplan.binary > tfplan.json

npx finpilot-aws-cli evaluate --plan tfplan.json --budget 200
```

---

## Security & Privacy

- **Never prompts for secret keys:** Uses your local AWS SDK credential chain.
- **Read-Only:** Only calls `DescribeVolumes`, `DescribeAddresses`, and `DescribeInstances`.
- **Local Execution:** All AWS metadata stays on your machine.

---

## Publishing to npm

```bash
cd packages/cli
npm install
npm test
npm publish --access public
```

---

## License

MIT
