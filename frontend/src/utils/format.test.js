import { formatPrice, filterProductsLocally } from './format';

test('formatPrice formats currency consistently', () => {
  expect(formatPrice(19.5)).toBe('$19.50');
  expect(formatPrice(0)).toBe('$0.00');
  expect(formatPrice(149.99)).toBe('$149.99');
});

test('filterProductsLocally filters by category and search text', () => {
  const sample = [
    { name: 'Wireless Headphones', category: 'Electronics', description: 'Noise cancelling' },
    { name: 'Commuter Backpack', category: 'Accessories', description: 'Water resistant' }
  ];

  expect(filterProductsLocally(sample, 'All', '')).toHaveLength(2);
  expect(filterProductsLocally(sample, 'Electronics', '')).toHaveLength(1);
  expect(filterProductsLocally(sample, 'All', 'water')).toHaveLength(1);
});
