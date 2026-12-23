const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { loadConfig } = require('./config');
const { initTelemetry } = require('./telemetry');
const { createAzureSqlClient } = require('./db/azureSql');
const { createCatalogService } = require('./services/catalogService');
const { createCartService } = require('./services/cartService');
const { createOrderService } = require('./services/orderService');

function createApp(customConfig) {
  const config = customConfig || loadConfig();
  const telemetry = initTelemetry(config);
  const sqlClient = createAzureSqlClient(config);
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

  app.get('/health/ready', async (_req, res) => {
    const database = await sqlClient.ping();
    const isHealthy = database.status !== 'error';
    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'ready' : 'degraded',
      service: config.serviceName,
      version: config.apiVersion,
      database,
      telemetryEnabled: telemetry.enabled,
      timestamp: new Date().toISOString()
    });
  });

  app.get('/api/v1/products', async (req, res, next) => {
    try {
      const { category, search } = req.query;
      if (sqlClient.enabled) {
        const [products, categories] = await Promise.all([
          sqlClient.listProducts({ category, search }),
          sqlClient.getCategories()
        ]);
        return res.json({ count: products.length, categories, products });
      }
      const products = catalogService.list({ category, search });
      return res.json({
        count: products.length,
        categories: catalogService.getCategories(),
        products
      });
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/v1/products/:id', async (req, res, next) => {
    try {
      const product = sqlClient.enabled
        ? await sqlClient.getProductById(req.params.id)
        : catalogService.getById(req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      return res.json(product);
    } catch (err) {
      return next(err);
    }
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

  app.get('/api/v1/orders', async (_req, res, next) => {
    try {
      const orders = sqlClient.enabled
        ? await sqlClient.listOrders()
        : orderService.listOrders();
      return res.json({ orders });
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/v1/orders/checkout', async (req, res) => {
    try {
      const { sessionId, customer } = req.body || {};
      if (!sessionId) {
        return res.status(400).json({ error: 'sessionId is required' });
      }
      if (sqlClient.enabled) {
        if (!customer || !customer.email || !customer.name) {
          return res.status(400).json({ error: 'Customer name and email are required' });
        }
        const cart = cartService.getCart(sessionId);
        if (cart.items.length === 0) {
          return res.status(400).json({ error: 'Cannot checkout with an empty cart' });
        }
        const crypto = require('node:crypto');
        const order = {
          orderId: `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          status: 'CONFIRMED',
          customer: {
            name: customer.name.trim(),
            email: customer.email.trim().toLowerCase()
          },
          items: cart.items,
          subtotal: cart.subtotal,
          shipping: cart.shipping,
          tax: cart.tax,
          total: cart.total,
          createdAt: new Date().toISOString()
        };
        await sqlClient.saveOrderTransactional(order, sessionId);
        cartService.clearCart(sessionId);
        telemetry.trackEvent('OrderConfirmed', {
          orderId: order.orderId,
          itemCount: cart.itemCount,
          total: String(order.total)
        });
        telemetry.trackMetric('OrderRevenue', order.total);
        return res.status(201).json(order);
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
