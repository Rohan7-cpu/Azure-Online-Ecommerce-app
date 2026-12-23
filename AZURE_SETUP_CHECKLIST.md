# Azure End-to-End Setup & Deployment Checklist

This checklist takes **CloudMart (`D:\ecommerce-devops-capstone`)** from running on `localhost` to a live deployment across **Azure DevOps Pipelines, ACR, AKS, VNet/NSGs, Key Vault, Azure Monitor / App Insights / Log Analytics, and Azure Cost Management**.

---

## 1. Install Required Local CLIs (Windows PowerShell)
Currently installed on this laptop: `node v20`, `npm 11`, `git`, `VS Code`, `Visual Studio 2022`.  
Install these before running cloud provisioning/container commands locally:

```powershell
winget install Microsoft.AzureCLI
winget install Hashicorp.Terraform
winget install Kubernetes.kubectl
winget install Helm.Helm
winget install Docker.DockerDesktop
```
Close and reopen VS Code after installation.

---

## 2. Provision Azure Infrastructure with Terraform (`infra/`)
```powershell
az login
az account set --subscription "<YOUR_SUBSCRIPTION_ID>"

cd D:\ecommerce-devops-capstone\infra
Copy-Item terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars: set a globally unique project_name if acrcloudmartprod / kv-cloudmart-prod are taken,
# and set alert_email to your email address.

terraform init
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
```
Save these outputs after `terraform apply`:
```powershell
terraform output
terraform output -raw app_insights_connection_string
```

---

## 3. Store Secrets in Azure Key Vault
Terraform automatically stores `azure-sql-server`, `azure-sql-password` (randomly generated), and `appinsights-connection-string` in Azure Key Vault. Add your JWT secret:
```powershell
az keyvault secret set --vault-name kv-cloudmart-prod --name jwt-secret --value "<RANDOM_64_CHAR_SECRET>"
```
Initialize the **Azure SQL Database** schema (`backend/src/db/schema.sql`) using the **Azure Portal Query Editor** or `sqlcmd`:
```powershell
sqlcmd -S <AZURE_SQL_SERVER_FQDN> -d sqldb-cloudmart -U cloudadmin -P "<AZURE_SQL_PASSWORD>" -i D:\ecommerce-devops-capstone\backend\src\db\schema.sql
```
Update `k8s/base/secret-provider-class.yaml`:
- `userAssignedIdentityID` → `terraform output -raw aks_key_vault_identity_client_id`
- `tenantId` → `az account show --query tenantId -o tsv`
- `keyvaultName` → match your created Key Vault name

---

## 4. Prepare AKS (Ingress + Restricted Namespaces)
```powershell
az aks get-credentials --resource-group rg-cloudmart-prod --name aks-cloudmart-prod --overwrite-existing
kubectl apply -f D:\ecommerce-devops-capstone\k8s\base\namespaces.yaml

helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update
helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx `
  --namespace ingress-nginx --create-namespace
```

---

## 5. Push Repo to Azure Repos (or GitHub)
```powershell
cd D:\ecommerce-devops-capstone
git remote add origin <YOUR_AZURE_REPOS_OR_GITHUB_URL>
git push -u origin main
git push -u origin develop
```

---

## 6. Configure Azure DevOps Pipelines (`azure-pipelines.yml`)
1. Open [https://dev.azure.com](https://dev.azure.com) → Create Project **`CloudMart-DevOps`**.
2. **Project Settings → Service connections → New service connection:**
   - **Azure Resource Manager** → name it **`sc-azure-cloudmart`** (scoped to `rg-cloudmart-prod`).
   - **Docker Registry (Azure Container Registry)** → name it **`sc-acr-cloudmart`** (pointing to `acrcloudmartprod.azurecr.io`).
3. **Pipelines → Environments → New environment:**
   - Create **`cloudmart-staging`** (no manual gate — auto-deploys from `develop` and `main`).
   - Create **`cloudmart-production`** → **Approvals and checks → + Approvals** → add yourself/reviewer as required approver.
4. **Pipelines → New pipeline** → choose your repo → **Existing Azure Pipelines YAML file** → `/azure-pipelines.yml` → **Save and run**.
5. Verify the 4 stages execute:
   - `BuildAndTest` (unit tests, lint, `npm audit`, publishes artifacts)
   - `ContainerBuildAndScan` (Docker build, **Trivy** scan + published security report artifact, ACR push)
   - `DeployStaging` (deploys to AKS `staging` namespace)
   - `DeployProduction` (**waits for manual approval**, then deploys to AKS `production` namespace)

---

## 7. Verify Monitoring & Cost Management
- **Azure Monitor → Alerts:** Confirm `alert-aks-cpu-high-cloudmart-prod` (>80% CPU) and `alert-aks-mem-high-cloudmart-prod` (>85% memory) are enabled.
- **Application Insights → Live Metrics:** Hit the storefront and confirm `OrderConfirmed` custom events and `OrderRevenue` metrics appear after checkout.
- **Cost Management → Budgets:** Confirm `budget-cloudmart-prod-monthly` ($250/mo, alerts at 50% / 80% Actual and 100% Forecasted).
- **Cost Management Cleanup (Important after demo/grading!):**
  ```powershell
  cd D:\ecommerce-devops-capstone\infra
  terraform destroy
  ```
