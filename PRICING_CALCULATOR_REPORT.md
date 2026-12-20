# Azure Pricing Calculator Cost Estimation Report

**Project Name:** CloudMart E-Commerce Platform (CI/CD DevOps Capstone)  
**Region Selected:** East US (`eastus`)  
**Currency:** USD ($)  
**Hours per Month:** 730 hours  
**Pricing Basis:** Approximate on-demand public Azure list prices (verify exact quotes in the official [Azure Pricing Calculator](https://azure.microsoft.com/en-us/pricing/calculator/) before exporting your submission PDF/screenshots).

---

## 1. Executive Summary — Three-Tier Cost Comparison

| Azure Service | Dev / Demo Tier (Minimal) | Baseline Production (Recommended) | Scaled Production (HA / SLA) |
| :--- | :--- | :--- | :--- |
| **AKS Control Plane** | $0.00 (Free Tier) | $0.00 (Free Tier) | $73.00 (Standard Uptime SLA) |
| **AKS Worker Nodes** | $70.08 (1 × `Standard_D2s_v3`) | $140.16 (2 × `Standard_D2s_v3`) | $280.32 (4 × `Standard_D2s_v3`) |
| **Managed OS Disks (30 GB SSD)** | $4.80 (1 × P4/E4) | $9.60 (2 × E4 Standard SSD) | $19.20 (4 × E4 Standard SSD) |
| **Azure Container Registry (ACR)** | $5.00 (Basic) | $20.00 (Standard) | $50.00 (Premium) |
| **Managed Database (PostgreSQL / Azure SQL)** | $4.99 (Azure SQL Basic 5 DTU) | $12.41 (PostgreSQL Flexible B1ms) | $115.00 (GP D2s_v3 + HA) |
| **Standard Load Balancer + Public IP** | $18.25 (1 LB + rules) | $21.90 (1 LB + static IP) | $29.20 (LB + extra rules) |
| **Azure Key Vault (Standard)** | $0.03 (~10k secret ops) | $0.15 (~50k secret ops) | $0.60 (~200k secret ops) |
| **Azure Monitor / Log Analytics / App Insights** | $0.00 (< 5 GB free tier) | $11.50 (~5 GB extra ingestion) | $46.00 (~20 GB ingestion) |
| **Bandwidth / Outbound Egress** | $0.00 (< 100 GB free) | $0.00 (< 100 GB free) | $8.70 (~200 GB outbound) |
| **Azure DevOps (CI/CD)** | $0.00 (Free tier: 1 parallel job, 5 users) | $0.00 (Free tier: 1,800 min/mo) | $40.00 (1 extra MS-hosted job) |
| **TOTAL ESTIMATED / MONTH** | **~$103.15 / mo** | **~$215.72 / mo** | **~$662.02 / mo** |
| **PROJECTED ANNUAL COST** | **~$1,237.80 / yr** | **~$2,588.64 / yr** | **~$7,944.24 / yr** |

> **Budget Alignment:** Our Terraform IaC (`infra/main.tf`) configures an **Azure Cost Management Monthly Budget of $250/month** around the **Baseline Production (~$215.72/month)** estimate, with automated alerts at **50% Actual ($125)**, **80% Actual ($200)**, and **100% Forecasted ($250)**.

---

## 2. Granular Per-Service Breakdown (Baseline Production)

### 2.1 Azure Kubernetes Service (AKS)
- **Control Plane:** Free Tier (`$0.00/mo`). Upgrade to Standard Tier (`$0.10/hr` = `$73.00/mo`) when a financially backed 99.95% API server SLA is required.
- **Worker Nodes:** 2 × `Standard_D2s_v3` (2 vCPU, 8 GiB RAM, East US Linux): `2 × $0.096/hr × 730 hrs = $140.16/mo`.
- **Autoscaling:** Configured `min_count = 1`, `max_count = 4` (allows scaling down during low traffic to ~$70/mo compute or bursting for peak sales).
- **Node OS Disks:** 2 × 30 GB Standard SSD (`~$4.80/disk = $9.60/mo`).

### 2.2 Azure Container Registry (ACR)
- **Tier:** Standard (`$0.667/day` ≈ `$20.00/mo`).
- **Includes:** 100 GB storage, webhook triggers, higher pull throughput vs Basic (`$5/mo`, 10 GB).
- **Optimization:** Automated retention task purges untagged manifests and keeps only the latest 10 release tags.

### 2.3 Database Layer (PostgreSQL Flexible Server / Azure SQL)
- **Production Baseline:** Azure Database for PostgreSQL Flexible Server — Burstable `B1ms` (1 vCore, 2 GiB RAM, 32 GiB storage) ≈ `$12.41/mo`.
- **Alternative (Azure SQL Basic):** Basic 5 DTUs, 2 GB included ≈ `$4.99/mo` (ideal for lightweight student demos).
- **Local Dev/Test:** Dockerized `postgres:16-alpine` (`$0.00`).

### 2.4 Networking (VNet, NSGs, Standard Load Balancer)
- **Virtual Network & Subnets & NSGs:** Free (`$0.00`).
- **Azure Standard Load Balancer (created for NGINX Ingress):** `~$0.025/hr × 730 + rules ≈ $21.90/mo` (with static public IP `~$3.65/mo`).

### 2.5 Security & Secrets (Azure Key Vault)
- **Tier:** Standard (`$0.03 per 10,000 secret transactions`).
- **Usage:** CSI driver refreshes every 2 minutes across pods (`~50,000 ops/mo` ≈ `$0.15/mo`).

### 2.6 Observability (Azure Monitor, Log Analytics, Application Insights)
- **Log Analytics:** First 5 GB/month ingested free across the subscription; extra ~5 GB at `~$2.30/GB` = `~$11.50/mo`.
- **Daily Cap Guardrail:** Terraform sets `daily_quota_gb = 1.0` and `retention_in_days = 30` to prevent runaway logging bills.
- **Azure Monitor Metric Alerts:** 1–2 metric alerts (`~$0.10/rule/mo` ≈ negligible).

---

## 3. Cost Optimization Strategy

1. **Cluster Autoscaler & Right-Sizing:** Run `Standard_B2s` (`~$30.37/mo` per node) or scale `min_count = 1` in non-production to cut compute cost by 50–65%.
2. **Azure Reservations / Savings Plans:** Committing 1-year or 3-year reservations on AKS steady-state nodes saves **~30%–55%**.
3. **Spot Node Pools:** Offload stateless non-critical workloads or CI build agents to Azure Spot VMs (up to **~70–80%** discount).
4. **Log Analytics Controls:** Enforce 1 GB daily cap, 30-day retention, and filter noisy health-probe logs (`/health/live`, `/health/ready`).
5. **Off-Hours Shutdown:** Use AKS Start/Stop scheduling for `staging`/demo clusters outside working hours (saves ~65% of monthly runtime).
6. **Budget Governance:** Deploy `azurerm_consumption_budget_resource_group` (see [infra/main.tf](infra/main.tf) and [monitoring/cost-budget.json](monitoring/cost-budget.json)).

---

## 4. How to Export Your Official Azure Pricing Calculator PDF / Screenshot

1. Open [Azure Pricing Calculator](https://azure.microsoft.com/en-us/pricing/calculator/).
2. Add the following services in **East US**:
   - **Azure Kubernetes Service (AKS):** Free tier, 2 × `D2s v3` Linux nodes, 730 hours, 30 GB SSD.
   - **Container Registry:** Standard tier, 1 registry.
   - **Azure Database for PostgreSQL (or Azure SQL Database):** `B1ms` Flexible Server (or SQL Basic 5 DTU).
   - **Load Balancer:** Standard tier, 5 rules + 1 Public IP.
   - **Key Vault:** Standard, 50,000 operations.
   - **Azure Monitor / Log Analytics:** 10 GB/month ingestion (5 GB free + 5 GB billed), 31-day retention.
   - **Bandwidth:** 100 GB outbound (free tier).
3. Click **Export** (Excel/CSV) or **Print → Save as PDF** and take a full-page screenshot to attach with your submission.
