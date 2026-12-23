# CloudMart E-Commerce — End-to-End Azure DevOps CI/CD Capstone

[![Azure DevOps](https://img.shields.io/badge/Azure%20DevOps-Pipelines-0078D7.svg)](https://azure.microsoft.com/services/devops/)
[![Jenkins](https://img.shields.io/badge/Jenkins-Declarative%20Pipeline-D24939.svg)](https://www.jenkins.io/)
[![Docker](https://img.shields.io/badge/Docker-Multi--Stage%20Alpine-2496ED.svg)](https://www.docker.com/)
[![AKS](https://img.shields.io/badge/Azure-AKS%20Kubernetes-326CE5.svg)](https://azure.microsoft.com/services/kubernetes-service/)
[![Terraform](https://img.shields.io/badge/IaC-Terraform%20~%3E%204.0-7B42BC.svg)](https://www.terraform.io/)
[![Key Vault](https://img.shields.io/badge/Security-Azure%20Key%20Vault-FFB900.svg)](https://azure.microsoft.com/services/key-vault/)

An enterprise-style **DevOps CI/CD capstone project** for a modular Node.js/React e-commerce platform (**CloudMart**), implementing Git Flow, automated CI/CD via both **Azure DevOps Pipelines** and **Jenkins**, Docker containerization, **Azure Container Registry (ACR)**, **Azure Kubernetes Service (AKS)** orchestration with Staging → Production manual approval gates, **Terraform IaC**, **Azure Key Vault** + Trivy vulnerability scanning, **Azure Monitor / Application Insights / Log Analytics**, and **Azure Cost Management** budget governance.

---

## Architecture Overview

```mermaid
flowchart LR
    Dev["Developer<br/>(Git Flow PRs)"] --> GH["GitHub / Azure Repos"]
    GH -->|Webhook| CI["Azure DevOps Pipelines<br/>or Jenkins"]
    CI --> Test["Unit Tests + Build<br/>+ npm audit"]
    Test --> Scan["Docker Build +<br/>Trivy CVE Scan"]
    Scan --> ACR["Azure Container Registry<br/>(acrcloudmartprod)"]
    ACR -->|"AcrPull (MI)"| AKS_S["AKS Staging Namespace<br/>(Auto Deploy)"]
    AKS_S -->|"Manual Approval Gate"| AKS_P["AKS Production Namespace<br/>(HPA + TLS Ingress)"]
    KV["Azure Key Vault<br/>(CSI Driver + RBAC)"] -.-> AKS_S
    KV -.-> AKS_P
    AKS_P -.-> MON["Azure Monitor + App Insights<br/>+ Log Analytics"]
    TF["Terraform (infra/)"] -.->|Provisions| ACR
    TF -.->|Provisions| AKS_P
    TF -.->|Provisions| KV
    TF -.->|Provisions| MON
```

---

## Repository Structure

```text
ecommerce-devops-capstone/
├── backend/                     # Node.js 20 + Express REST API + App Insights telemetry
│   ├── src/                     # Modular server, app, config, telemetry, catalog/cart/order services
│   ├── tests/                   # Node built-in unit tests (node --test)
│   ├── Dockerfile               # Multi-stage, non-root hardened image
│   └── .dockerignore
├── frontend/                    # React 18 (Create React App / react-scripts) Storefront SPA
│   ├── src/                     # App, api client, ProductCard, CartDrawer, utils + tests
│   ├── nginx.conf               # Unprivileged NGINX SPA + /api reverse proxy
│   ├── Dockerfile               # Multi-stage React build -> nginx-unprivileged
│   └── .dockerignore
├── k8s/                         # Kubernetes / AKS manifests (Kustomize)
│   ├── base/                    # Namespaces, RBAC, PSA/NetworkPolicy, CSI SecretProvider, Deployments, Services, Ingress, HPA
│   └── overlays/
│       ├── staging/             # 1 replica, staging host
│       └── production/          # 3 backend / 2 frontend replicas, prod host
├── infra/                       # Terraform IaC (VNet, Subnets, NSGs, ACR, AKS, Key Vault, Monitor, Budget)
│   ├── versions.tf
│   ├── variables.tf
│   ├── main.tf
│   ├── outputs.tf
│   └── terraform.tfvars.example
├── monitoring/                  # Azure Monitor dashboard spec & Cost Management budget template
├── .github/                     # PR template & CODEOWNERS
├── azure-pipelines.yml          # Multi-stage Azure DevOps YAML CI/CD pipeline
├── Jenkinsfile                  # Declarative Jenkins CI/CD pipeline
├── docker-compose.yml           # Local full-stack orchestration (SQL Server 2022 + Backend + Frontend)
├── .env.example                 # Environment variable template
├── SECURITY.md                  # Defense-in-depth security summary
├── PROJECT_REPORT.md            # Complete capstone report covering all 8 phases
├── PRICING_CALCULATOR_REPORT.md # Azure Pricing Calculator breakdown & optimization guide
└── PRESENTATION_SCRIPT.md       # 16-17 min recorded video walkthrough script
```

---

## Quick Start (Local Development & Testing)

### 1. Run Unit Tests (No Azure Account Required)
```bash
# Backend unit tests
cd backend && npm test

# Frontend utility unit tests
cd ../frontend && npm test
```

### 2. Run Full Stack Locally with Docker Compose
```bash
cp .env.example .env
# Edit .env with local passwords
docker compose up --build
```
- Frontend Storefront: `http://localhost:8080`
- Backend API & Health: `http://localhost:5000/health/ready`

### 3. Provision Azure Infrastructure with Terraform
```bash
cd infra
cp terraform.tfvars.example terraform.tfvars
# Update alert_email, environment, and unique ACR/Key Vault names
az login
terraform init
terraform plan -out=tfplan
terraform apply tfplan
```

### 4. Git Flow Branching Strategy
- `main`: Production-ready releases; triggers Staging → **Manual Approval Gate** → Production deployment.
- `develop`: Integration branch; triggers CI, Trivy scan, ACR push, and Staging auto-deployment.
- `feature/*`: Short-lived feature branches merged via PR into `develop` (requires passing CI + PR review).
- `release/*` / `hotfix/*`: Stabilization and emergency patches promoted to `main` and back-merged to `develop`.

---

## Deliverables Index

| Deliverable | File |
| :--- | :--- |
| Comprehensive Project Report | [PROJECT_REPORT.md](PROJECT_REPORT.md) |
| Azure Pricing Calculator Report | [PRICING_CALCULATOR_REPORT.md](PRICING_CALCULATOR_REPORT.md) |
| Recorded Video Script (16–17 min) | [PRESENTATION_SCRIPT.md](PRESENTATION_SCRIPT.md) |
| Security Hardening Summary | [SECURITY.md](SECURITY.md) |
| Azure DevOps Pipeline | [azure-pipelines.yml](azure-pipelines.yml) |
| Jenkins Pipeline | [Jenkinsfile](Jenkinsfile) |
| Terraform IaC | [infra/main.tf](infra/main.tf) |
| AKS Kustomize Manifests | [k8s/base/kustomization.yaml](k8s/base/kustomization.yaml) |
