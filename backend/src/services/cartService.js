function roundCurrency(value) {
  return Math.round(value * 100) / 100;
}

const TAX_RATE = 0.08;
const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING_FEE = 9.99;

function createCartService(catalogService) {
  const carts = new Map();

  function getOrCreate(sessionId) {
    if (!carts.has(sessionId)) {
      carts.set(sessionId, []);
    }
    return carts.get(sessionId);
  }

  function calculateTotals(items) {
    const subtotal = roundCurrency(
      items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    );
    const shipping =
      subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
    const tax = roundCurrency(subtotal * TAX_RATE);
    const total = roundCurrency(subtotal + shipping + tax);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return { itemCount, subtotal, shipping, tax, total };
  }

  return {
    getCart(sessionId) {
      const items = getOrCreate(sessionId).map((item) => ({ ...item }));
      return {
        sessionId,
        items,
        ...calculateTotals(items)
      };
    },

    addItem(sessionId, productId, quantity = 1) {
      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error('Quantity must be a positive integer');
      }

      const product = catalogService.getById(productId);
      if (!product) {
        throw new Error(`Product not found: ${productId}`);
      }

      const cart = getOrCreate(sessionId);
      const existing = cart.find((item) => item.productId === productId);
      const nextQty = (existing ? existing.quantity : 0) + quantity;

      if (nextQty > product.stock) {
        throw new Error(`Only ${product.stock} units available for ${product.name}`);
      }

      if (existing) {
        existing.quantity = nextQty;
        existing.lineTotal = roundCurrency(existing.unitPrice * nextQty);
      } else {
        cart.push({
          productId: product.id,
          name: product.name,
          unitPrice: product.price,
          quantity,
          lineTotal: roundCurrency(product.price * quantity)
        });
      }

      return this.getCart(sessionId);
    },

    removeItem(sessionId, productId) {
      const cart = getOrCreate(sessionId);
      const filtered = cart.filter((item) => item.productId !== productId);
      carts.set(sessionId, filtered);
      return this.getCart(sessionId);
    },

    clearCart(sessionId) {
      carts.set(sessionId, []);
      return this.getCart(sessionId);
    }
  };
}

module.exports = { createCartService, roundCurrency, TAX_RATE, FREE_SHIPPING_THRESHOLD, FLAT_SHIPPING_FEE };
