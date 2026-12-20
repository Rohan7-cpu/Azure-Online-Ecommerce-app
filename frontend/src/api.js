const API_BASE = process.env.REACT_APP_API_BASE_URL || '/api/v1';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  getProducts({ category, search } = {}) {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.set('category', category);
    if (search && search.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },
  getCart(sessionId) {
    return request(`/cart/${encodeURIComponent(sessionId)}`);
  },
  addToCart(sessionId, productId, quantity = 1) {
    return request(`/cart/${encodeURIComponent(sessionId)}/items`, {
      method: 'POST',
      body: JSON.stringify({ productId, quantity })
    });
  },
  removeFromCart(sessionId, productId) {
    return request(`/cart/${encodeURIComponent(sessionId)}/items/${encodeURIComponent(productId)}`, {
      method: 'DELETE'
    });
  },
  checkout(sessionId, customer) {
    return request('/orders/checkout', {
      method: 'POST',
      body: JSON.stringify({ sessionId, customer })
    });
  }
};
