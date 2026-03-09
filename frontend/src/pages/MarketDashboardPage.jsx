import { useCallback, useEffect, useState } from 'react';
import FeedbackMessage from '../components/FeedbackMessage';
import { marketApi, portfolioApi, tradesApi } from '../api/services';
import { useAuth } from '../context/AuthContext';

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

function formatPercent(value) {
  const number = Number(value || 0);
  return `${number > 0 ? '+' : ''}${number.toFixed(2)}%`;
}

function changeClass(changePercent) {
  const value = Number(changePercent || 0);
  if (value > 0) {
    return 'text-success';
  }
  if (value < 0) {
    return 'text-danger';
  }
  return 'text-muted';
}

function statusBadgeClass(status) {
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

export default function MarketDashboardPage() {
  const { isAuthenticated } = useAuth();
  const [quotes, setQuotes] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pollSeconds, setPollSeconds] = useState(8);
  const [lastUpdatedAt, setLastUpdatedAt] = useState('');
  const [tradeForms, setTradeForms] = useState({});
  const [submittingForProductId, setSubmittingForProductId] = useState('');

  const [balanceForm, setBalanceForm] = useState({
    direction: 'credit',
    amount: ''
  });
  const [updatingBalance, setUpdatingBalance] = useState(false);
  const [editingTradeId, setEditingTradeId] = useState('');
  const [editTradeForm, setEditTradeForm] = useState({
    side: 'buy',
    quantity: '',
    note: ''
  });

  const loadMarketQuotes = useCallback(async () => {
    const response = await marketApi.quotes({ limit: 300, activeOnly: true });
    setQuotes(response.data.quotes || []);
    setLastUpdatedAt(new Date().toISOString());
  }, []);

  const loadTraderData = useCallback(async () => {
    if (!isAuthenticated) {
      setPortfolio(null);
      setTrades([]);
      return;
    }

    const [portfolioResponse, tradesResponse] = await Promise.all([
      portfolioApi.mine(),
      tradesApi.mine({ limit: 200 })
    ]);
    setPortfolio(portfolioResponse.data.portfolio || null);
    setTrades(tradesResponse.data.trades || []);
  }, [isAuthenticated]);

  const loadAllData = useCallback(async (showLoader) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      setError('');
      await loadMarketQuotes();
      await loadTraderData();
    } catch (err) {
      setError(parseApiError(err, 'Failed to load market dashboard data.'));
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [loadMarketQuotes, loadTraderData]);

  useEffect(() => {
    loadAllData(true);
  }, [loadAllData]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      loadAllData(false);
    }, Math.max(4, Number(pollSeconds)) * 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [pollSeconds, loadAllData]);

  const getTradeForm = (productId) => (
    tradeForms[productId] || { side: 'buy', quantity: '', note: '' }
  );

  const updateTradeField = (productId, field, value) => {
    setTradeForms((prev) => ({
      ...prev,
      [productId]: {
        ...getTradeForm(productId),
        [field]: value
      }
    }));
  };

  const submitTrade = async (productId, executeNow) => {
    setError('');
    setSuccess('');
    if (!isAuthenticated) {
      setError('Please login to use buy/sell simulation.');
      return;
    }

    const form = getTradeForm(productId);
    const quantity = Number(form.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Quantity must be a positive integer.');
      return;
    }

    setSubmittingForProductId(productId);
    try {
      const payload = {
        productId,
        side: form.side,
        quantity,
        note: form.note
      };
      if (executeNow) {
        await tradesApi.execute(payload);
        setSuccess('Trade executed successfully.');
      } else {
        await tradesApi.create(payload);
        setSuccess('Pending trade created successfully.');
      }
      setTradeForms((prev) => ({
        ...prev,
        [productId]: { side: form.side, quantity: '', note: '' }
      }));
      await loadAllData(false);
    } catch (err) {
      setError(parseApiError(err, 'Failed to submit trade.'));
    } finally {
      setSubmittingForProductId('');
    }
  };

  const updateVirtualBalance = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const amount = Number(balanceForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Amount must be a positive number.');
      return;
    }

    setUpdatingBalance(true);
    try {
      await portfolioApi.updateMineBalance({
        direction: balanceForm.direction,
        amount
      });
      setSuccess('Virtual balance updated.');
      setBalanceForm((prev) => ({ ...prev, amount: '' }));
      await loadAllData(false);
    } catch (err) {
      setError(parseApiError(err, 'Failed to update virtual balance.'));
    } finally {
      setUpdatingBalance(false);
    }
  };

  const startEditTrade = (trade) => {
    setEditingTradeId(trade.id);
    setEditTradeForm({
      side: trade.side,
      quantity: String(trade.quantity),
      note: trade.note || ''
    });
  };

  const saveTradeEdit = async (tradeId) => {
    setError('');
    setSuccess('');

    const quantity = Number(editTradeForm.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Quantity must be a positive integer.');
      return;
    }

    try {
      await tradesApi.update(tradeId, {
        side: editTradeForm.side,
        quantity,
        note: editTradeForm.note
      });
      setSuccess('Pending trade updated.');
      setEditingTradeId('');
      await loadAllData(false);
    } catch (err) {
      setError(parseApiError(err, 'Failed to update pending trade.'));
    }
  };

  const executePendingTrade = async (tradeId) => {
    setError('');
    setSuccess('');
    try {
      await tradesApi.executePending(tradeId);
      setSuccess('Pending trade executed.');
      await loadAllData(false);
    } catch (err) {
      setError(parseApiError(err, 'Failed to execute pending trade.'));
    }
  };

  const cancelTrade = async (tradeId) => {
    setError('');
    setSuccess('');
    try {
      await tradesApi.cancel(tradeId);
      setSuccess('Trade cancelled.');
      await loadAllData(false);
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
      await loadAllData(false);
    } catch (err) {
      setError(parseApiError(err, 'Failed to delete trade.'));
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
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h1 className="h3 mb-1">Live Market Dashboard</h1>
          <p className="text-muted mb-0">Real-time product pricing with buy/sell simulation via API polling.</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <small className="text-muted">Poll</small>
          <select className="form-select form-select-sm" value={pollSeconds} onChange={(event) => setPollSeconds(Number(event.target.value))}>
            <option value={5}>5s</option>
            <option value={8}>8s</option>
            <option value={15}>15s</option>
            <option value={30}>30s</option>
          </select>
          <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => loadAllData(false)}>Refresh</button>
        </div>
      </div>

      <div className="small text-muted mb-2">
        Last updated: {lastUpdatedAt ? new Date(lastUpdatedAt).toLocaleTimeString() : 'Never'}
      </div>

      <FeedbackMessage message={error} />
      <FeedbackMessage type="success" message={success} />

      {isAuthenticated && portfolio && (
        <div className="card shadow-sm mb-3">
          <div className="card-body">
            <div className="row g-3 align-items-end">
              <div className="col-md-2"><small className="text-muted">Virtual Balance</small><div className="h6 mb-0">${formatMoney(portfolio.virtualBalance)}</div></div>
              <div className="col-md-2"><small className="text-muted">Holdings Value</small><div className="h6 mb-0">${formatMoney(portfolio.totalHoldingsValue)}</div></div>
              <div className="col-md-2"><small className="text-muted">Unrealized P/L</small><div className={`h6 mb-0 ${Number(portfolio.totalUnrealizedPnl) >= 0 ? 'text-success' : 'text-danger'}`}>${formatMoney(portfolio.totalUnrealizedPnl)}</div></div>
              <div className="col-md-2"><small className="text-muted">Net Worth</small><div className="h6 mb-0">${formatMoney(portfolio.netWorth)}</div></div>
              <div className="col-md-4">
                <form className="row g-2" onSubmit={updateVirtualBalance}>
                  <div className="col-4">
                    <select className="form-select form-select-sm" value={balanceForm.direction} onChange={(event) => setBalanceForm((prev) => ({ ...prev, direction: event.target.value }))}>
                      <option value="credit">credit</option>
                      <option value="debit">debit</option>
                    </select>
                  </div>
                  <div className="col-4">
                    <input className="form-control form-control-sm" type="number" min="0.01" step="0.01" placeholder="Amount" value={balanceForm.amount} onChange={(event) => setBalanceForm((prev) => ({ ...prev, amount: event.target.value }))} />
                  </div>
                  <div className="col-4">
                    <button className="btn btn-sm btn-primary w-100" type="submit" disabled={updatingBalance}>{updatingBalance ? 'Saving...' : 'Update'}</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5">Market Quotes</h2>
          <div className="table-responsive border rounded">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Market Price</th>
                  <th>Change</th>
                  <th>Volume</th>
                  <th className="text-end">Trade Simulation</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => {
                  const form = getTradeForm(quote.productId);
                  return (
                    <tr key={quote.productId}>
                      <td className="fw-semibold">{quote.sku}</td>
                      <td>{quote.name}</td>
                      <td>${formatMoney(quote.marketPrice)}</td>
                      <td className={changeClass(quote.dailyStats?.changePercent)}>
                        ${formatMoney(quote.dailyStats?.change)} ({formatPercent(quote.dailyStats?.changePercent)})
                      </td>
                      <td>{Number(quote.dailyStats?.volume || 0).toLocaleString()}</td>
                      <td className="text-end" style={{ minWidth: 420 }}>
                        <div className="d-flex justify-content-end gap-1">
                          <select className="form-select form-select-sm w-auto" value={form.side} onChange={(event) => updateTradeField(quote.productId, 'side', event.target.value)}>
                            <option value="buy">buy</option>
                            <option value="sell">sell</option>
                          </select>
                          <input className="form-control form-control-sm w-auto" style={{ maxWidth: 90 }} type="number" min="1" step="1" placeholder="Qty" value={form.quantity} onChange={(event) => updateTradeField(quote.productId, 'quantity', event.target.value)} />
                          <input className="form-control form-control-sm w-auto" style={{ maxWidth: 140 }} placeholder="Note (optional)" value={form.note} onChange={(event) => updateTradeField(quote.productId, 'note', event.target.value)} />
                          <button type="button" className="btn btn-sm btn-outline-primary" disabled={submittingForProductId === quote.productId} onClick={() => submitTrade(quote.productId, false)}>Save Pending</button>
                          <button type="button" className="btn btn-sm btn-primary" disabled={submittingForProductId === quote.productId} onClick={() => submitTrade(quote.productId, true)}>{submittingForProductId === quote.productId ? 'Submitting...' : 'Execute'}</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!quotes.length && <tr><td colSpan="6" className="text-center text-muted py-3">No market data available.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isAuthenticated && (
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h5">My Holdings</h2>
            <div className="table-responsive border rounded">
              <table className="table table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>SKU</th>
                    <th>Name</th>
                    <th>Qty</th>
                    <th>Avg Buy</th>
                    <th>Market</th>
                    <th>Value</th>
                    <th>P/L</th>
                  </tr>
                </thead>
                <tbody>
                  {(portfolio?.holdings || []).map((holding) => (
                    <tr key={holding.product?.id || holding.product}>
                      <td className="fw-semibold">{holding.sku}</td>
                      <td>{holding.name}</td>
                      <td>{holding.quantity}</td>
                      <td>${formatMoney(holding.avgBuyPrice)}</td>
                      <td>${formatMoney(holding.marketPrice)}</td>
                      <td>${formatMoney(holding.marketValue)}</td>
                      <td className={Number(holding.unrealizedPnl) >= 0 ? 'text-success' : 'text-danger'}>${formatMoney(holding.unrealizedPnl)}</td>
                    </tr>
                  ))}
                  {!(portfolio?.holdings || []).length && <tr><td colSpan="7" className="text-center text-muted py-3">No holdings yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {isAuthenticated && (
        <div className="card shadow-sm">
          <div className="card-body">
            <h2 className="h5">My Trades (CRUD)</h2>
            <div className="table-responsive border rounded">
              <table className="table table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Time</th>
                    <th>Item</th>
                    <th>Side</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Note</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((trade) => {
                    const isEditing = editingTradeId === trade.id;
                    return (
                      <tr key={trade.id}>
                        <td>{new Date(trade.createdAt).toLocaleString()}</td>
                        <td>{trade.sku} - {trade.name}</td>
                        <td>
                          {isEditing ? (
                            <select className="form-select form-select-sm" value={editTradeForm.side} onChange={(event) => setEditTradeForm((prev) => ({ ...prev, side: event.target.value }))}>
                              <option value="buy">buy</option>
                              <option value="sell">sell</option>
                            </select>
                          ) : trade.side}
                        </td>
                        <td>
                          {isEditing ? (
                            <input className="form-control form-control-sm" type="number" min="1" step="1" value={editTradeForm.quantity} onChange={(event) => setEditTradeForm((prev) => ({ ...prev, quantity: event.target.value }))} />
                          ) : trade.quantity}
                        </td>
                        <td>${formatMoney(trade.executedPrice || trade.requestedPrice)}</td>
                        <td><span className={`badge ${statusBadgeClass(trade.status)}`}>{trade.status}</span></td>
                        <td>
                          {isEditing ? (
                            <input className="form-control form-control-sm" value={editTradeForm.note} onChange={(event) => setEditTradeForm((prev) => ({ ...prev, note: event.target.value }))} />
                          ) : trade.note || '-'}
                        </td>
                        <td className="text-end" style={{ minWidth: 260 }}>
                          {trade.status === 'pending' ? (
                            isEditing ? (
                              <>
                                <button type="button" className="btn btn-sm btn-success me-1" onClick={() => saveTradeEdit(trade.id)}>Save</button>
                                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditingTradeId('')}>Cancel</button>
                              </>
                            ) : (
                              <>
                                <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => startEditTrade(trade)}>Edit</button>
                                <button type="button" className="btn btn-sm btn-outline-success me-1" onClick={() => executePendingTrade(trade.id)}>Execute</button>
                                <button type="button" className="btn btn-sm btn-outline-warning me-1" onClick={() => cancelTrade(trade.id)}>Cancel</button>
                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteTrade(trade.id)}>Delete</button>
                              </>
                            )
                          ) : (
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteTrade(trade.id)}>Delete</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {!trades.length && <tr><td colSpan="8" className="text-center text-muted py-3">No trades yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
