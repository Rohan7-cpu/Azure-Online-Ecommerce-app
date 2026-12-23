# CloudMart — Live Deployment Guide (Azure Cloud Shell + Azure Repos + Azure DevOps)

Tailored for **Azure for Students / Free Trial** (lowest cost, zero local installs).

> **Important Cost Safety:** Always run `terraform destroy` (Step 9) after recording your video and taking screenshots so you keep your remaining credit.

---

## Step 1: Create Your Azure DevOps Org & Repo
1. Open **[https://dev.azure.com](https://dev.azure.com)** and sign in with the **same Microsoft account** as your Azure subscription.
2. Create an Organization (if you don't have one yet), then create a **New Project**:
   - Name: **`CloudMart-DevOps`**
   - Visibility: Private
3. Go to **Repos → Files** and copy the **HTTPS clone URL** (looks like `https://dev.azure.com/<org>/CloudMart-DevOps/_git/CloudMart-DevOps`).
4. Push your local code from VS Code's terminal on your laptop:
   ```powershell
   cd D:\ecommerce-devops-capstone
   git remote add origin <PASTE_AZURE_REPOS_HTTPS_URL>
   git push -u origin main
   git push -u origin develop
   ```
5. Set up **Branch Policies (PR Workflows)** in Azure DevOps:
   - Go to **Repos → Branches → `main` → `...` → Branch policies**:
     - Enable **Require a minimum number of reviewers** (1)
     - Enable **Check for linked work items** (optional)
     - Later (after Step 6), add **Build validation** pointing to your pipeline!

---

## Step 2: Open Azure Cloud Shell (Bash)
1. Open **[https://portal.azure.com](https://portal.azure.com)**.
2. Click the **Cloud Shell** icon (`>_`) in the top toolbar → choose **Bash**.
3. Verify pre-installed tools and active subscription:
   ```bash
   az account show --query "{name:name, id:id, tenantId:tenantId}" -o table
   terraform version
   kubectl version --client
   helm version
   ```
4. Clone your Azure Repo inside Cloud Shell (or click **Upload/Download files** if needed):
   ```bash
   git clone <PASTE_AZURE_REPOS_HTTPS_URL> cloudmart
   cd cloudmart
   git checkout develop
   ```

---

## Step 3: Provision Azure Infrastructure with Terraform (Lowest-Cost Student Tier)
1. Copy the student preset into `terraform.tfvars`:
   ```bash
   cd ~/cloudmart/infra
   cp terraform.tfvars.student terraform.tfvars
   nano terraform.tfvars
   ```
   - Change `project_name` to something **globally unique** (lowercase letters & digits only, e.g., `cmrohan26`).
   - Save & exit (`Ctrl + O`, `Enter`, `Ctrl + X`).
2. Run Terraform:
   ```bash
   terraform init
   terraform validate
   terraform plan -out=tfplan
   terraform apply tfplan
   ```
3. Save your outputs (takes ~5–8 minutes for AKS):
   ```bash
   terraform output
   export RG=$(terraform output -raw resource_group_name)
   export AKS=$(terraform output -raw aks_cluster_name)
   export ACR_SERVER=$(terraform output -raw acr_login_server)
   export ACR_NAME=${ACR_SERVER%%.*}
   export KV_NAME=$(terraform output -raw key_vault_uri | sed 's|https://||; s|\.vault\.azure\.net/||')
   export KV_CLIENT_ID=$(terraform output -raw aks_key_vault_identity_client_id)
   export TENANT_ID=$(az account show --query tenantId -o tsv)
   export APPINSIGHTS_CS=$(terraform output -raw app_insights_connection_string)
   echo "RG=$RG AKS=$AKS ACR=$ACR_SERVER KV=$KV_NAME"
   ```

---

## Step 4: Initialize Azure SQL Schema & Verify Key Vault Secrets
Terraform automatically generates a strong SQL password and stores **`azure-sql-server`**, **`azure-sql-password`**, and **`appinsights-connection-string`** inside Azure Key Vault. Add `jwt-secret` and apply the T-SQL schema:
```bash
export SQL_SERVER=$(terraform output -raw azure_sql_server_fqdn)
export SQL_DB=$(terraform output -raw azure_sql_database_name)
export SQL_USER=$(terraform output -raw azure_sql_admin_username)
export SQL_PASS=$(az keyvault secret show --vault-name "$KV_NAME" --name azure-sql-password --query value -o tsv)

az keyvault secret set --vault-name "$KV_NAME" --name jwt-secret --value "$(openssl rand -hex 32)"

# Verify all 4 secrets exist in Key Vault
az keyvault secret list --vault-name "$KV_NAME" --query "[].name" -o table

# Run backend/src/db/schema.sql against Azure SQL Database (or paste into Azure Portal -> SQL Database -> Query editor)
sqlcmd -S "$SQL_SERVER" -d "$SQL_DB" -U "$SQL_USER" -P "$SQL_PASS" -i ~/cloudmart/backend/src/db/schema.sql
```

---

## Step 5: Build & Push Docker Images Straight to ACR (No Local Docker Needed!)
`az acr build` builds both Dockerfiles in the cloud inside Azure Container Registry:
```bash
cd ~/cloudmart
az acr build --registry "$ACR_NAME" --image cloudmart-backend:1.0.0 --image cloudmart-backend:latest ./backend
az acr build --registry "$ACR_NAME" --image cloudmart-frontend:1.0.0 --image cloudmart-frontend:latest ./frontend
az acr repository list --name "$ACR_NAME" -o table
```

---

## Step 6: Connect AKS, Install Ingress & Update Manifest Placeholders
```bash
az aks get-credentials --resource-group "$RG" --name "$AKS" --overwrite-existing
kubectl get nodes

# Apply restricted Pod Security namespaces (staging & production)
kubectl apply -f ~/cloudmart/k8s/base/namespaces.yaml

# Install NGINX Ingress Controller
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm repo update
helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx --create-namespace

# Plug your real ACR, Key Vault, Identity Client ID & Tenant ID into the repo manifests
sed -i "s|<REPLACE_WITH_AKS_KEYVAULT_IDENTITY_CLIENT_ID>|$KV_CLIENT_ID|g" ~/cloudmart/k8s/base/secret-provider-class.yaml
sed -i "s|<REPLACE_WITH_AZURE_TENANT_ID>|$TENANT_ID|g" ~/cloudmart/k8s/base/secret-provider-class.yaml
sed -i "s|kv-cloudmart-prod|$KV_NAME|g" ~/cloudmart/k8s/base/secret-provider-class.yaml
sed -i "s|acrcloudmartprod.azurecr.io|$ACR_SERVER|g" ~/cloudmart/k8s/base/backend-deployment.yaml ~/cloudmart/k8s/base/frontend-deployment.yaml ~/cloudmart/azure-pipelines.yml
sed -i "s|aks-cloudmart-prod|$AKS|g" ~/cloudmart/azure-pipelines.yml
sed -i "s|rg-cloudmart-prod|$RG|g" ~/cloudmart/azure-pipelines.yml

# Deploy Staging first to verify everything comes up Healthy
kubectl apply -k ~/cloudmart/k8s/overlays/staging
kubectl rollout status deployment/cloudmart-backend -n staging --timeout=180s
kubectl rollout status deployment/cloudmart-frontend -n staging --timeout=180s
kubectl get pods,svc,ingress,hpa -n staging
```
Commit & push those updated placeholder names back to Azure Repos (no secrets are in those files):
```bash
cd ~/cloudmart
git add k8s/base/ azure-pipelines.yml
git commit -m "chore: bind Azure resource names for AKS, ACR, and Key Vault"
git push origin develop
```

---

## Step 7: Wire Up Azure DevOps Service Connections, Environments & Pipeline
1. **Service Connections** (*Project Settings → Service connections → New service connection*):
   - **Azure Resource Manager** (Workload Identity / Automatic) → name: **`sc-azure-cloudmart`**, scope: `$RG`.
   - **Docker Registry → Azure Container Registry** → name: **`sc-acr-cloudmart`**, registry: `$ACR_NAME`.
2. **Environments** (*Pipelines → Environments → New environment*):
   - **`cloudmart-staging`** (no manual approval — auto-deploys).
   - **`cloudmart-production`** → **Approvals and checks → + Approvals** → add yourself as approver.
3. **Create Pipeline** (*Pipelines → New pipeline*):
   - Select **Azure Repos Git** → `CloudMart-DevOps` → **Existing Azure Pipelines YAML file** → `/azure-pipelines.yml` → **Run**.
4. **Capture Screenshots for Your Report & Video:**
   - All 4 pipeline stages green (`BuildAndTest`, `ContainerBuildAndScan` + `trivy-security-reports` artifact, `DeployStaging`, `DeployProduction` waiting for/passing manual approval!).

---

## Step 8: Verify Monitoring, Alerts & Cost Management (Take Screenshots!)
- **Azure Monitor → Alerts:** verify CPU (>80%) & Memory (>85%) alerts created by Terraform.
- **Application Insights → Live Metrics / Transaction Search:** place a test order on the site and show `OrderConfirmed`.
- **Log Analytics Workspace → Logs:** run:
  ```kusto
  KubePodInventory | where Namespace in ("staging", "production") | take 20
  ```
- **Cost Management + Billing → Budgets:** screenshot `budget-<name>-monthly` ($50/mo cap with 50% / 80% / 100% alerts).

---

## Step 9: Clean Up After Submission (Protects Your Student Credit!)
```bash
cd ~/cloudmart/infra
terraform destroy
```
