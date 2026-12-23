variable "project_name" {
  description = "Short prefix for naming Azure resources."
  type        = string
  default     = "cloudmart"
}

variable "environment" {
  description = "Deployment environment (dev, staging, prod)."
  type        = string
  default     = "prod"
}

variable "location" {
  description = "Primary Azure region."
  type        = string
  default     = "eastus"
}

variable "vnet_address_space" {
  description = "CIDR range for the virtual network."
  type        = list(string)
  default     = ["10.20.0.0/16"]
}

variable "aks_subnet_prefix" {
  description = "CIDR range for AKS worker nodes."
  type        = string
  default     = "10.20.1.0/24"
}

variable "pe_subnet_prefix" {
  description = "CIDR range for private endpoints (Key Vault, ACR, DB)."
  type        = string
  default     = "10.20.2.0/24"
}

variable "aks_node_vm_size" {
  description = "VM SKU for AKS system/default node pool."
  type        = string
  default     = "Standard_D2s_v3"
}

variable "aks_min_nodes" {
  description = "Minimum node count for AKS autoscaler."
  type        = number
  default     = 1
}

variable "aks_max_nodes" {
  description = "Maximum node count for AKS autoscaler."
  type        = number
  default     = 4
}

variable "acr_sku" {
  description = "Azure Container Registry tier (Basic, Standard, Premium)."
  type        = string
  default     = "Standard"
}

variable "sql_admin_username" {
  description = "Administrator login name for Azure SQL Server."
  type        = string
  default     = "cloudadmin"
}

variable "sql_location" {
  description = "Optional separate region for Azure SQL Server if var.location restricts SQL provisioning."
  type        = string
  default     = ""
}

variable "sql_database_name" {
  description = "Database name inside Azure SQL Server."
  type        = string
  default     = "sqldb-cloudmart"
}

variable "sql_sku_name" {
  description = "Azure SQL Database SKU (Basic = 5 DTUs ~$4.99/mo, S0 = 10 DTUs)."
  type        = string
  default     = "Basic"
}

variable "monthly_budget_amount" {
  description = "Monthly Azure Cost Management budget cap in USD."
  type        = number
  default     = 250
}

variable "alert_email" {
  description = "Email address for Azure Monitor & Cost Management alerts."
  type        = string
  default     = "devops-alerts@example.com"
}

variable "tags" {
  description = "Common governance tags applied to all Azure resources."
  type        = map(string)
  default = {
    Project     = "CloudMart-ECommerce"
    ManagedBy   = "Terraform"
    CostCenter  = "DevOps-Capstone"
  }
}
