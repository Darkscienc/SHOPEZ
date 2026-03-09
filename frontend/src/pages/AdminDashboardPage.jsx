import { useEffect, useState } from 'react';
import FeedbackMessage from '../components/FeedbackMessage';
import { adminApi, ordersApi, portfolioApi, productsApi, tradesApi, usersApi } from '../api/services';

function parseApiError(error, fallbackMessage) {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length) {
    return data.errors.join(' ');
  }
  return data?.message || fallbackMessage;
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function tradeBadgeClass(status) {
  if (status === 'executed') {
    return 'bg-success';
  }
  if (status === 'pending') {
    return 'bg-warning text-dark';
  }
  if (status === 'cancelled') {
    return 'bg-secondary';
  }
  return 'bg-light text-dark';
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [trades, setTrades] = useState([]);
  const [portfolios, setPortfolios] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [createUserForm, setCreateUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user'
  });
  const [editUserId, setEditUserId] = useState('');
  const [editUserForm, setEditUserForm] = useState({
    name: '',
    email: '',
    role: 'user',
    password: ''
  });

  const [createProductForm, setCreateProductForm] = useState({
    name: '',
    sku: '',
    category: '',
    description: '',
    imageUrl: '',
    price: 0,
    inventory: 0,
    isActive: true
  });
  const [editProductId, setEditProductId] = useState('');
  const [editProductForm, setEditProductForm] = useState({
    name: '',
    sku: '',
    category: '',
    description: '',
    imageUrl: '',
    price: 0,
    inventory: 0,
    isActive: true
  });

  const [createPortfolioForm, setCreatePortfolioForm] = useState({
    userId: '',
    initialBalance: ''
  });
  const [portfolioAdjustments, setPortfolioAdjustments] = useState({});

  const loadAdminData = async () => {
    setLoading(true);
    setError('');

    try {
      const [summaryResponse, usersResponse, productsResponse, ordersResponse, tradesResponse, portfoliosResponse, activityResponse] = await Promise.all([
        adminApi.summary(),
        usersApi.list(),
        productsApi.list('', '', false),
        ordersApi.allOrders(''),
        tradesApi.all({ limit: 250 }),
        portfolioApi.list({ limit: 250 }),
        adminApi.activities(40)
      ]);

      setSummary(summaryResponse.data);
      setUsers(usersResponse.data.users || []);
      setProducts(productsResponse.data.products || []);
      setOrders(ordersResponse.data.orders || []);
      setTrades(tradesResponse.data.trades || []);
      setPortfolios(portfoliosResponse.data.portfolios || []);
      setActivities(activityResponse.data.activities || []);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load admin dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const onCreateUser = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    try {
      await usersApi.create(createUserForm);
      setSuccess('User created successfully.');
      setCreateUserForm({ name: '', email: '', password: '', role: 'user' });
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to create user.'));
    }
  };

  const startEditUser = (user) => {
    setEditUserId(user.id);
    setEditUserForm({ name: user.name, email: user.email, role: user.role, password: '' });
  };

  const saveEditUser = async (userId) => {
    setError('');
    setSuccess('');

    try {
      const payload = {
        name: editUserForm.name,
        email: editUserForm.email,
        role: editUserForm.role
      };
      if (editUserForm.password) {
        payload.password = editUserForm.password;
      }
      await usersApi.update(userId, payload);
      setSuccess('User updated successfully.');
      setEditUserId('');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update user.'));
    }
  };

  const deleteUser = async (userId) => {
    setError('');
    setSuccess('');
    try {
      await usersApi.remove(userId);
      setSuccess('User deleted successfully.');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete user.'));
    }
  };

  const onCreateProduct = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    try {
      await productsApi.create({
        ...createProductForm,
        price: Number(createProductForm.price),
        inventory: Number(createProductForm.inventory)
      });
      setSuccess('Product created successfully.');
      setCreateProductForm({
        name: '', sku: '', category: '', description: '', imageUrl: '', price: 0, inventory: 0, isActive: true
      });
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to create product.'));
    }
  };

  const startEditProduct = (product) => {
    setEditProductId(product.id);
    setEditProductForm({
      name: product.name,
      sku: product.sku,
      category: product.category || '',
      description: product.description || '',
      imageUrl: product.imageUrl || '',
      price: product.price,
      inventory: product.inventory,
      isActive: product.isActive
    });
  };

  const saveEditProduct = async (productId) => {
    setError('');
    setSuccess('');

    try {
      await productsApi.update(productId, {
        ...editProductForm,
        price: Number(editProductForm.price),
        inventory: Number(editProductForm.inventory)
      });
      setSuccess('Product updated successfully.');
      setEditProductId('');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update product.'));
    }
  };

  const deleteProduct = async (productId) => {
    setError('');
    setSuccess('');
    try {
      await productsApi.remove(productId);
      setSuccess('Product deleted successfully.');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete product.'));
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    setError('');
    setSuccess('');

    try {
      await ordersApi.updateStatus(orderId, status);
      setSuccess('Order status updated.');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to update order status.'));
    }
  };

  const executeTrade = async (tradeId) => {
    setError('');
    setSuccess('');

    try {
      await tradesApi.executePending(tradeId);
      setSuccess('Trade executed.');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to execute trade.'));
    }
  };

  const cancelTrade = async (tradeId) => {
    setError('');
    setSuccess('');

    try {
      await tradesApi.cancel(tradeId);
      setSuccess('Trade cancelled.');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to cancel trade.'));
    }
  };

  const deleteTrade = async (tradeId) => {
    setError('');
    setSuccess('');

    try {
      await tradesApi.remove(tradeId);
      setSuccess('Trade deleted.');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete trade.'));
    }
  };

  const createPortfolio = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!createPortfolioForm.userId.trim()) {
      setError('Portfolio userId is required.');
      return;
    }

    const initialBalance = createPortfolioForm.initialBalance === ''
      ? undefined
      : Number(createPortfolioForm.initialBalance);
    if (initialBalance !== undefined && (!Number.isFinite(initialBalance) || initialBalance < 0)) {
      setError('Initial balance must be a non-negative number.');
      return;
    }

    try {
      await portfolioApi.create({
        userId: createPortfolioForm.userId.trim(),
        initialBalance
      });
      setSuccess('Portfolio created.');
      setCreatePortfolioForm({ userId: '', initialBalance: '' });
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to create portfolio.'));
    }
  };

  const updatePortfolioAdjustment = (userId, field, value) => {
    setPortfolioAdjustments((prev) => ({
      ...prev,
      [userId]: {
        direction: prev[userId]?.direction || 'credit',
        amount: prev[userId]?.amount || '',
        [field]: value
      }
    }));
  };

  const applyPortfolioAdjustment = async (userId) => {
    setError('');
    setSuccess('');

    const adjustment = portfolioAdjustments[userId] || { direction: 'credit', amount: '' };
    const amount = Number(adjustment.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Adjustment amount must be a positive number.');
      return;
    }

    try {
      await portfolioApi.updateUserBalance(userId, {
        direction: adjustment.direction,
        amount
      });
      setSuccess('Portfolio adjusted.');
      setPortfolioAdjustments((prev) => ({
        ...prev,
        [userId]: { direction: 'credit', amount: '' }
      }));
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to adjust portfolio.'));
    }
  };

  const deletePortfolio = async (userId) => {
    setError('');
    setSuccess('');
    try {
      await portfolioApi.deleteUser(userId);
      setSuccess('Portfolio deleted.');
      await loadAdminData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete portfolio.'));
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <div className="spinner-border text-primary" role="status" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="py-3">
      <h1 className="h3 mb-3">Shopez Admin Dashboard</h1>

      <FeedbackMessage message={error} />
      <FeedbackMessage type="success" message={success} />

      {summary && (
        <div className="row g-3 mb-4">
          <div className="col-6 col-lg-2"><div className="card shadow-sm"><div className="card-body"><small className="text-muted">Users</small><div className="h5 mb-0">{summary.users}</div></div></div></div>
          <div className="col-6 col-lg-2"><div className="card shadow-sm"><div className="card-body"><small className="text-muted">Products</small><div className="h5 mb-0">{summary.products}</div></div></div></div>
          <div className="col-6 col-lg-2"><div className="card shadow-sm"><div className="card-body"><small className="text-muted">Pending Orders</small><div className="h5 mb-0">{summary.pendingOrders}</div></div></div></div>
          <div className="col-6 col-lg-2"><div className="card shadow-sm"><div className="card-body"><small className="text-muted">Delivered</small><div className="h5 mb-0">{summary.deliveredOrders}</div></div></div></div>
          <div className="col-6 col-lg-2"><div className="card shadow-sm"><div className="card-body"><small className="text-muted">Trades</small><div className="h5 mb-0">{summary.trades || 0}</div></div></div></div>
          <div className="col-6 col-lg-2"><div className="card shadow-sm"><div className="card-body"><small className="text-muted">Pending Trades</small><div className="h5 mb-0">{summary.pendingTrades || 0}</div></div></div></div>
          <div className="col-6 col-lg-2"><div className="card shadow-sm"><div className="card-body"><small className="text-muted">Portfolios</small><div className="h5 mb-0">{summary.portfolios || 0}</div></div></div></div>
        </div>
      )}

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h5">Manage Users</h2>
              <form className="row g-2 mb-3" onSubmit={onCreateUser}>
                <div className="col-md-6"><input className="form-control" placeholder="Name" value={createUserForm.name} onChange={(event) => setCreateUserForm((prev) => ({ ...prev, name: event.target.value }))} /></div>
                <div className="col-md-6"><input className="form-control" placeholder="Email" type="email" value={createUserForm.email} onChange={(event) => setCreateUserForm((prev) => ({ ...prev, email: event.target.value }))} /></div>
                <div className="col-md-6"><input className="form-control" placeholder="Password" type="password" value={createUserForm.password} onChange={(event) => setCreateUserForm((prev) => ({ ...prev, password: event.target.value }))} /></div>
                <div className="col-md-3"><select className="form-select" value={createUserForm.role} onChange={(event) => setCreateUserForm((prev) => ({ ...prev, role: event.target.value }))}><option value="user">user</option><option value="admin">admin</option></select></div>
                <div className="col-md-3"><button className="btn btn-primary btn-sm w-100" type="submit">Create User</button></div>
              </form>

              <div className="table-responsive border rounded">
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light"><tr><th>Name</th><th>Email</th><th>Role</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {users.map((user) => {
                      const isEditing = editUserId === user.id;
                      return (
                        <tr key={user.id}>
                          <td>{isEditing ? <input className="form-control form-control-sm" value={editUserForm.name} onChange={(event) => setEditUserForm((prev) => ({ ...prev, name: event.target.value }))} /> : user.name}</td>
                          <td>{isEditing ? <input className="form-control form-control-sm" value={editUserForm.email} onChange={(event) => setEditUserForm((prev) => ({ ...prev, email: event.target.value }))} /> : user.email}</td>
                          <td>{isEditing ? <select className="form-select form-select-sm" value={editUserForm.role} onChange={(event) => setEditUserForm((prev) => ({ ...prev, role: event.target.value }))}><option value="user">user</option><option value="admin">admin</option></select> : user.role}</td>
                          <td className="text-end" style={{ minWidth: 220 }}>
                            {isEditing ? (
                              <>
                                <input className="form-control form-control-sm mb-1" type="password" placeholder="New password (optional)" value={editUserForm.password} onChange={(event) => setEditUserForm((prev) => ({ ...prev, password: event.target.value }))} />
                                <button type="button" className="btn btn-sm btn-success me-1" onClick={() => saveEditUser(user.id)}>Save</button>
                                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditUserId('')}>Cancel</button>
                              </>
                            ) : (
                              <>
                                <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => startEditUser(user)}>Edit</button>
                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteUser(user.id)}>Delete</button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {!users.length && <tr><td colSpan="4" className="text-center text-muted py-3">No users.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h5">Manage Products</h2>
              <form className="row g-2 mb-3" onSubmit={onCreateProduct}>
                <div className="col-md-6"><input className="form-control" placeholder="Name" value={createProductForm.name} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, name: event.target.value }))} /></div>
                <div className="col-md-6"><input className="form-control" placeholder="SKU" value={createProductForm.sku} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, sku: event.target.value }))} /></div>
                <div className="col-md-4"><input className="form-control" placeholder="Category" value={createProductForm.category} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, category: event.target.value }))} /></div>
                <div className="col-md-4"><input className="form-control" placeholder="Price" type="number" min="0" step="0.01" value={createProductForm.price} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, price: event.target.value }))} /></div>
                <div className="col-md-4"><input className="form-control" placeholder="Inventory" type="number" min="0" step="1" value={createProductForm.inventory} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, inventory: event.target.value }))} /></div>
                <div className="col-md-12"><input className="form-control" placeholder="Image URL" value={createProductForm.imageUrl} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, imageUrl: event.target.value }))} /></div>
                <div className="col-md-12"><textarea className="form-control" placeholder="Description" rows="2" value={createProductForm.description} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, description: event.target.value }))} /></div>
                <div className="col-md-6"><select className="form-select" value={createProductForm.isActive ? 'true' : 'false'} onChange={(event) => setCreateProductForm((prev) => ({ ...prev, isActive: event.target.value === 'true' }))}><option value="true">active</option><option value="false">inactive</option></select></div>
                <div className="col-md-6"><button className="btn btn-primary btn-sm w-100" type="submit">Create Product</button></div>
              </form>

              <div className="table-responsive border rounded">
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light"><tr><th>SKU</th><th>Name</th><th>Price</th><th>Inventory</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {products.map((product) => {
                      const isEditing = editProductId === product.id;
                      return (
                        <tr key={product.id}>
                          <td>{isEditing ? <input className="form-control form-control-sm" value={editProductForm.sku} onChange={(event) => setEditProductForm((prev) => ({ ...prev, sku: event.target.value }))} /> : product.sku}</td>
                          <td>
                            {isEditing ? (
                              <>
                                <input className="form-control form-control-sm mb-1" value={editProductForm.name} onChange={(event) => setEditProductForm((prev) => ({ ...prev, name: event.target.value }))} />
                                <input className="form-control form-control-sm mb-1" value={editProductForm.category} onChange={(event) => setEditProductForm((prev) => ({ ...prev, category: event.target.value }))} />
                                <input className="form-control form-control-sm mb-1" value={editProductForm.imageUrl} onChange={(event) => setEditProductForm((prev) => ({ ...prev, imageUrl: event.target.value }))} />
                                <textarea className="form-control form-control-sm" rows="2" value={editProductForm.description} onChange={(event) => setEditProductForm((prev) => ({ ...prev, description: event.target.value }))} />
                              </>
                            ) : (
                              <>
                                <div>{product.name}</div>
                                <small className="text-muted">{product.category}</small>
                              </>
                            )}
                          </td>
                          <td>{isEditing ? <input className="form-control form-control-sm" type="number" min="0" step="0.01" value={editProductForm.price} onChange={(event) => setEditProductForm((prev) => ({ ...prev, price: event.target.value }))} /> : Number(product.price).toFixed(2)}</td>
                          <td>{isEditing ? <input className="form-control form-control-sm" type="number" min="0" step="1" value={editProductForm.inventory} onChange={(event) => setEditProductForm((prev) => ({ ...prev, inventory: event.target.value }))} /> : product.inventory}</td>
                          <td className="text-end" style={{ minWidth: 160 }}>
                            {isEditing ? (
                              <>
                                <div className="d-flex gap-1 justify-content-end">
                                  <select className="form-select form-select-sm w-auto" value={editProductForm.isActive ? 'true' : 'false'} onChange={(event) => setEditProductForm((prev) => ({ ...prev, isActive: event.target.value === 'true' }))}><option value="true">active</option><option value="false">inactive</option></select>
                                  <button type="button" className="btn btn-sm btn-success" onClick={() => saveEditProduct(product.id)}>Save</button>
                                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditProductId('')}>Cancel</button>
                                </div>
                              </>
                            ) : (
                              <>
                                <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => startEditProduct(product)}>Edit</button>
                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteProduct(product.id)}>Delete</button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {!products.length && <tr><td colSpan="5" className="text-center text-muted py-3">No products.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5">Manage Orders</h2>
          <div className="table-responsive border rounded">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light"><tr><th>Order</th><th>User</th><th>Subtotal</th><th>Status</th><th className="text-end">Action</th></tr></thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.id.slice(-8).toUpperCase()}<br /><small className="text-muted">{new Date(order.createdAt).toLocaleString()}</small></td>
                    <td>{order.user?.name || '-'}<br /><small className="text-muted">{order.user?.email || ''}</small></td>
                    <td>${Number(order.subtotal).toFixed(2)}</td>
                    <td>{order.status}</td>
                    <td className="text-end">
                      <select
                        className="form-select form-select-sm d-inline-block w-auto"
                        value={order.status}
                        onChange={(event) => updateOrderStatus(order.id, event.target.value)}
                      >
                        <option value="pending">pending</option>
                        <option value="paid">paid</option>
                        <option value="shipped">shipped</option>
                        <option value="delivered">delivered</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {!orders.length && <tr><td colSpan="5" className="text-center text-muted py-3">No orders.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h5">Trade Monitor</h2>
              <div className="table-responsive border rounded">
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light"><tr><th>Time</th><th>User</th><th>Trade</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {trades.map((trade) => (
                      <tr key={trade.id}>
                        <td>{new Date(trade.createdAt).toLocaleString()}</td>
                        <td>{trade.user?.email || '-'}</td>
                        <td>
                          {trade.side} {trade.quantity} {trade.sku}<br />
                          <small className="text-muted">@ ${formatMoney(trade.executedPrice || trade.requestedPrice)}</small>
                        </td>
                        <td><span className={`badge ${tradeBadgeClass(trade.status)}`}>{trade.status}</span></td>
                        <td className="text-end" style={{ minWidth: 240 }}>
                          {trade.status === 'pending' ? (
                            <>
                              <button type="button" className="btn btn-sm btn-outline-success me-1" onClick={() => executeTrade(trade.id)}>Execute</button>
                              <button type="button" className="btn btn-sm btn-outline-warning me-1" onClick={() => cancelTrade(trade.id)}>Cancel</button>
                              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteTrade(trade.id)}>Delete</button>
                            </>
                          ) : (
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteTrade(trade.id)}>Delete</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!trades.length && <tr><td colSpan="5" className="text-center text-muted py-3">No trades.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h5">Portfolio Manager</h2>
              <form className="row g-2 mb-3" onSubmit={createPortfolio}>
                <div className="col-md-7"><input className="form-control form-control-sm" placeholder="User ID" value={createPortfolioForm.userId} onChange={(event) => setCreatePortfolioForm((prev) => ({ ...prev, userId: event.target.value }))} /></div>
                <div className="col-md-3"><input className="form-control form-control-sm" type="number" min="0" step="0.01" placeholder="Initial" value={createPortfolioForm.initialBalance} onChange={(event) => setCreatePortfolioForm((prev) => ({ ...prev, initialBalance: event.target.value }))} /></div>
                <div className="col-md-2"><button className="btn btn-primary btn-sm w-100" type="submit">Add</button></div>
              </form>

              <div className="table-responsive border rounded">
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light"><tr><th>User</th><th>Balance</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {portfolios.map((portfolio) => {
                      const userId = portfolio.user?.id || portfolio.user;
                      const adjustment = portfolioAdjustments[userId] || { direction: 'credit', amount: '' };
                      return (
                        <tr key={portfolio.id}>
                          <td>{portfolio.user?.email || userId}</td>
                          <td>${formatMoney(portfolio.virtualBalance)}<br /><small className="text-muted">Net ${formatMoney(portfolio.netWorth)}</small></td>
                          <td className="text-end" style={{ minWidth: 220 }}>
                            <div className="d-flex justify-content-end gap-1 mb-1">
                              <select className="form-select form-select-sm w-auto" value={adjustment.direction} onChange={(event) => updatePortfolioAdjustment(userId, 'direction', event.target.value)}>
                                <option value="credit">credit</option>
                                <option value="debit">debit</option>
                              </select>
                              <input className="form-control form-control-sm w-auto" style={{ maxWidth: 90 }} type="number" min="0.01" step="0.01" placeholder="Amt" value={adjustment.amount} onChange={(event) => updatePortfolioAdjustment(userId, 'amount', event.target.value)} />
                              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => applyPortfolioAdjustment(userId)}>Apply</button>
                            </div>
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deletePortfolio(userId)}>Delete</button>
                          </td>
                        </tr>
                      );
                    })}
                    {!portfolios.length && <tr><td colSpan="3" className="text-center text-muted py-3">No portfolios.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <h2 className="h5">Activity Monitor</h2>
          <div className="table-responsive border rounded">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light"><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Message</th></tr></thead>
              <tbody>
                {activities.map((activity) => (
                  <tr key={activity.id}>
                    <td>{new Date(activity.createdAt).toLocaleString()}</td>
                    <td>{activity.actor?.email || activity.actorEmail || 'system'}</td>
                    <td>{activity.action}</td>
                    <td>{activity.targetType}{activity.targetId ? `:${activity.targetId}` : ''}</td>
                    <td>{activity.message || '-'}</td>
                  </tr>
                ))}
                {!activities.length && <tr><td colSpan="5" className="text-center text-muted py-3">No activities.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
