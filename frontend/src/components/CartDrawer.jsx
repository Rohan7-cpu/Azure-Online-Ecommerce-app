import { useState } from 'react';
import { formatPrice } from '../utils/format.js';

export function CartDrawer({ open, cart, onClose, onRemove, onCheckout, lastOrder }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onCheckout({ name, email });
      setName('');
      setEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Shopping Cart ({cart.itemCount})</h2>
          <button className="btn-icon" onClick={onClose} aria-label="Close cart">
            ✕
          </button>
        </div>

        <div className="drawer-body">
          {lastOrder && (
            <div className="order-success">
              <strong>Order {lastOrder.orderId} confirmed!</strong>
              <p>Receipt sent to {lastOrder.customer.email}.</p>
            </div>
          )}

          {cart.items.length === 0 ? (
            <p className="empty-state">Your cart is empty. Add products to test the checkout flow.</p>
          ) : (
            <ul className="cart-list">
              {cart.items.map((item) => (
                <li key={item.productId} className="cart-item">
                  <div>
                    <div className="cart-item-title">{item.name}</div>
                    <div className="cart-item-sub">
                      {item.quantity} × {formatPrice(item.unitPrice)}
                    </div>
                  </div>
                  <div className="cart-item-actions">
                    <span>{formatPrice(item.lineTotal)}</span>
                    <button className="btn-link" onClick={() => onRemove(item.productId)}>
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {cart.items.length > 0 && (
            <>
              <div className="totals">
                <div><span>Subtotal</span><span>{formatPrice(cart.subtotal)}</span></div>
                <div><span>Shipping</span><span>{cart.shipping === 0 ? 'FREE' : formatPrice(cart.shipping)}</span></div>
                <div><span>Tax (8%)</span><span>{formatPrice(cart.tax)}</span></div>
                <div className="total-row"><span>Total</span><span>{formatPrice(cart.total)}</span></div>
              </div>

              <form className="checkout-form" onSubmit={handleSubmit}>
                <h3>Express Checkout</h3>
                <input
                  type="text"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                {error && <p className="error-text">{error}</p>}
                <button className="btn-primary full-width" type="submit" disabled={submitting}>
                  {submitting ? 'Placing Order...' : `Place Order (${formatPrice(cart.total)})`}
                </button>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
