# Online Ecommerce App (CloudMart) — Azure DevOps CI/CD Capstone

[![Azure DevOps](https://img.shields.io/badge/Azure%20DevOps-Pipelines%20%2320261223.13-success.svg)](https://dev.azure.com/rohanpanda205/CloudMart-DevOps)
[![Docker](https://img.shields.io/badge/Docker-Multi--Stage%20Alpine-2496ED.svg)](https://www.docker.com/)
[![Trivy](https://img.shields.io/badge/Security-Trivy%200%20CRITICAL%20CVEs-1904DA.svg)](https://trivy.dev/)
[![AKS](https://img.shields.io/badge/Azure-AKS%20Kubernetes%201.36.6-326CE5.svg)](https://azure.microsoft.com/services/kubernetes-service/)
[![Azure SQL](https://img.shields.io/badge/Database-Azure%20SQL%20Database-0078D4.svg)](https://azure.microsoft.com/services/azure-sql/)
[![Terraform](https://img.shields.io/badge/IaC-Terraform%20azurerm%20~%3E%204.0-7B42BC.svg)](https://www.terraform.io/)
[![Key Vault](https://img.shields.io/badge/Secrets-Azure%20Key%20Vault-FFB900.svg)](https://azure.microsoft.com/services/key-vault/)

**Author:** Rohan Panda  
**Live Application (AKS Production):** [http://4.236.225.19](http://4.236.225.19)  
**GitHub Repository:** [https://github.com/Rohan7-cpu/Azure-Online-Ecommerce-app](https://github.com/Rohan7-cpu/Azure-Online-Ecommerce-app)  
**Live Orders API (Azure SQL):** `http://4.236.225.19/api/v1/orders`  
**Live Health Probe:** `http://4.236.225.19/health/ready`

A complete, live **end-to-end DevOps CI/CD capstone project** for a modular **React 18 + Node.js/Express** e-commerce platform (**CloudMart**) deployed on **Microsoft Azure**. Every commit flows through Git Flow branching, automated testing, Docker containerization, **Trivy** container vulnerability scanning, **Azure Container Registry (ACR)**, **Azure Kubernetes Service (AKS)** with Staging → Manual Approval → Production rollouts, **Terraform IaC**, **Azure SQL Database**, **Azure Key Vault** CSI secret rotation, **Azure Monitor / Application Insights / Log Analytics**, and **Azure Cost Management** budget alerts.

---

## Live Azure Deployment Snapshot

| Component | Live Resource Name | Configuration / Verified Status |
| :--- | :--- | :--- |
| **Resource Group** | `rg-cmrohan26-dev` | East US (Azure SQL in Central India) |
| **CI/CD Pipeline** | `CloudMart-DevOps` (`#20261223.13`) | All 4 stages green (`11m 18s`), **5 artifacts published** |
| **Container Registry** | `acrcmrohan26dev.azurecr.io` | Basic SKU, `admin_enabled = false`, Managed Identity `AcrPull` |
| **AKS Cluster** | `aks-cmrohan26-dev` | K8s `1.36.6`, `Standard_D2as_v4` (1–2 nodes), Azure AD RBAC, PSA `restricted` |
| **Public LoadBalancer** | `ingress-nginx-controller` | **`4.236.225.19`** (`/healthz` probe on port `32415`) |
| **Azure SQL Database** | `sql-cmrohan26-dev.database.windows.net` / `sqldb-cloudmart` | Basic (5 DTUs, 2 GB), TLS 1.2, TDE — **Online & Connected** |
| **Azure Key Vault** | `kv-cmrohan26-dev` | Standard SKU, RBAC, soft-delete & purge protection (4 secrets) |
| **Application Insights** | `appi-cmrohan26-dev` | Linked to `law-cmrohan26-dev`, **`telemetryEnabled: true`**, `OrderConfirmed` logged |
| **Log Analytics** | `law-cmrohan26-dev` | `1 GB/day` ingestion cap, `30`-day retention |
| **Monitor Metric Alerts** | CPU / Memory / SQL DTU | AKS CPU `> 80%`, AKS Memory `> 85%`, Azure SQL DTU `> 80%` |
| **Cost Management Budget** | `budget-cmrohan26-dev-monthly` | `$50/mo` cap with `50%` / `80%` Actual & `100%` Forecasted alerts |
| **Verified Live Order** | `ORD-F5A46BE9` | `CONFIRMED` (`$161.99`) persisted in Azure SQL & logged in App Insights |

---

## Architecture Diagram

```mermaid
flowchart LR
    Dev["Developer<br/>(VS Code + Git Flow)"] --> GH["GitHub Repo<br/>(main / develop)"]
    GH -->|Webhook| CI["Azure DevOps Pipelines<br/>(azure-pipelines.yml)"]
    CI --> Test["Stage 1: CI<br/>Lint + Unit Tests<br/>+ npm audit + Build"]
    Test --> Scan["Stage 2: Docker Build<br/>+ Trivy CVE Gate<br/>+ Push to ACR"]
    Scan --> ACR["Azure Container Registry<br/>(acrcmrohan26dev.azurecr.io)"]
    ACR -->|"AcrPull (MI)"| AKS_S["Stage 3: AKS Staging<br/>(Auto Deploy)"]
    AKS_S -->|"Manual Approval Gate"| AKS_P["Stage 4: AKS Production<br/>(HPA + NGINX Ingress)"]
    AKS_P --> SQL[("Azure SQL Database<br/>(sqldb-cloudmart)")]
    KV["Azure Key Vault<br/>(CSI Driver + RBAC)"] -.-> AKS_P
    AKS_P -.-> MON["Azure Monitor + App Insights<br/>+ Log Analytics"]
    TF["Terraform IaC<br/>(infra/)"] -.->|Provisions| ACR
    TF -.->|Provisions| AKS_P
    TF -.->|Provisions| SQL
    TF -.->|Provisions| KV
    TF -.->|Provisions| MON
```

---

## Complete Repository Structure & File Guide

```text
Azure-Online-Ecommerce-app/
├── backend/                           # Modular Node.js 20 + Express REST API
│   ├── src/
│   │   ├── server.js                  # Entry point: starts HTTP server & handles graceful SIGTERM/SIGINT shutdown
│   │   ├── app.js                     # Express routes (/api/v1/products, /cart, /orders, /health/live, /health/ready)
│   │   ├── config.js                  # Reads PORT, Azure SQL, JWT, Key Vault & App Insights env variables
│   │   ├── telemetry.js               # Azure Application Insights wrapper (OrderConfirmed & OrderRevenue telemetry)
│   │   ├── data/products.js           # Seed product catalog (offline local fallback when AZURE_SQL_SERVER is unset)
│   │   ├── db/
│   │   │   ├── schema.sql             # Idempotent T-SQL schema (Products, Orders, OrderItems, indexes, seed data)
│   │   │   └── azureSql.js            # mssql TLS pool + transactional checkout using UPDLOCK & ROWLOCK
│   │   └── services/
│   │       ├── catalogService.js      # Product listing, category filtering & keyword search logic
│   │       ├── cartService.js         # Shopping cart totals, 8% tax & free shipping threshold ($100)
│   │       └── orderService.js        # Order validation, stock reservation & telemetry trigger
│   ├── tests/services.test.js         # 6 Node built-in unit tests (catalog, cart, order, Azure SQL fallback)
│   ├── Dockerfile                     # Multi-stage node:20-alpine, patches CVEs, strips npm, non-root UID 1000
│   ├── .dockerignore                  # Excludes node_modules, tests, .env, .git from Docker build context
│   └── package.json                   # Backend dependencies (express, mssql, applicationinsights, helmet, cors)
│
├── frontend/                          # Modular React 18 (Create React App / react-scripts) Storefront SPA
│   ├── public/index.html              # Base HTML shell mounting React <div id="root">
│   ├── src/
│   │   ├── index.js                   # React entry point rendering <App />
│   │   ├── App.jsx                    # Main storefront page (navbar, search, category pills, grid, cart drawer)
│   │   ├── api.js                     # Fetch wrapper calling /api/v1/* endpoints
│   │   ├── styles.css                 # Responsive CloudMart UI styling
│   │   ├── components/
│   │   │   ├── ProductCard.jsx        # Product card displaying image, SKU, rating, price, stock & Add button
│   │   │   └── CartDrawer.jsx         # Slide-out shopping cart & Express Checkout form
│   │   └── utils/
│   │       ├── format.js              # Currency formatting, session ID helper & local filtering
│   │       └── format.test.js         # 2 Jest unit tests for React utilities
│   ├── nginx.conf                     # Unprivileged NGINX serving SPA on 8080 + /api reverse proxy to K8s service
│   ├── Dockerfile                     # Multi-stage React build -> nginxinc/nginx-unprivileged:1.27-alpine (UID 101)
│   ├── .dockerignore                  # Excludes node_modules, build, tests from Docker context
│   └── package.json                   # React 18 & react-scripts 5.0.1 configuration (proxy -> localhost:5000)
│
├── k8s/                               # Kubernetes / AKS Manifests (Kustomize)
│   ├── base/
│   │   ├── namespaces.yaml            # staging & production namespaces with PSA 'restricted' enforcement
│   │   ├── rbac.yaml                  # Dedicated ServiceAccount, least-privilege Role & RoleBinding
│   │   ├── pod-security.yaml          # Zero-trust NetworkPolicies (default-deny ingress + allowed east-west flows)
│   │   ├── secret-provider-class.yaml # Azure Key Vault Secrets Store CSI Driver mapping 4 secrets
│   │   ├── backend-deployment.yaml    # Non-root hardened backend Deployment, probes, resource limits & CSI mount
│   │   ├── backend-service.yaml       # ClusterIP Service exposing cloudmart-backend:5000
│   │   ├── frontend-deployment.yaml   # Non-root hardened NGINX frontend Deployment with emptyDir writable caches
│   │   ├── frontend-service.yaml      # ClusterIP Service exposing cloudmart-frontend:80
│   │   ├── ingress.yaml               # NGINX Ingress routing /api, /health & / with TLS & rate-limiting
│   │   ├── hpa.yaml                   # HorizontalPodAutoscalers (2–8 backend / 2–6 frontend pods at 70% CPU)
│   │   └── kustomization.yaml         # Combines all base manifests
│   └── overlays/
│       ├── staging/kustomization.yaml    # Staging overrides (1 replica, staging.cloudmart.example.com)
│       └── production/kustomization.yaml # Production overrides (3 backend / 2 frontend replicas)
│
├── infra/                             # Terraform Infrastructure as Code (azurerm ~> 4.0)
│   ├── versions.tf                    # Terraform >= 1.6.0 & provider versions (azurerm, random)
│   ├── variables.tf                   # Region, sql_location fallback, CIDRs, VM SKU, ACR SKU, budget cap
│   ├── main.tf                        # Resource Group, VNet, Subnets, NSGs, LAW, App Insights, ACR, Key Vault,
│   │                                  # Azure SQL Server/DB, random password, AKS, RBAC roles, Alerts & Budget
│   ├── outputs.tf                     # Exports RG, AKS, ACR, Key Vault URI, CSI client ID & SQL FQDN
│   ├── terraform.tfvars.example       # Baseline Production variable template
│   └── terraform.tfvars.student       # Lowest-cost Free Trial / Student variable preset ($50/mo budget)
│
├── monitoring/
│   ├── alerts-dashboard.json          # Azure Monitor dashboard charts, KQL queries & alert thresholds
│   └── cost-budget.json               # Monthly budget & FinOps optimization policy spec
│
├── .github/
│   ├── PULL_REQUEST_TEMPLATE.md       # Standardized PR checklist (Git Flow, tests, security, cost)
│   └── CODEOWNERS                     # Mandatory reviewer rules for infra/, k8s/ & pipelines
├── azure-pipelines.yml                # Live 4-stage Azure DevOps CI/CD YAML pipeline
├── Jenkinsfile                        # Equivalent declarative Jenkins CI/CD pipeline
├── docker-compose.yml                 # Local 4-container stack (SQL Server 2022 + init + backend + frontend)
├── start-local.ps1                    # Windows PowerShell helper launching backend & frontend locally
├── .env.example                       # Environment template (real .env is git-ignored)
└── .gitignore                         # Blocks node_modules, build/, .env, keys & Terraform state
```

---

## How Each Core DevOps Process Works

### 1. Dockerization (Multi-Stage & Hardened)
- **Backend (`backend/Dockerfile`):**
  - *Stage 1 (`deps`)* installs only production npm dependencies (`npm ci --omit=dev`).
  - *Stage 2 (`runtime`)* starts from clean `node:20-alpine`, runs `apk upgrade --no-cache`, **removes unused global `npm`/`npx`/`corepack`/`yarn`** (eliminating bundled CVEs), copies only `node_modules` and `src/`, switches to non-root **`USER node` (UID `1000`)**, and adds a `/health/live` `HEALTHCHECK`.
- **Frontend (`frontend/Dockerfile`):**
  - *Stage 1 (`builder`)* builds the optimized React static bundle into `/app/build`.
  - *Stage 2 (`runtime`)* copies only static HTML/JS/CSS into **`nginxinc/nginx-unprivileged:1.27-alpine`**, runs `apk upgrade --no-cache`, configures `nginx.conf` to serve SPA routes and proxy `/api/` to `http://cloudmart-backend:5000`, and runs as non-root **`USER 101`** on port `8080`.

### 2. CI/CD Pipeline (`azure-pipelines.yml` & `Jenkinsfile`)
Triggered automatically on pushes and PRs to **`main`** and **`develop`**:
1. **Stage 1 — `BuildAndTest` (CI):** Parallel jobs run backend lint (`node --check`), 6 Node unit tests, `npm audit`, 2 React Jest tests, and `react-scripts build`. Publishes **4 artifacts**: `backend-manifest`, `azure-sql-schema`, `frontend-build`, and `k8s-manifests`.
2. **Stage 2 — `ContainerBuildAndScan`:** Builds both Docker images tagged with `$(Build.BuildId)` and `latest`, runs **Trivy** scanning (fails on fixable `CRITICAL` CVEs), publishes `trivy-security-reports`, and pushes clean images to **`acrcmrohan26dev.azurecr.io`**.
3. **Stage 3 — `DeployStaging` (CD):** Installs `kubelogin` & `kustomize`, authenticates to Azure RBAC AKS via `AzureCLI@2`, injects `TENANT_ID`, applies restricted namespaces + `k8s/overlays/staging`, and waits for zero-downtime rollout.
4. **Stage 4 — `DeployProduction` (CD):** Runs only on `main`, **pauses for manual approval** on the `cloudmart-production` Azure DevOps Environment, then rolls out `k8s/overlays/production`.

### 3. Real DevSecOps Security Story (Trivy CVE Remediation)
During live pipeline execution, **Trivy** blocked vulnerable images twice instead of allowing them into production:
- **Catch #1:** Detected 3 `CRITICAL` OS CVEs (`brotli-libs CVE-2026-111497`, `libcrypto3` & `libssl3 CVE-2026-31789`) in base Alpine packages → fixed via `apk upgrade --no-cache` (commit `c597b14`).
- **Catch #2:** Detected 2 `CRITICAL` Node CVEs (`cross-spawn CVE-2026-137199`, `tar CVE-2026-59873`) inside unused global `npm` bundled in `node:20-alpine` → fixed by stripping `npm`, `npx`, `corepack`, and `yarn` from the production runtime image (commit `56ea446`).

### 4. Infrastructure as Code (`infra/`)
A single `terraform apply` provisions **VNet, Subnets, NSGs, Log Analytics, Application Insights, ACR, Key Vault (plus auto-generated 24-character SQL password secret), Azure SQL Server & Database, AKS Cluster (Azure AD RBAC + Key Vault CSI + Container Insights), IAM Role Assignments (`AcrPull`, `Key Vault Secrets User`, `AKS RBAC Cluster Admin`), Metric Alerts (CPU, Memory, SQL DTU), and the Monthly Cost Management Budget**.

### 5. Live Troubleshooting Highlights Solved
- **Azure Free Trial SKU/region restrictions:** Selected `Standard_D2as_v4` for AKS in `eastus` and added `sql_location = "centralindia"` fallback for Azure SQL Server.
- **Azure RBAC AKS authentication in CI/CD:** Installed `kubelogin` and ran `kubelogin convert-kubeconfig -l azurecli` inside `azure-pipelines.yml` (`6eaf75d`).
- **Public Ingress Load Balancer reachability:** Updated `ingress-nginx` to `externalTrafficPolicy=Local` with Azure LB health probe path `/healthz` (port `32415`) and opened HTTP/HTTPS/NodePorts on the AKS subnet NSG.

---

## Local Development Quick Start

### Option A: Run Node.js & React Locally (Zero-Dependency Offline Fallback)
```powershell
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm install
npm test
npm start

# Terminal 2 — React Frontend (http://localhost:3000)
cd frontend
npm install
npm test
npm start
```
*(Or run `.\start-local.ps1` from the project root on Windows.)*

### Option B: Full Local Container Stack (Docker Compose)
```bash
cp .env.example .env
docker compose up --build
```
- Frontend Storefront: `http://localhost:8080`
- Backend Health Probe: `http://localhost:5000/health/ready`

---

## Azure Deployment & Cleanup

```bash
# Provision infrastructure (inside Azure Cloud Shell)
cd infra
cp terraform.tfvars.student terraform.tfvars   # Edit project_name & alert_email
terraform init
terraform apply

# Tear down all cloud resources after demo/grading to stop billing
terraform destroy
```

---

## Cost Summary (Estimated Monthly — USD)

| Tier | Configuration | Est. Monthly Cost |
| :--- | :--- | :--- |
| **Live Student / Dev** | 1 × `D2as_v4`, ACR Basic, SQL Basic (5 DTU), <5 GB logs | **~$98.04 / mo** |
| **Baseline Production** | 2 × `D2s_v3`, ACR Standard, SQL Basic (5 DTU), ~10 GB logs | **~$208.30 / mo** |
| **Scaled Production (HA)** | AKS SLA, 4 × `D2s_v3`, ACR Premium, SQL S0, ~20 GB logs | **~$561.74 / mo** |

*Budget Guardrail:* `azurerm_consumption_budget_resource_group` alerts at **50% Actual**, **80% Actual**, and **100% Forecasted** of the monthly cap, while Log Analytics enforces a **1 GB/day ingestion cap** and **30-day retention**.

---

## Git Flow Branching Strategy
- **`main`**: Production releases — triggers CI → Docker/Trivy → ACR → Staging → **Manual Approval Gate** → Production.
- **`develop`**: Integration branch — triggers CI → Docker/Trivy → ACR → Staging auto-deployment.
- **`feature/*`**: Short-lived feature branches merged into `develop` via PR review + green CI checks.
- **`release/*` / `hotfix/*`**: Stabilization and urgent production patches back-merged into `develop`.
