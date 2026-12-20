import { useEffect, useState } from 'react';
import { api } from './api.js';
import { ProductCard } from './components/ProductCard.jsx';
import { CartDrawer } from './components/CartDrawer.jsx';
import { getOrCreateSessionId } from './utils/format.js';

const EMPTY_CART = { items: [], itemCount: 0, subtotal: 0, shipping: 0, tax: 0, total: 0 };

export default function App() {
  const [sessionId] = useState(() => getOrCreateSessionId());
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(['All']);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState(EMPTY_CART);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function loadCatalog(category = activeCategory, query = search) {
    try {
      setLoading(true);
      setError('');
      const data = await api.getProducts({ category, search: query });
      setProducts(data.products);
      setCategories(['All', ...data.categories]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCatalog('All', '');
    api.getCart(sessionId).then(setCart).catch(() => {});
  }, [sessionId]);

  function handleCategoryChange(cat) {
    setActiveCategory(cat);
    loadCatalog(cat, search);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadCatalog(activeCategory, search);
  }

  async function handleAddToCart(productId) {
    try {
      setBusy(true);
      setLastOrder(null);
      const updated = await api.addToCart(sessionId, productId, 1);
      setCart(updated);
      setDrawerOpen(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveFromCart(productId) {
    const updated = await api.removeFromCart(sessionId, productId);
    setCart(updated);
  }

  async function handleCheckout(customer) {
    const order = await api.checkout(sessionId, customer);
    setLastOrder(order);
    const refreshedCart = await api.getCart(sessionId);
    setCart(refreshedCart);
    await loadCatalog(activeCategory, search);
  }

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="brand">
          <span className="brand-dot" />
          <span>CloudMart</span>
          <span className="env-pill">AKS • CI/CD</span>
        </div>

        <form className="search-bar" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            placeholder="Search headphones, keyboards, backpacks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn-secondary">Search</button>
        </form>

        <button className="btn-cart" onClick={() => setDrawerOpen(true)}>
          Cart <span>{cart.itemCount}</span>
        </button>
      </header>

      <main className="container">
        <section className="hero">
          <h1>Cloud-Native E-Commerce Storefront</h1>
          <p>
            Modular React + Node.js platform deployed via Azure DevOps &amp; Jenkins to Azure Kubernetes Service (AKS)
            with Key Vault secrets, Trivy scanning, Terraform IaC, and Azure Monitor observability.
          </p>
          <div className="category-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                className={cat === activeCategory ? 'pill active' : 'pill'}
                onClick={() => handleCategoryChange(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {error && <div className="banner-error">{error}</div>}

        {loading ? (
          <div className="loading">Loading catalog...</div>
        ) : (
          <section className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={handleAddToCart}
                busy={busy}
              />
            ))}
          </section>
        )}
      </main>

      <footer className="footer">
        <p>CloudMart E-Commerce Platform — Free shipping on orders over $100 • Powered by Microsoft Azure</p>
      </footer>

      <CartDrawer
        open={drawerOpen}
        cart={cart}
        onClose={() => setDrawerOpen(false)}
        onRemove={handleRemoveFromCart}
        onCheckout={handleCheckout}
        lastOrder={lastOrder}
      />
    </div>
  );
}
