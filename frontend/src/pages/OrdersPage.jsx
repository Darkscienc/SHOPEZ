import { useEffect, useState } from 'react';
import FeedbackMessage from '../components/FeedbackMessage';
import { ordersApi } from '../api/services';

function money(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadOrders() {
      setLoading(true);
      setError('');

      try {
        const response = await ordersApi.myOrders();
        if (!ignore) {
          setOrders(response.data.orders || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err?.response?.data?.message || 'Failed to load orders.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadOrders();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="py-3">
      <h1 className="h3 mb-3">My Orders</h1>
      <FeedbackMessage message={error} />

      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <div className="spinner-border text-primary" role="status" aria-hidden="true" />
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {orders.map((order) => (
            <div className="card shadow-sm" key={order.id}>
              <div className="card-body">
                <div className="d-flex justify-content-between flex-wrap gap-2 mb-2">
                  <div>
                    <h2 className="h6 mb-0">Order #{order.id.slice(-8).toUpperCase()}</h2>
                    <small className="text-muted">{new Date(order.createdAt).toLocaleString()}</small>
                  </div>
                  <span className={`badge ${order.status === 'delivered' ? 'bg-success' : order.status === 'cancelled' ? 'bg-danger' : 'bg-warning text-dark'}`}>
                    {order.status}
                  </span>
                </div>

                <ul className="list-group list-group-flush mb-3">
                  {(order.items || []).map((item) => (
                    <li className="list-group-item px-0 d-flex justify-content-between" key={`${item.sku}-${item.quantity}`}>
                      <span>{item.name} x {item.quantity}</span>
                      <span>{money(item.price * item.quantity)}</span>
                    </li>
                  ))}
                </ul>

                <p className="mb-1"><strong>Shipping:</strong> {order.shippingAddress}</p>
                <p className="mb-1"><strong>Payment:</strong> {order.paymentMethod}</p>
                <p className="h6 mb-0">Subtotal: {money(order.subtotal)}</p>
              </div>
            </div>
          ))}
          {!orders.length && <p className="text-muted">No orders placed yet.</p>}
        </div>
      )}
    </div>
  );
}
