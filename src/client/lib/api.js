const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers
  };
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  let response;
  try {
    response = await fetch(url, { ...options, headers, credentials: 'include' });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('We couldn’t reach the shop. Check your connection and try again.');
  }
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export const send = (path, method, body) => request(path, {
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) })
});

// 24 hex characters, same shape as a MongoDB ObjectId, doubling as the
// server-side idempotency key for one checkout submission.
export function createCheckoutKey() {
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function submitPaymentForm(payment) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = payment.gatewayUrl;
  Object.entries(payment.formData).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

// One shared read of the newest listings feeds the home page and the shop menu.
const SNAPSHOT_TTL = 60_000;
let snapshot = null;
let snapshotAt = 0;

export function loadCatalogSnapshot() {
  if (!snapshot || Date.now() - snapshotAt > SNAPSHOT_TTL) {
    snapshotAt = Date.now();
    snapshot = request('/api/v1/products?limit=48').catch((error) => {
      snapshot = null;
      throw error;
    });
  }
  return snapshot;
}
