const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('shopit_token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// ── Auth ──
export const api = {
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request('/auth/me'),

  // ── Products ──
  getProducts: (params = {}) => {
    const query = new URLSearchParams();
    if (params.category) query.set('category', params.category);
    if (params.search) query.set('search', params.search);
    if (params.min_price) query.set('min_price', params.min_price);
    if (params.max_price) query.set('max_price', params.max_price);
    const qs = query.toString();
    return request(`/products${qs ? '?' + qs : ''}`);
  },
  getProduct: (id) => request(`/products/${id}`),
  getCategories: () => request('/products/categories'),
  getPolicy: (productId) => request(`/products/${productId}/policy`),

  // ── Orders ──
  createOrder: (data) => request('/orders', { method: 'POST', body: JSON.stringify(data) }),
  getOrders: () => request('/orders'),
  getOrder: (id) => request(`/orders/${id}`),
  updateOrderStatus: (id, status) => request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // ── Returns ──
  submitReturn: (data) => request('/returns', { method: 'POST', body: JSON.stringify(data) }),
  getReturns: () => request('/returns'),
  updateReturnStatus: (id, status) => request(`/returns/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // ── Score ──
  getScore: (customerId) => request(`/score/${customerId}`),
  recomputeScore: (customerId) => request(`/score/${customerId}`, { method: 'POST' }),
  getScoreHistory: (customerId) => request(`/score/${customerId}/history`),

  // ── Customers (Retailer) ──
  getCustomers: () => request('/customers'),
  getCustomer: (id) => request(`/customers/${id}`),
  getCustomerReport: (id) => request(`/customers/${id}/report`),
  getDashboardStats: () => request('/customers/dashboard-stats'),
  blockCustomer: (id) => request(`/customers/${id}/block`, { method: 'POST' }),
  unblockCustomer: (id) => request(`/customers/${id}/unblock`, { method: 'POST' }),

  // ── Voice ──
  parseVoiceIntent: (transcript, role) => request('/voice/intent', {
    method: 'POST',
    body: JSON.stringify({ transcript, role }),
  }),
};
