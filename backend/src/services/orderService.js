const crypto = require('node:crypto');

function createOrderService(catalogService, cartService, telemetry) {
  const orders = [];

  return {
    listOrders() {
      return orders.map((order) => ({ ...order }));
    },

    getOrderById(orderId) {
      const found = orders.find((o) => o.orderId === orderId);
      return found ? { ...found } : null;
    },

    checkout(sessionId, customer) {
      if (!customer || !customer.email || !customer.name) {
        throw new Error('Customer name and email are required');
      }

      const cart = cartService.getCart(sessionId);
      if (cart.items.length === 0) {
        throw new Error('Cannot checkout with an empty cart');
      }

      catalogService.reserveStock(cart.items);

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

      orders.unshift(order);
      cartService.clearCart(sessionId);

      if (telemetry) {
        telemetry.trackEvent('OrderConfirmed', {
          orderId: order.orderId,
          itemCount: cart.itemCount,
          total: String(order.total)
        });
        telemetry.trackMetric('OrderRevenue', order.total);
      }

      return order;
    }
  };
}

module.exports = { createOrderService };
