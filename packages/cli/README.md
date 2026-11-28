# @finpilot/cli ✈️

> **Autonomous Cloud Waste Scanner & Instant FinOps Optimizer for AWS**

Scan your AWS infrastructure for orphaned disks, legacy gp2 volumes, idle Elastic IPs, and stopped EC2 instances in under 15 seconds. 

- 🔒 **100% Read-Only:** Zero credentials stored, zero modifying API calls.
- ⚡ **Zero Install:** Run instantly via `npx`.
- 💰 **Actionable Dollar Output:** Translates low-level AWS metadata directly into monthly dollar savings and 1-click Terraform GitOps PR links.

---

## ⚡ Instant Quickstart

Run directly without installing:

```bash
npx @finpilot/cli scan
```

### Scan a Specific Region

```bash
npx @finpilot/cli scan --region eu-west-1
```

### Output Clean JSON (for CI/CD or Scripts)

```bash
npx @finpilot/cli scan --json
```

---

## 🛡️ CI/CD Pre-Deployment Cost Guard

Prevent runaway infrastructure spend before merging Terraform Pull Requests:

```bash
# 1. Generate Terraform plan JSON
terraform plan -out=tfplan.binary
terraform show -json tfplan.binary > tfplan.json

# 2. Evaluate with FinPilot (fails with exit code 1 if delta > $200/mo)
npx @finpilot/cli evaluate --plan tfplan.json --budget 200
```

---

## 🔒 Security & Privacy Guarantee

- **Never prompts for secret keys:** Automatically uses your existing local AWS configuration (`~/.aws/credentials`, `AWS_PROFILE`, or AWS IAM Identity Center/SSO).
- **Read-Only:** Only invokes `DescribeVolumes`, `DescribeAddresses`, and `DescribeInstances`.
- **Zero Data Transmission:** Raw AWS resource names and account IDs are processed in memory locally on your machine.

---

## 📦 Publishing to npm

To publish this package to npm:

```bash
cd packages/cli
npm publish --access public
```

---

## 📄 License

MIT © [FinPilot](https://finpilot.io)
