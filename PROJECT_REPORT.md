# CloudMart E-Commerce Platform — Complete DevOps CI/CD Capstone Report

---

**Project Title:** Automated CI/CD Pipeline for an E-Commerce Platform on Microsoft Azure  
**Application Name:** CloudMart (Modular React + Node.js/Express)  
**Cloud Platform:** Microsoft Azure  
**Key Tooling:** GitHub / Azure Repos, Azure DevOps Pipelines, Jenkins, Docker, Docker Compose, ACR, AKS, Terraform, Azure Key Vault, Trivy, Azure Monitor, Application Insights, Log Analytics, Azure Cost Management  
**Date:** December 2026  
**Document Version:** 1.0 (Final Submission)

---

## Table of Contents
1. [Executive Summary & Project Overview](#1-executive-summary--project-overview)
2. [Phase 1: Planning, Design & System Architecture](#2-phase-1-planning-design--system-architecture)
3. [Phase 2: Source Control & Git Flow Workflow](#3-phase-2-source-control--git-flow-workflow)
4. [Phase 3: CI Pipeline Implementation (Azure DevOps & Jenkins)](#4-phase-3-ci-pipeline-implementation-azure-devops--jenkins)
5. [Phase 4: Dockerization & Container Registry (ACR)](#5-phase-4-dockerization--container-registry-acr)
6. [Phase 5: CD Pipeline & AKS Deployment](#6-phase-5-cd-pipeline--aks-deployment)
7. [Phase 6: Infrastructure as Code (Terraform)](#7-phase-6-infrastructure-as-code-terraform)
8. [Phase 7: Security Integration (Key Vault, RBAC, PSA & Trivy)](#8-phase-7-security-integration-key-vault-rbac-psa--trivy)
9. [Phase 8: Monitoring, Alerting & Cost Management](#9-phase-8-monitoring-alerting--cost-management)
10. [Azure Pricing Calculator Summary](#10-azure-pricing-calculator-summary)
11. [Performance Tuning & Scalability Strategies](#11-performance-tuning--scalability-strategies)
12. [Deliverables Checklist](#12-deliverables-checklist)

---

## 1. Executive Summary & Project Overview

### 1.1 Objective
Modern e-commerce applications demand rapid, reliable feature releases without sacrificing security, uptime, or cloud spend visibility. This capstone implements a complete end-to-end DevOps lifecycle for **CloudMart**, a modular **Node.js/Express backend** and **React 18 (Create React App) frontend** e-commerce platform, deployed onto **Azure Kubernetes Service (AKS)** via automated **Azure DevOps** and **Jenkins** CI/CD pipelines.

### 1.2 Major Application Features
- **Modular REST Backend (`backend/`):**
  - Product catalog API (`GET /api/v1/products`, `GET /api/v1/products/:id`) with category and keyword search filtering.
  - Session-based shopping cart (`GET/POST/DELETE /api/v1/cart/:sessionId`) with stock validation, 8% tax calculation, and free shipping over $100.
  - Transactional checkout endpoint (`POST /api/v1/orders/checkout`) that reserves inventory, generates order IDs, clears carts, and emits **Application Insights** custom events (`OrderConfirmed`) and metrics (`OrderRevenue`).
  - Dedicated Kubernetes probes (`GET /health/live` and `GET /health/ready`).
- **Modular React SPA Frontend (`frontend/`):**
  - Responsive storefront with category pills, search bar, product grid, slide-out shopping cart drawer, and express checkout form.
  - Served in production by unprivileged NGINX (`nginxinc/nginx-unprivileged:1.27-alpine`) proxying `/api` and `/health` to the backend service.

---

## 2. Phase 1: Planning, Design & System Architecture

### 2.1 End-to-End DevOps & Azure Architecture Diagram

```mermaid
flowchart TD
    subgraph DevLayer["Developer & Source Control"]
        Dev["Developer Machine<br/>(VS Code + Docker Compose)"]
        Repo["GitHub / Azure Repos<br/>(Git Flow: main, develop, feature/*)"]
    end

    subgraph CICD["CI/CD Orchestration"]
        ADO["Azure DevOps Pipelines<br/>(azure-pipelines.yml)"]
        JNK["Jenkins<br/>(Jenkinsfile)"]
        Test["Stage 1: Build, Lint,<br/>Unit Tests & npm audit"]
        Scan["Stage 2: Docker Build +<br/>Trivy Vulnerability Scan"]
        Gate{"Manual Approval Gate<br/>(Staging -> Production)"}
    end

    subgraph Azure["Microsoft Azure Cloud (East US)"]
        ACR["Azure Container Registry<br/>(acrcloudmartprod - Standard)"]
        subgraph VNet["VNet 10.20.0.0/16 + NSGs"]
            subgraph AKS["Azure Kubernetes Service (AKS)"]
                Ingress["NGINX Ingress Controller<br/>(TLS 1.3 + Rate Limit)"]
                Stg["Namespace: staging<br/>(PSA: restricted)"]
                Prod["Namespace: production<br/>(PSA: restricted + HPA)"]
            end
            PE["Private Endpoints Subnet<br/>(10.20.2.0/24)"]
        end
        KV["Azure Key Vault<br/>(RBAC + CSI Secret Rotation)"]
        DB[("Azure SQL Database<br/>(Basic 5 DTUs / TDE + TLS 1.2)")]
        LA["Log Analytics Workspace<br/>(1 GB/day cap, 30d retention)"]
        AI["Application Insights<br/>+ Azure Monitor Alerts"]
        Cost["Azure Cost Management<br/>($250/mo Budget Alerts)"]
    end

    TF["Terraform IaC (infra/)"] -.->|Provisions| VNet
    TF -.->|Provisions| ACR
    TF -.->|Provisions| AKS
    TF -.->|Provisions| KV
    TF -.->|Provisions| LA

    Dev --> Repo
    Repo -->|PR / Push Webhook| ADO
    Repo -->|GitHub Webhook| JNK
    ADO --> Test
    JNK --> Test
    Test --> Scan
    Scan --> ACR
    ACR -->|"AcrPull (Managed Identity)"| Stg
    Stg --> Gate
    Gate -->|"Approved (main branch)"| Prod
    Ingress --> Stg
    Ingress --> Prod
    KV -.->|"Secrets Store CSI Driver"| AKS
    Prod --> DB
    AKS -.-> LA
    Prod -.-> AI
    Cost -.-> Azure
```

### 2.2 Containerization Design
- Both `backend` and `frontend` use **multi-stage Alpine builds** to minimize image size, reduce attack surface, and eliminate dev dependencies in production containers.
- Containers execute as **non-root UIDs** (`1000` for Node backend, `101` for unprivileged NGINX frontend) with read-only root filesystems and `capabilities.drop: ["ALL"]`.

---

## 3. Phase 2: Source Control & Git Flow Workflow

### 3.1 Branching Strategy

```mermaid
gitGraph
    commit id: "init"
    branch develop
    checkout develop
    commit id: "scaffold app"
    branch feature/cart-checkout
    checkout feature/cart-checkout
    commit id: "add cart service"
    commit id: "add unit tests"
    checkout develop
    merge feature/cart-checkout id: "PR #1 (CI green)"
    branch release/1.0.0
    checkout release/1.0.0
    commit id: "staging verify"
    checkout main
    merge release/1.0.0 tag: "v1.0.0"
    checkout develop
    merge release/1.0.0 id: "back-merge"
```

### 3.2 Setup Steps
1. Initialize repository and push to GitHub or Azure Repos:
   ```bash
   git init -b main
   git add .
   git commit -m "chore: initial CloudMart DevOps capstone"
   git remote add origin https://github.com/<your-username>/ecommerce-devops-capstone.git
   git push -u origin main
   git checkout -b develop
   git push -u origin develop
   ```
2. Configure **Branch Protection Rules** on `main` and `develop`:
   - Require Pull Request with at least 1 reviewer (enforced via `.github/CODEOWNERS`).
   - Require status checks (`BuildAndTest`) to pass before merge.
   - Disallow force pushes and direct commits to `main`.
3. Configure **Webhooks**:
   - **Jenkins:** GitHub Repo → *Settings → Webhooks → Add webhook* → `https://<jenkins-host>/github-webhook/` (`application/json`, push & pull request events).
   - **Azure DevOps:** Connected automatically via GitHub App / OAuth service connection using the `trigger:` and `pr:` blocks in `azure-pipelines.yml`.

---

## 4. Phase 3: CI Pipeline Implementation (Azure DevOps & Jenkins)

### 4.1 Pipeline Stages & Approval Gates

| Stage | Trigger | Actions Performed | Gate / Artifact |
| :--- | :--- | :--- | :--- |
| **1. Build & Test (CI)** | Push/PR on `main` or `develop` | `npm ci`, `npm run lint`, `npm test`, `npm audit --audit-level=high`, `npm run build` | Publishes `frontend-build`, `backend-manifest`, `k8s-manifests` |
| **2. Docker Build & Scan** | Push on `main` or `develop` | Multi-stage Docker build + **Trivy** CVE scan + push to **ACR** | Fails build on fixable `CRITICAL` CVEs |
| **3. Deploy Staging (CD)** | Auto after Stage 2 | Kustomize image tag bump → `kubectl apply -k k8s/overlays/staging` → rollout check | Automated smoke/readiness check |
| **4. Manual Approval** | `main` branch only | Pauses for release manager review (`cloudmart-production` env / Jenkins `input`) | Human sign-off required |
| **5. Deploy Production (CD)** | Post-approval | Kustomize image tag bump → `kubectl apply -k k8s/overlays/production` → rollout check | Zero-downtime RollingUpdate (`maxUnavailable: 0`) |

### 4.2 Azure DevOps YAML Snippet (`azure-pipelines.yml`)
```yaml
trigger:
  branches:
    include: [main, develop]

stages:
  - stage: BuildAndTest
    jobs:
      - job: BackendCI
        steps:
          - script: cd backend && npm ci && npm run lint && npm test
      - job: FrontendCI
        steps:
          - script: cd frontend && npm ci && npm test && npm run build
  - stage: ContainerBuildAndScan
    dependsOn: BuildAndTest
    jobs:
      - job: BuildScanPush
        steps:
          - script: |
              docker build -t $(acrLoginServer)/cloudmart-backend:$(imageTag) ./backend
              trivy image --exit-code 1 --severity CRITICAL --ignore-unfixed $(acrLoginServer)/cloudmart-backend:$(imageTag)
```
Full definitions are committed in [azure-pipelines.yml](azure-pipelines.yml) and [Jenkinsfile](Jenkinsfile).

---

## 5. Phase 4: Dockerization & Container Registry (ACR)

### 5.1 Backend Dockerfile Snippet (`backend/Dockerfile`)
```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM node:20-alpine AS runtime
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app
COPY --from=deps --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --chown=appuser:appgroup src ./src
USER appuser
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:5000/health/live || exit 1
CMD ["node", "src/server.js"]
```

### 5.2 Local Testing with Docker Compose
```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
curl http://localhost:5000/health/ready
```

### 5.3 Push to Azure Container Registry (Manual Verification)
```bash
az acr login --name acrcloudmartprod
docker build -t acrcloudmartprod.azurecr.io/cloudmart-backend:1.0.0 ./backend
docker build -t acrcloudmartprod.azurecr.io/cloudmart-frontend:1.0.0 ./frontend
docker push acrcloudmartprod.azurecr.io/cloudmart-backend:1.0.0
docker push acrcloudmartprod.azurecr.io/cloudmart-frontend:1.0.0
```

---

## 6. Phase 5: CD Pipeline & AKS Deployment

### 6.1 Step-by-Step Deployment Setup
1. Fetch AKS credentials:
   ```bash
   az aks get-credentials --resource-group rg-cloudmart-prod --name aks-cloudmart-prod
   ```
2. Apply restricted namespaces (`staging` and `production`):
   ```bash
   kubectl apply -f k8s/base/namespaces.yaml
   ```
3. Install NGINX Ingress Controller via Helm:
   ```bash
   helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
   helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
     --namespace ingress-nginx --create-namespace
   ```
4. Update `k8s/base/secret-provider-class.yaml` with Terraform outputs (`aks_key_vault_identity_client_id` and tenant ID).
5. Apply Kustomize overlays:
   ```bash
   kubectl apply -k k8s/overlays/staging
   kubectl apply -k k8s/overlays/production
   ```
6. Configure **Azure DevOps Environment Approval**: *Pipelines → Environments → `cloudmart-production` → Approvals and checks → Add Approvals* (assign release lead).

### 6.2 Kubernetes Deployment & Service Snippet
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: cloudmart-backend
spec:
  replicas: 2
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
  template:
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
      containers:
        - name: backend
          image: acrcloudmartprod.azurecr.io/cloudmart-backend:latest
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
          resources:
            requests: { cpu: "100m", memory: "128Mi" }
            limits:   { cpu: "500m", memory: "384Mi" }
```

---

## 7. Phase 6: Infrastructure as Code (Terraform)

All infrastructure is defined declaratively in `infra/`:
- [infra/versions.tf](infra/versions.tf) — Terraform `>= 1.6.0`, `azurerm ~> 4.0`, remote backend template.
- [infra/variables.tf](infra/variables.tf) — Configurable region, CIDRs, node sizes, autoscaling bounds, ACR SKU, and monthly budget cap.
- [infra/main.tf](infra/main.tf) — Provisions:
  - Resource Group (`rg-cloudmart-prod`)
  - VNet (`10.20.0.0/16`), AKS Subnet (`10.20.1.0/24`), Private Endpoint Subnet (`10.20.2.0/24`), and NSGs
  - Log Analytics Workspace (`1.0 GB/day` cap, `30`-day retention) & Application Insights
  - Azure Container Registry (`admin_enabled = false`)
  - Azure Key Vault (Azure RBAC, soft delete, purge protection)
  - AKS Cluster (Azure RBAC, Azure CNI + Network Policy, autoscaling, Container Insights, Key Vault Secrets Store CSI driver)
  - Role Assignments (`AcrPull`, `Key Vault Secrets User`, `Key Vault Secrets Officer`)
  - Azure Monitor Action Group & High-CPU Metric Alert (`> 80%`)
  - Azure Cost Management Consumption Budget (`$250/mo` with 50% / 80% Actual & 100% Forecasted alerts)
- [infra/outputs.tf](infra/outputs.tf) — Exports cluster name, ACR login server, Key Vault CSI client ID, and sensitive App Insights connection string.

### Execution Commands
```bash
cd infra
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
```

---

## 8. Phase 7: Security Integration (Key Vault, RBAC, PSA & Trivy)

1. **Secrets in Azure Key Vault:** Store `azure-sql-server`, `azure-sql-password`, `jwt-secret`, and `appinsights-connection-string` in Key Vault (provisioned by Terraform or via `az keyvault secret set`). Pods mount secrets using the CSI driver with 2-minute rotation — no secrets in Git or Docker images.
2. **RBAC & Managed Identity:**
   - AKS uses Azure AD RBAC (`azure_rbac_enabled = true`).
   - Kubernetes workloads run with a dedicated `ServiceAccount` (`cloudmart-workload-sa`) bound to a minimal `Role` (`k8s/base/rbac.yaml`).
   - ACR admin credentials are disabled; AKS pulls via kubelet `AcrPull` role assignment.
3. **Pod Security (PSA vs PSP):**
   - Legacy Kubernetes **PodSecurityPolicy (PSP)** was deprecated and removed in Kubernetes 1.25. To enforce equivalent and stronger protections on modern AKS, `k8s/base/namespaces.yaml` enforces **Pod Security Admission (`pod-security.kubernetes.io/enforce: restricted`)**, complemented by zero-trust `NetworkPolicy` manifests (`k8s/base/pod-security.yaml`).
4. **Image & Dependency Scanning:** `npm audit --audit-level=high` and **Trivy** scan execute on every CI/CD run and block promotion on fixable `CRITICAL` CVEs.

See [SECURITY.md](SECURITY.md) for the complete defense-in-depth checklist.

---

## 9. Phase 8: Monitoring, Alerting & Cost Management

1. **Application Insights Integration:** `backend/src/telemetry.js` auto-collects HTTP requests, dependencies, exceptions, live metrics, and custom order events (`OrderConfirmed`, `OrderRevenue`) when `APPLICATIONINSIGHTS_CONNECTION_STRING` is injected from Key Vault.
2. **Container Insights & Dashboards:** Enabled via AKS `oms_agent` pointing to `law-cloudmart-prod`. Recommended KQL queries and charts are stored in [monitoring/alerts-dashboard.json](monitoring/alerts-dashboard.json).
3. **Alerting:**
   - AKS Node CPU > 80% for 5 minutes (provisioned via Terraform).
   - HTTP 5xx error spike > 5 in 5 minutes (Application Insights log alert).
   - P95 latency > 1,000 ms for 10 minutes.
   - Pod restart count > 3 in 15 minutes.
4. **Azure Cost Management & Budgets:**
   - Monthly budget of **$250/month** provisioned via `azurerm_consumption_budget_resource_group` and documented in [monitoring/cost-budget.json](monitoring/cost-budget.json).
   - Alerts notify DevOps stakeholders at 50% actual, 80% actual, and 100% forecasted spend.

---

## 10. Azure Pricing Calculator Summary

| Tier | Monthly Estimate | Annual Estimate | Configuration Summary |
| :--- | :--- | :--- | :--- |
| **Dev / Demo** | ~$103.15 / mo | ~$1,237.80 / yr | 1 × `Standard_D2s_v3`, ACR Basic, SQL Basic, <5 GB logs |
| **Baseline Production** | **~$208.30 / mo** | **~$2,499.60 / yr** | 2 × `Standard_D2s_v3`, ACR Standard, Azure SQL Basic (5 DTU), 10 GB logs |
| **Scaled Production (HA)** | ~$561.74 / mo | ~$6,740.88 / yr | AKS SLA, 4 × nodes, ACR Premium, Azure SQL S0, 20 GB logs |

Full per-service breakdown and instructions to export your official Pricing Calculator PDF/screenshots are in [PRICING_CALCULATOR_REPORT.md](PRICING_CALCULATOR_REPORT.md).

---

## 11. Performance Tuning & Scalability Strategies

1. **Horizontal Pod Autoscaler (HPA):** Scales backend (`2–8` replicas) and frontend (`2–6` replicas) automatically at 70% CPU utilization (`k8s/base/hpa.yaml`).
2. **AKS Cluster Autoscaler:** Dynamically scales underlying VM nodes between `min_count = 1` and `max_count = 4`.
3. **Zero-Downtime Rollouts:** `maxUnavailable: 0, maxSurge: 1` with liveness and readiness probes prevents traffic drops during deployments.
4. **Static Frontend Efficiency:** Multi-stage React production bundle served by NGINX Alpine with immutable static assets and lightweight reverse proxying.
5. **Resource Rightsizing:** Explicit CPU/memory `requests` and `limits` guarantee QoS scheduling and prevent noisy-neighbor throttling.
6. **Future Enhancements:** Add Azure Front Door / CDN for global static asset caching, Azure Cache for Redis for product catalog caching, and KEDA for queue/event-driven autoscaling during flash sales.

---

## 12. Deliverables Checklist

- [x] Modular Node.js/Express backend + React (`react-scripts`) frontend with unit tests
- [x] Git Flow workflow, PR template, CODEOWNERS, `.gitignore`
- [x] Azure DevOps Pipeline (`azure-pipelines.yml`) & Jenkins Pipeline (`Jenkinsfile`)
- [x] Multi-stage Dockerfiles + `docker-compose.yml`
- [x] AKS Kustomize manifests (`k8s/base`, `staging`, `production`) with RBAC, PSA, NetworkPolicy, HPA, Ingress, CSI Key Vault
- [x] Terraform IaC (`infra/`) for VNet, NSGs, ACR, AKS, Key Vault, Monitor, App Insights, Budget
- [x] Monitoring dashboard & Cost Management budget templates (`monitoring/`)
- [x] Comprehensive Project Report ([PROJECT_REPORT.md](PROJECT_REPORT.md))
- [x] Azure Pricing Calculator Report ([PRICING_CALCULATOR_REPORT.md](PRICING_CALCULATOR_REPORT.md))
- [x] 16–17 min Video Presentation Script ([PRESENTATION_SCRIPT.md](PRESENTATION_SCRIPT.md))
- [ ] *Action by student:* Export official PDF/screenshot from Azure Pricing Calculator & record 15+ min video demo following `PRESENTATION_SCRIPT.md`.
