/**
 * Seed product catalog for CloudMart E-Commerce Platform (used for local fallback mode).
 * Hydrated from Azure SQL Database (`src/db/schema.sql`) when AZURE_SQL_SERVER is configured.
 */
const initialProducts = [
  {
    id: 'prod-101',
    sku: 'CM-HEAD-001',
    name: 'AeroSound Wireless Headphones',
    category: 'Electronics',
    price: 149.99,
    stock: 28,
    rating: 4.8,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
    description: 'Active noise-cancelling over-ear headphones with 40-hour battery life and spatial audio.'
  },
  {
    id: 'prod-102',
    sku: 'CM-KEYB-002',
    name: 'TactilePro Mechanical Keyboard',
    category: 'Electronics',
    price: 119.5,
    stock: 19,
    rating: 4.7,
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80',
    description: 'Compact 75% hot-swappable mechanical keyboard with PBT keycaps and USB-C connectivity.'
  },
  {
    id: 'prod-103',
    sku: 'CM-WATCH-003',
    name: 'PulseFit Smart Watch',
    category: 'Wearables',
    price: 199.0,
    stock: 15,
    rating: 4.6,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
    description: 'AMOLED fitness tracker with GPS, heart-rate variability monitoring, and 10-day battery.'
  },
  {
    id: 'prod-104',
    sku: 'CM-BAG-004',
    name: 'Nomad Commuter Backpack',
    category: 'Accessories',
    price: 79.99,
    stock: 42,
    rating: 4.9,
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80',
    description: 'Water-resistant 24L laptop backpack designed for daily engineering commutes and travel.'
  },
  {
    id: 'prod-105',
    sku: 'CM-LAMP-005',
    name: 'LumenDesk LED Monitor Bar',
    category: 'Home Office',
    price: 59.99,
    stock: 33,
    rating: 4.5,
    imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80',
    description: 'Glare-free asymmetric desk lighting with stepless color temperature dimming.'
  },
  {
    id: 'prod-106',
    sku: 'CM-MUG-006',
    name: 'ThermoCraft Insulated Tumbler',
    category: 'Lifestyle',
    price: 34.5,
    stock: 60,
    rating: 4.7,
    imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&q=80',
    description: 'Double-wall stainless steel 20oz tumbler keeping beverages hot for 8 hours.'
  }
];

function cloneProducts() {
  return initialProducts.map((item) => ({ ...item }));
}

module.exports = { initialProducts, cloneProducts };
