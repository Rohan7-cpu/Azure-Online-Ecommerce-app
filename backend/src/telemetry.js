/**
 * Azure Application Insights telemetry wrapper.
 * Safely initializes Application Insights when APPLICATIONINSIGHTS_CONNECTION_STRING is configured,
 * and falls back to structured JSON stdout logging for local development and CI tests.
 */
function initTelemetry(config) {
  let client = null;

  if (config.appInsightsConnectionString) {
    try {
      const appInsights = require('applicationinsights');
      appInsights
        .setup(config.appInsightsConnectionString)
        .setAutoCollectRequests(true)
        .setAutoCollectPerformance(true, true)
        .setAutoCollectExceptions(true)
        .setAutoCollectDependencies(true)
        .setAutoCollectConsole(true, true)
        .setUseDiskRetryCaching(true)
        .setSendLiveMetrics(true);

      appInsights.defaultClient.context.tags[
        appInsights.defaultClient.context.keys.cloudRole
      ] = config.serviceName;

      appInsights.start();
      client = appInsights.defaultClient;
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'Application Insights SDK unavailable; falling back to stdout telemetry',
          error: err.message
        })
      );
    }
  }

  return {
    enabled: Boolean(client),
    trackEvent(name, properties = {}) {
      if (client) {
        client.trackEvent({ name, properties });
      }
      if (config.nodeEnv !== 'test') {
        console.log(JSON.stringify({ type: 'event', name, properties, ts: new Date().toISOString() }));
      }
    },
    trackMetric(name, value, properties = {}) {
      if (client) {
        client.trackMetric({ name, value, properties });
      }
    },
    trackException(error, properties = {}) {
      if (client) {
        client.trackException({ exception: error, properties });
      }
      console.error(
        JSON.stringify({
          type: 'exception',
          message: error.message,
          properties,
          ts: new Date().toISOString()
        })
      );
    }
  };
}

module.exports = { initTelemetry };
