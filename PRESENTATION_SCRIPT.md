# Recorded Video Presentation Walkthrough Script (16–17 Minutes)

**Project Title:** CloudMart E-Commerce Platform — Automated CI/CD Pipeline on Microsoft Azure  
**Target Duration:** **16 to 17 Minutes** *(strictly exceeds the "no less than 15 minutes" submission requirement while staying well under 20 minutes)*  
**Audience:** Academic Evaluators, DevOps Mentors, and Cloud Architects

---

## Presentation Timing & Segment Breakdown

| Timestamp | Segment | Visual on Screen | Duration |
| :--- | :--- | :--- | :--- |
| **00:00 – 01:30** | 1. Introduction & Problem Statement | Title slide + project goals & tech stack icons | 1m 30s |
| **01:30 – 03:30** | 2. High-Level System & DevOps Architecture | Mermaid architecture diagram from `PROJECT_REPORT.md` | 2m 00s |
| **03:30 – 05:00** | 3. Modular App & Git Flow Workflow | VS Code repo tree, `backend/` & `frontend/`, Git Flow diagram & PR template | 1m 30s |
| **05:00 – 08:00** | 4. CI/CD Pipeline Walkthrough & Execution | `azure-pipelines.yml`, `Jenkinsfile`, live/recorded pipeline run & approval gate | 3m 00s |
| **08:00 – 10:00** | 5. Dockerization & Local Compose Demo | `backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, app demo | 2m 00s |
| **10:00 – 12:00** | 6. Terraform IaC & AKS Deployment | `infra/main.tf`, `k8s/base/` & `overlays/`, `kubectl get pods,svc,ingress,hpa` | 2m 00s |
| **12:00 – 13:45** | 7. Security Strategy (Key Vault, Trivy, RBAC, PSA) | `SECURITY.md`, `secret-provider-class.yaml`, `rbac.yaml`, `pod-security.yaml` | 1m 45s |
| **13:45 – 15:15** | 8. Monitoring, Alerts & Cost Management | `monitoring/alerts-dashboard.json`, Azure Pricing Calculator report ($208.30/mo) | 1m 30s |
| **15:15 – 16:45** | 9. Key Learnings, Challenges & Conclusion | Summary slide, GitHub repository link, future roadmap, Q&A close | 1m 30s |

> **Pacing Tip:** Speak calmly at ~135–145 words per minute and pause 3–5 seconds when switching tabs (VS Code → Azure Portal → Terminal → Browser). That naturally brings the recording into the **16:00–17:30** window.

---

## Detailed Minute-by-Minute Speaking Script

### Segment 1: Introduction & Problem Statement (00:00 – 01:30)
> *"Hello everyone, and welcome to the technical walkthrough of my capstone project: **CloudMart E-Commerce — an automated, end-to-end CI/CD pipeline on Microsoft Azure**. My name is [Your Name], and over the next sixteen minutes I will walk you through the architecture, source control workflow, CI/CD automation using Azure DevOps and Jenkins, containerization with Docker and Azure Container Registry, Kubernetes orchestration on AKS, infrastructure as code with Terraform, security hardening, observability, and cost governance.*
>
> *Traditional e-commerce deployments often rely on manual SSH releases, hardcoded environment credentials, and fragile single-server hosting. Those bottlenecks lead to slow release cycles, configuration drift between staging and production, unexpected downtime during traffic spikes, and poor cloud cost visibility. Our goal in this capstone was to solve all of those challenges by implementing a complete, production-aligned DevOps lifecycle on Azure."*

---

### Segment 2: High-Level System & DevOps Architecture (01:30 – 03:30)
> *"Let's start with the high-level architecture diagram on screen. Moving left to right, developers commit code using **Git Flow** into GitHub or Azure Repos. Every push or pull request triggers a webhook into either **Azure DevOps Pipelines** or **Jenkins**.*
>
> *Stage one runs linting, unit tests, frontend builds, and dependency vulnerability audits with `npm audit`. Stage two builds multi-stage Docker images, scans them with **Trivy** for critical CVEs, and pushes verified images to **Azure Container Registry (ACR)**.*
>
> *From ACR, images automatically deploy to the **staging** namespace in **Azure Kubernetes Service (AKS)** using Kustomize overlays. For releases on the `main` branch, the pipeline pauses at a **manual approval gate** before promoting the exact same immutable image tag to the **production** namespace.*
>
> *Inside Azure, AKS sits inside a segmented Virtual Network (`10.20.0.0/16`) protected by Network Security Groups. Secrets never live in Git or container images—they are stored in **Azure Key Vault** and mounted dynamically via the Secrets Store CSI driver. Telemetry flows to **Application Insights** and **Log Analytics**, while **Azure Cost Management** enforces a monthly budget cap with automated alerts. Finally, every core Azure resource is provisioned reproducibly with **Terraform** inside the `infra/` directory."*

---

### Segment 3: Modular Application & Git Flow Workflow (03:30 – 05:00)
> *"Switching to VS Code, let's examine the modular repository structure. The application is cleanly separated into `backend/` and `frontend/`.*
>
> *In `backend/`, we built a Node.js 20 and Express REST API organized into dedicated modules: `config.js` for environment loading, `telemetry.js` for Application Insights instrumentation, and three domain services—`catalogService.js`, `cartService.js`, and `orderService.js`. It also exposes Kubernetes-native `/health/live` and `/health/ready` probe endpoints. Unit tests in `backend/tests/services.test.js` validate filtering, tax and free-shipping logic, stock enforcement, order confirmation, and telemetry emission using Node 20's built-in test runner.*
>
> *In `frontend/`, we have a React 18 (Create React App) single-page application featuring category filtering, search, product cards, a slide-out cart drawer, and an express checkout flow.*
>
> *For source control, we follow **Git Flow**: short-lived `feature/*` branches merge via Pull Request into `develop`, requiring code review via `.github/CODEOWNERS` and green CI checks. Completed features are promoted from `release/*` or `develop` into `main`, which triggers the staging-to-production release flow. Our `.github/PULL_REQUEST_TEMPLATE.md` ensures every contributor verifies tests, secret hygiene, and cost impact before merging."*

---

### Segment 4: CI/CD Pipeline Walkthrough & Execution (05:00 – 08:00)
> *"Now let's walk through both pipeline definitions—first `azure-pipelines.yml`, then `Jenkinsfile`.*
>
> *In `azure-pipelines.yml`, we trigger on `main` and `develop`. Stage 1 (`BuildAndTest`) runs parallel jobs for backend linting, unit tests, and `npm audit`, plus frontend Jest tests and React production build. It publishes build artifacts including `frontend-build` and `k8s-manifests`.*
>
> *Stage 2 (`ContainerBuildAndScan`) authenticates to ACR, builds tagged images using the immutable `$(Build.BuildId)`, runs **Trivy** failing on fixable `CRITICAL` vulnerabilities, and pushes both the build tag and `latest` tag to ACR.*
>
> *Stage 3 (`DeployStaging`) uses `AzureCLI@2` and Kustomize to update image tags in `k8s/overlays/staging`, apply manifests, and verify `kubectl rollout status`.*
>
> *Stage 4 (`DeployProduction`) runs exclusively on `main` and targets the `cloudmart-production` Azure DevOps Environment. That environment is configured with a manual approval check, meaning an authorized release manager must inspect staging and click Approve before production rolls out.*
>
> *Alongside Azure DevOps, our `Jenkinsfile` implements the exact same lifecycle declaratively for Jenkins—using `githubPush()` webhook triggers, parallel CI stages, `withCredentials` for ACR and Azure Service Principal login, Trivy scanning, Kustomize deployments, an interactive `input` step with a 24-hour timeout for production approval, and `post` cleanup with `docker logout` and `cleanWs()`."*
>
> *(Demo Cue: Run `cd backend && npm test` and `cd frontend && npm test` live in the terminal to show all unit tests passing, then show your Azure DevOps / Jenkins pipeline run screen or YAML stages.)*

---

### Segment 5: Dockerization & Local Compose Demo (08:00 – 10:00)
> *"Let's look at how we containerized the application in Phase 4.*
>
> *In `backend/Dockerfile`, we use a **multi-stage build** starting from `node:20-alpine`. Stage one installs only production dependencies (`npm ci --omit=dev`). Stage two creates a dedicated non-root user (`appuser`), copies only `node_modules`, `package.json`, and `src/`, defines a native `HEALTHCHECK` against `/health/live`, and starts `node src/server.js`.*
>
> *In `frontend/Dockerfile`, stage one builds the React production bundle using `react-scripts build`. Stage two copies only the compiled static files into `nginxinc/nginx-unprivileged:1.27-alpine`, listening on port `8080` as non-root UID `101`. Our custom `nginx.conf` handles SPA fallback routing, adds security headers like `X-Frame-Options` and `X-Content-Type-Options`, exposes `/healthz`, and reverse-proxies `/api/` to the backend.*
>
> *For local developer onboarding, `docker-compose.yml` wires together SQL Server 2022 (T-SQL compatible with Azure SQL Database), the backend API, and the frontend storefront on a dedicated bridge network with healthcheck-ordered startup dependencies (`condition: service_healthy`). Developers simply copy `.env.example` to `.env` and run `docker compose up --build`."*

---

### Segment 6: Terraform IaC & AKS Deployment (10:00 – 12:00)
> *"Moving to Infrastructure as Code in Phase 6, let's inspect the `infra/` folder. We chose **Terraform** with the `azurerm` provider (`~> 4.0`) and documented a remote Azure Storage backend block for team state locking.*
>
> *Inside `infra/main.tf`, a single `terraform apply` provisions eight core components: the resource group, a VNet with separate AKS and Private Endpoint subnets plus strict NSGs, a Log Analytics workspace capped at 1 GB per day, Application Insights, ACR with admin access disabled, Azure Key Vault with RBAC and purge protection, the AKS cluster with autoscaling from 1 to 4 nodes, and both our Azure Monitor CPU alert and monthly Consumption Budget alert.*
>
> *Notice the least-privilege IAM role assignments at the bottom: Terraform automatically grants the AKS kubelet identity `AcrPull` on ACR, and grants the Key Vault CSI add-on identity `Key Vault Secrets User` on Key Vault—eliminating manual secrets distribution.*
>
> *In `k8s/`, we use **Kustomize** to avoid duplicating YAML across environments. `k8s/base/` defines our Deployments, ClusterIP Services, TLS-enabled NGINX Ingress, HorizontalPodAutoscalers scaling from 2 to 8 backend pods at 70% CPU, RBAC, NetworkPolicies, and the Key Vault `SecretProviderClass`. Then `k8s/overlays/staging` scales replicas down to 1 with a staging hostname, while `k8s/overlays/production` runs 3 backend replicas and 2 frontend replicas with zero-downtime `RollingUpdate` (`maxUnavailable: 0`)."*

---

### Segment 7: Security Strategy (12:00 – 13:45)
> *"Security is embedded at every layer—what we call defense-in-depth.*
>
> *First, **Supply Chain**: minimal Alpine images, `npm audit`, and Trivy scanning stop critical known vulnerabilities before images even reach ACR.*
>
> *Second, **Secrets Management**: database passwords, JWT keys, and the Application Insights connection string live solely inside **Azure Key Vault**. The Secrets Store CSI driver mounts them into pods and rotates them every two minutes.*
>
> *Third, **Cluster & Pod Security**: AKS enforces Azure AD RBAC. Each pod uses a dedicated `ServiceAccount` with a minimal `Role` and `automountServiceAccountToken: false`. While legacy **Pod Security Policies (PSP)** were removed in Kubernetes 1.25, we enforce the modern replacement—**Pod Security Admission (`restricted`)**—directly on both `staging` and `production` namespaces, paired with container-level `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, and `capabilities.drop: ["ALL"]`.*
>
> *Fourth, **Network Security**: our default-deny `NetworkPolicy` allows traffic to the frontend only from `ingress-nginx`, and traffic to the backend only from the frontend or ingress. External traffic is encrypted via TLS 1.3 with rate limiting at NGINX Ingress."*

---

### Segment 8: Monitoring, Alerts & Cost Management (13:45 – 15:15)
> *"In Phase 8, we focused on observability and FinOps cost governance.*
>
> *In `backend/src/telemetry.js`, Application Insights automatically captures HTTP request rates, latencies, dependencies, and exceptions—and gracefully falls back to structured JSON logs locally when no connection string is set. Whenever an order is confirmed, it emits custom `OrderConfirmed` events and `OrderRevenue` metrics so engineering and business teams share one view.*
>
> *In `monitoring/alerts-dashboard.json`, we define six key observability panels and alert rules: AKS node CPU above 80%, node memory above 85%, HTTP 5xx spikes, P95 latency over 1,000 ms, custom order counts, and pod restart loop detection.*
>
> *Turning to `PRICING_CALCULATOR_REPORT.md`, our **Baseline Production** estimate in East US totals approximately **$208.30 per month**—driven mainly by two `Standard_D2s_v3` AKS nodes ($140.16), managed disks ($9.60), ACR Standard ($20.00), Azure SQL Database Basic ($4.99), Standard Load Balancer ($21.90), Key Vault ($0.15), and Log Analytics beyond the 5 GB free tier ($11.50). We also compare a minimal Dev/Demo tier (~$103/mo) and a Scaled HA tier (~$562/mo).*
>
> *To prevent bill shock, Terraform configures a **$250 monthly budget** with email alerts at 50% actual, 80% actual, and 100% forecasted spend, plus a 1 GB daily ingestion cap on Log Analytics. Further optimizations like 1-year Reserved Instances, Spot node pools, and off-hours staging shutdowns can reduce costs by 30 to 65 percent."*

---

### Segment 9: Key Learnings, Challenges & Conclusion (15:15 – 16:45)
> *"To wrap up, let's summarize our key learnings and outcomes.*
>
> *First, separating infrastructure (`infra/`), deployment overlays (`k8s/`), and application code (`frontend/` and `backend/`) dramatically simplifies maintenance and lets every change flow through version control and PR review.*
>
> *Second, adopting modern Kubernetes standards—like Pod Security Admission over deprecated PSPs, Workload/Managed Identities over ACR admin passwords, and Kustomize overlays over copy-pasted YAML—makes the architecture genuinely aligned with real-world cloud engineering.*
>
> *Third, building cost guardrails directly into Terraform alongside monitoring ensures FinOps is treated as code from day one, not as an afterthought.*
>
> *Looking ahead, natural next steps include adding Azure Cache for Redis for product catalog caching, Azure Front Door/CDN for global static asset delivery, and GitOps reconciliation using Argo CD or Flux.*
>
> *All source code, Dockerfiles, Azure DevOps and Jenkins pipelines, Terraform modules, Kubernetes manifests, the complete project report, and the pricing breakdown are available in the GitHub repository linked on screen. Thank you very much for watching!"*
