import { formatPrice } from '../utils/format.js';

export function ProductCard({ product, onAdd, busy }) {
  return (
    <article className="product-card">
      <div className="product-media">
        <img src={product.imageUrl} alt={product.name} loading="lazy" />
        <span className="badge">{product.category}</span>
      </div>
      <div className="product-body">
        <div className="product-meta">
          <span className="sku">{product.sku}</span>
          <span className="rating">★ {product.rating.toFixed(1)}</span>
        </div>
        <h3>{product.name}</h3>
        <p className="description">{product.description}</p>
        <div className="product-footer">
          <div>
            <div className="price">{formatPrice(product.price)}</div>
            <div className="stock">{product.stock} in stock</div>
          </div>
          <button
            className="btn-primary"
            disabled={busy || product.stock === 0}
            onClick={() => onAdd(product.id)}
          >
            {product.stock === 0 ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
