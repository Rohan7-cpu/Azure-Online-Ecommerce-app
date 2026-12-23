/**
 * Centralized configuration loader.
 * In AKS, secrets are mounted from Azure Key Vault via the Secrets Store CSI driver
 * and injected as environment variables from Kubernetes Secrets synced with Key Vault.
 */
function loadConfig(env = process.env) {
  return {
    port: Number.parseInt(env.PORT || '5000', 10),
    nodeEnv: env.NODE_ENV || 'development',
    serviceName: env.SERVICE_NAME || 'cloudmart-backend',
    apiVersion: env.API_VERSION || '1.0.0',
    corsOrigin: env.CORS_ORIGIN || '*',
    // Azure SQL Database connection settings (falls back to in-memory seed if unset)
    sqlServer: env.AZURE_SQL_SERVER || '',
    sqlPort: Number.parseInt(env.AZURE_SQL_PORT || '1433', 10),
    sqlDatabase: env.AZURE_SQL_DB || 'sqldb-cloudmart',
    sqlUser: env.AZURE_SQL_USER || 'cloudadmin',
    sqlPassword: env.AZURE_SQL_PASSWORD || '',
    sqlEncrypt: (env.AZURE_SQL_ENCRYPT || 'true').toLowerCase() !== 'false',
    jwtSecret: env.JWT_SECRET || '',
    appInsightsConnectionString: env.APPLICATIONINSIGHTS_CONNECTION_STRING || '',
    keyVaultUrl: env.AZURE_KEY_VAULT_URL || '',
    secretsMountPath: env.SECRETS_MOUNT_PATH || '/mnt/secrets-store'
  };
}

module.exports = { loadConfig };
