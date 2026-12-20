/**
 * Centralized configuration loader.
 * In AKS, secrets are mounted from Azure Key Vault via the Secrets Store CSI driver
 * or injected as environment variables from Kubernetes Secrets synced with Key Vault.
 */
function loadConfig(env = process.env) {
  return {
    port: Number.parseInt(env.PORT || '5000', 10),
    nodeEnv: env.NODE_ENV || 'development',
    serviceName: env.SERVICE_NAME || 'cloudmart-backend',
    apiVersion: env.API_VERSION || '1.0.0',
    corsOrigin: env.CORS_ORIGIN || '*',
    dbHost: env.DB_HOST || 'localhost',
    dbPort: Number.parseInt(env.DB_PORT || '5432', 10),
    dbName: env.DB_NAME || 'cloudmart',
    dbUser: env.DB_USER || 'cloudmart_app',
    dbPassword: env.DB_PASSWORD || '',
    jwtSecret: env.JWT_SECRET || '',
    appInsightsConnectionString: env.APPLICATIONINSIGHTS_CONNECTION_STRING || '',
    keyVaultUrl: env.AZURE_KEY_VAULT_URL || '',
    secretsMountPath: env.SECRETS_MOUNT_PATH || '/mnt/secrets-store'
  };
}

module.exports = { loadConfig };
