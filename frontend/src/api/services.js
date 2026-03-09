import api from './client';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  adminLogin: (payload) => api.post('/auth/admin-login', payload),
  me: () => api.get('/auth/me'),
  updateMe: (payload) => api.put('/auth/me', payload)
};

export const productsApi = {
  list: (search, category, activeOnly) => api.get('/products', {
    params: {
      search: search || undefined,
      category: category || undefined,
      activeOnly: activeOnly ? 'true' : undefined
    }
  }),
  getById: (id) => api.get(`/products/${id}`),
  create: (payload) => api.post('/products', payload),
  update: (id, payload) => api.put(`/products/${id}`, payload),
  remove: (id) => api.delete(`/products/${id}`)
};

export const cartApi = {
  get: () => api.get('/cart'),
  add: (payload) => api.post('/cart', payload),
  update: (id, payload) => api.put(`/cart/${id}`, payload),
  remove: (id) => api.delete(`/cart/${id}`),
  clear: () => api.delete('/cart')
};

export const ordersApi = {
  myOrders: () => api.get('/orders/my'),
  checkout: (payload) => api.post('/orders/checkout', payload),
  allOrders: (status) => api.get('/orders', { params: { status: status || undefined } }),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status })
};

export const adminApi = {
  summary: () => api.get('/admin/summary'),
  activities: (limit = 40) => api.get('/admin/activities', { params: { limit } })
};

export const usersApi = {
  list: () => api.get('/users'),
  create: (payload) => api.post('/users', payload),
  update: (id, payload) => api.put(`/users/${id}`, payload),
  remove: (id) => api.delete(`/users/${id}`)
};

export const marketApi = {
  quotes: (params = {}) => api.get('/market', { params }),
  quoteByProductId: (productId) => api.get(`/market/${productId}`)
};

export const tradesApi = {
  execute: (payload) => api.post('/trades/execute', payload),
  create: (payload) => api.post('/trades', payload),
  mine: (params = {}) => api.get('/trades/mine', { params }),
  all: (params = {}) => api.get('/trades', { params }),
  getById: (tradeId) => api.get(`/trades/${tradeId}`),
  update: (tradeId, payload) => api.put(`/trades/${tradeId}`, payload),
  executePending: (tradeId) => api.patch(`/trades/${tradeId}/execute`),
  cancel: (tradeId, payload = {}) => api.patch(`/trades/${tradeId}/cancel`, payload),
  remove: (tradeId) => api.delete(`/trades/${tradeId}`)
};

export const portfolioApi = {
  create: (payload = {}) => api.post('/portfolio', payload),
  mine: () => api.get('/portfolio/mine'),
  updateMineBalance: (payload) => api.put('/portfolio/mine/balance', payload),
  deleteMine: () => api.delete('/portfolio/mine'),
  list: (params = {}) => api.get('/portfolio', { params }),
  byUser: (userId) => api.get(`/portfolio/${userId}`),
  updateUserBalance: (userId, payload) => api.put(`/portfolio/${userId}/balance`, payload),
  deleteUser: (userId) => api.delete(`/portfolio/${userId}`)
};
