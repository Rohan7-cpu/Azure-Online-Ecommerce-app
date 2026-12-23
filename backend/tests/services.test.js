const test = require('node:test');
const assert = require('node:assert/strict');
const { createCatalogService } = require('../src/services/catalogService');
const { createCartService } = require('../src/services/cartService');
const { createOrderService } = require('../src/services/orderService');

test('CatalogService lists and filters products by category and search query', () => {
  const catalog = createCatalogService();
  const all = catalog.list();
  assert.ok(all.length >= 6);

  const electronics = catalog.list({ category: 'Electronics' });
  assert.ok(electronics.length > 0);
  assert.ok(electronics.every((p) => p.category === 'Electronics'));

  const search = catalog.list({ search: 'keyboard' });
  assert.equal(search.length, 1);
  assert.equal(search[0].id, 'prod-102');
});

test('CartService calculates totals, free shipping threshold, and tax accurately', () => {
  const catalog = createCatalogService();
  const cartService = createCartService(catalog);

  // Below $100 free shipping threshold ($34.50)
  let cart = cartService.addItem('sess-1', 'prod-106', 1);
  assert.equal(cart.subtotal, 34.5);
  assert.equal(cart.shipping, 9.99);
  assert.equal(cart.tax, 2.76);
  assert.equal(cart.total, 47.25);

  // Add headphones ($149.99) -> triggers free shipping
  cart = cartService.addItem('sess-1', 'prod-101', 1);
  assert.equal(cart.shipping, 0);
  assert.equal(cart.itemCount, 2);
});

test('CartService rejects quantities exceeding available stock', () => {
  const catalog = createCatalogService();
  const cartService = createCartService(catalog);

  assert.throws(
    () => cartService.addItem('sess-2', 'prod-103', 999),
    /Only \d+ units available/
  );
});

test('OrderService reserves stock, confirms order, clears cart, and emits telemetry', () => {
  const events = [];
  const metrics = [];
  const telemetry = {
    trackEvent: (name, props) => events.push({ name, props }),
    trackMetric: (name, val) => metrics.push({ name, val })
  };

  const catalog = createCatalogService();
  const cartService = createCartService(catalog);
  const orderService = createOrderService(catalog, cartService, telemetry);

  const beforeStock = catalog.getById('prod-104').stock;
  cartService.addItem('sess-3', 'prod-104', 2);

  const order = orderService.checkout('sess-3', {
    name: 'Aarav Sharma',
    email: 'AARAV@EXAMPLE.COM'
  });

  assert.match(order.orderId, /^ORD-[A-F0-9]{8}$/);
  assert.equal(order.status, 'CONFIRMED');
  assert.equal(order.customer.email, 'aarav@example.com');
  assert.equal(catalog.getById('prod-104').stock, beforeStock - 2);
  assert.equal(cartService.getCart('sess-3').items.length, 0);
  assert.equal(events[0].name, 'OrderConfirmed');
  assert.equal(metrics[0].name, 'OrderRevenue');
});

test('OrderService fails when checking out an empty cart', () => {
  const catalog = createCatalogService();
  const cartService = createCartService(catalog);
  const orderService = createOrderService(catalog, cartService);

  assert.throws(
    () => orderService.checkout('empty-session', { name: 'Test User', email: 'test@example.com' }),
    /empty cart/
  );
});

test('AzureSqlClient falls back gracefully when AZURE_SQL_SERVER is unset', async () => {
  const { loadConfig } = require('../src/config');
  const { createAzureSqlClient } = require('../src/db/azureSql');

  const cfg = loadConfig({});
  assert.equal(cfg.sqlPort, 1433);
  assert.equal(cfg.sqlEncrypt, true);

  const client = createAzureSqlClient(cfg);
  assert.equal(client.enabled, false);
  const status = await client.ping();
  assert.equal(status.mode, 'in-memory');
  assert.equal(status.status, 'local-fallback');
});
