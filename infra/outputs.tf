output "resource_group_name" {
  description = "Name of the provisioned resource group."
  value       = azurerm_resource_group.main.name
}

output "acr_login_server" {
  description = "Login server URL for Azure Container Registry."
  value       = azurerm_container_registry.main.login_server
}

output "aks_cluster_name" {
  description = "Name of the AKS cluster."
  value       = azurerm_kubernetes_cluster.main.name
}

output "aks_key_vault_identity_client_id" {
  description = "Client ID to plug into k8s/base/secret-provider-class.yaml."
  value       = azurerm_kubernetes_cluster.main.key_vault_secrets_provider[0].secret_identity[0].client_id
}

output "key_vault_uri" {
  description = "URI of Azure Key Vault."
  value       = azurerm_key_vault.main.vault_uri
}

output "log_analytics_workspace_id" {
  description = "Resource ID of Log Analytics workspace."
  value       = azurerm_log_analytics_workspace.main.id
}

output "app_insights_connection_string" {
  description = "Connection string stored in Azure Key Vault as appinsights-connection-string."
  value       = azurerm_application_insights.main.connection_string
  sensitive   = true
}

output "azure_sql_server_fqdn" {
  description = "Fully qualified domain name of the Azure SQL Server."
  value       = azurerm_mssql_server.main.fully_qualified_domain_name
}

output "azure_sql_database_name" {
  description = "Name of the Azure SQL Database."
  value       = azurerm_mssql_database.main.name
}

output "azure_sql_admin_username" {
  description = "Administrator login name for Azure SQL Server."
  value       = azurerm_mssql_server.main.administrator_login
}
