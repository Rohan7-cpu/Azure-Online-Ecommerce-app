export function formatPrice(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

export function getOrCreateSessionId(storage = globalThis.localStorage) {
  const key = 'cloudmart_session_id';
  if (!storage) {
    return 'sess-default';
  }
  let id = storage.getItem(key);
  if (!id) {
    id = `sess-${Math.random().toString(36).slice(2, 10)}`;
    storage.setItem(key, id);
  }
  return id;
}

export function filterProductsLocally(products, category, query) {
  return products.filter((product) => {
    const matchCategory = !category || category === 'All' || product.category === category;
    const normalized = (query || '').trim().toLowerCase();
    const matchQuery =
      !normalized ||
      product.name.toLowerCase().includes(normalized) ||
      product.description.toLowerCase().includes(normalized);
    return matchCategory && matchQuery;
  });
}
