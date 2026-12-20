const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { loadConfig } = require('./config');
const { initTelemetry } = require('./telemetry');
const { createCatalogService } = require('./services/catalogService');
const { createCartService } = require('./services/cartService');
const { createOrderService } = require('./services/orderService');

function createApp(customConfig) {
  const config = customConfig || loadConfig();
  const telemetry = initTelemetry(config);
  const catalogService = createCatalogService();
  const cartService = createCartService(catalogService);
  const orderService = createOrderService(catalogService, cartService, telemetry);

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '1mb' }));
  if (config.nodeEnv !== 'test') {
    app.use(morgan('combined'));
  }

  // Health & readiness probes for Kubernetes (AKS)
  app.get('/health/live', (_req, res) => {
    res.status(200).json({ status: 'ok', service: config.serviceName });
  });

  app.get('/health/ready', (_req, res) => {
    res.status(200).json({
      status: 'ready',
      service: config.serviceName,
      version: config.apiVersion,
      telemetryEnabled: telemetry.enabled,
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/v1/products', (req, res) => {
    const { category, search } = req.query;
    const products = catalogService.list({ category, search });
    res.json({
      count: products.length,
      categories: catalogService.getCategories(),
      products
    });
  });

  app.get('/api/v1/products/:id', (req, res) => {
    const product = catalogService.getById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.json(product);
  });

  app.get('/api/v1/cart/:sessionId', (req, res) => {
    res.json(cartService.getCart(req.params.sessionId));
  });

  app.post('/api/v1/cart/:sessionId/items', (req, res) => {
    try {
      const { productId, quantity } = req.body || {};
      const cart = cartService.addItem(req.params.sessionId, productId, quantity ?? 1);
      res.status(201).json(cart);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/v1/cart/:sessionId/items/:productId', (req, res) => {
    const cart = cartService.removeItem(req.params.sessionId, req.params.productId);
    res.json(cart);
  });

  app.get('/api/v1/orders', (_req, res) => {
    res.json({ orders: orderService.listOrders() });
  });

  app.post('/api/v1/orders/checkout', (req, res) => {
    try {
      const { sessionId, customer } = req.body || {};
      if (!sessionId) {
        return res.status(400).json({ error: 'sessionId is required' });
      }
      const order = orderService.checkout(sessionId, customer);
      return res.status(201).json(order);
    } catch (err) {
      telemetry.trackException(err, { route: '/api/v1/orders/checkout' });
      return res.status(400).json({ error: err.message });
    }
  });

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    telemetry.trackException(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
