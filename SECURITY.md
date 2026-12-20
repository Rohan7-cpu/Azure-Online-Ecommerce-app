# Security Policy & Hardening Summary — CloudMart E-Commerce

## Defense-in-Depth Layers

1. **Source Control & Branch Protection**
   - Protected `main` and `develop` branches requiring PR review via `.github/CODEOWNERS` and green CI status checks.
   - `.gitignore` blocks `.env`, private keys, and Terraform `.tfstate` files from being committed.

2. **Supply Chain & Container Image Scanning**
   - Multi-stage minimal Alpine images (`node:20-alpine`, `nginxinc/nginx-unprivileged:1.27-alpine`).
   - Non-root execution (`USER appuser` / UID `1000` backend, UID `101` frontend).
   - `npm audit --audit-level=high` during CI.
   - **Trivy** container vulnerability scanning in both `azure-pipelines.yml` and `Jenkinsfile` (fails build on `CRITICAL` fixable CVEs).

3. **Secrets Management (Azure Key Vault)**
   - Zero hardcoded credentials in source code, Docker images, or Kubernetes YAML.
   - Azure Key Vault uses **Azure RBAC**, soft-delete (7 days), and purge protection.
   - AKS retrieves secrets via the **Secrets Store CSI Driver** (`k8s/base/secret-provider-class.yaml`) with Managed Identity and 2-minute secret rotation.

4. **AKS Cluster & Pod Security**
   - Azure RBAC enabled on AKS and ACR (`admin_enabled = false`; kubelet pulls via `AcrPull` Managed Identity role).
   - **Pod Security Admission (PSA):** `staging` and `production` namespaces enforce the `restricted` profile (modern replacement for legacy Pod Security Policies deprecated/removed in Kubernetes 1.25+).
   - Hardened container `securityContext`: `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: ["ALL"]`, `seccompProfile: RuntimeDefault`.
   - Least-privilege Kubernetes `Role` / `RoleBinding` and zero-trust `NetworkPolicy` (default deny ingress).

5. **Transport & Network Security**
   - TLS 1.2/1.3 termination at NGINX Ingress (`cert-manager` + Let's Encrypt), `ssl-redirect: "true"`, and rate limiting.
   - VNet subnet segmentation separating AKS nodes (`10.20.1.0/24`) from Private Endpoints (`10.20.2.0/24`) with strict NSGs.
   - HTTP security headers applied by `helmet` (backend) and `nginx.conf` (frontend).
