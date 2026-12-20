const { cloneProducts } = require('../data/products');

function createCatalogService(seed = cloneProducts()) {
  const products = seed.map((p) => ({ ...p }));

  return {
    list({ category, search } = {}) {
      let results = products;

      if (category && category.toLowerCase() !== 'all') {
        const target = category.toLowerCase();
        results = results.filter((p) => p.category.toLowerCase() === target);
      }

      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        results = results.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q)
        );
      }

      return results.map((p) => ({ ...p }));
    },

    getById(id) {
      const found = products.find((p) => p.id === id);
      return found ? { ...found } : null;
    },

    getCategories() {
      return [...new Set(products.map((p) => p.category))].sort();
    },

    reserveStock(items) {
      // Validate availability before mutating any stock counts.
      for (const item of items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }
        if (item.quantity <= 0 || !Number.isInteger(item.quantity)) {
          throw new Error(`Invalid quantity for ${product.name}`);
        }
        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }
      }

      for (const item of items) {
        const product = products.find((p) => p.id === item.productId);
        product.stock -= item.quantity;
      }
    }
  };
}

module.exports = { createCatalogService };
