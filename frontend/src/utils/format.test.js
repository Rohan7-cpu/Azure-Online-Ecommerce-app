import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPrice, filterProductsLocally } from './format.js';

test('formatPrice formats currency consistently', () => {
  assert.equal(formatPrice(19.5), '$19.50');
  assert.equal(formatPrice(0), '$0.00');
  assert.equal(formatPrice(149.99), '$149.99');
});

test('filterProductsLocally filters by category and search text', () => {
  const sample = [
    { name: 'Wireless Headphones', category: 'Electronics', description: 'Noise cancelling' },
    { name: 'Commuter Backpack', category: 'Accessories', description: 'Water resistant' }
  ];

  assert.equal(filterProductsLocally(sample, 'All', '').length, 2);
  assert.equal(filterProductsLocally(sample, 'Electronics', '').length, 1);
  assert.equal(filterProductsLocally(sample, 'All', 'water').length, 1);
});
