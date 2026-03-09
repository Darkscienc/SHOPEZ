import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FeedbackMessage from '../components/FeedbackMessage';
import { cartApi, ordersApi } from '../api/services';

function money(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

export default function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [checkoutForm, setCheckoutForm] = useState({ shippingAddress: '', paymentMethod: 'Card' });
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCart = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await cartApi.get();
      setCart(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load cart.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const updateQuantity = async (itemId, quantity) => {
    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      setError('Quantity must be a positive integer.');
      return;
    }

    try {
      const response = await cartApi.update(itemId, { quantity: parsedQuantity });
      setCart(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update quantity.');
    }
  };

  const removeItem = async (itemId) => {
    try {
      const response = await cartApi.remove(itemId);
      setCart(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to remove item.');
    }
  };

  const clearCart = async () => {
    try {
      const response = await cartApi.clear();
      setCart(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to clear cart.');
    }
  };

  const checkout = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (checkoutForm.shippingAddress.trim().length < 8) {
      setError('Please enter a valid shipping address (at least 8 characters).');
      return;
    }

    setProcessing(true);
    try {
      await ordersApi.checkout({
        shippingAddress: checkoutForm.shippingAddress.trim(),
        paymentMethod: checkoutForm.paymentMethod
      });
      setSuccess('Order placed successfully.');
      await loadCart();
      navigate('/orders');
    } catch (err) {
      const data = err?.response?.data;
      if (Array.isArray(data?.errors) && data.errors.length) {
        setError(data.errors.join(' '));
      } else {
        setError(data?.message || 'Checkout failed.');
      }
    } finally {
      setProcessing(false);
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
      <h1 className="h3 mb-3">Shopping Cart</h1>

      <FeedbackMessage message={error} />
      <FeedbackMessage type="success" message={success} />

      <div className="table-responsive shadow-sm rounded border bg-white mb-4">
        <table className="table align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Line Total</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {(cart.items || []).map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="fw-semibold">{item.product.name}</div>
                  <small className="text-muted">{item.product.sku}</small>
                </td>
                <td>{money(item.product.price)}</td>
                <td style={{ maxWidth: 140 }}>
                  <input
                    type="number"
                    min="1"
                    max={item.product.inventory}
                    className="form-control form-control-sm"
                    defaultValue={item.quantity}
                    onBlur={(event) => updateQuantity(item.id, event.target.value)}
                  />
                </td>
                <td>{money(item.lineTotal)}</td>
                <td className="text-end">
                  <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => removeItem(item.id)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {!cart.items?.length && (
              <tr>
                <td colSpan="5" className="text-center text-muted py-4">Cart is empty.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card shadow-sm">
            <div className="card-body">
              <h2 className="h5">Checkout</h2>
              <form onSubmit={checkout}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="shipping">Shipping Address</label>
                  <textarea
                    id="shipping"
                    className="form-control"
                    rows="3"
                    value={checkoutForm.shippingAddress}
                    onChange={(event) => setCheckoutForm((prev) => ({ ...prev, shippingAddress: event.target.value }))}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="payment">Payment Method</label>
                  <select
                    id="payment"
                    className="form-select"
                    value={checkoutForm.paymentMethod}
                    onChange={(event) => setCheckoutForm((prev) => ({ ...prev, paymentMethod: event.target.value }))}
                  >
                    <option value="Card">Card</option>
                    <option value="Cash on Delivery">Cash on Delivery</option>
                    <option value="UPI">UPI</option>
                  </select>
                </div>
                <button className="btn btn-success" type="submit" disabled={processing || !cart.items?.length}>
                  {processing ? 'Processing...' : 'Place Order'}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card shadow-sm h-100">
            <div className="card-body d-flex flex-column justify-content-between">
              <div>
                <h2 className="h5">Order Summary</h2>
                <p className="text-muted mb-2">Items: {cart.items?.length || 0}</p>
                <p className="h4 mb-0">Subtotal: {money(cart.subtotal)}</p>
              </div>
              <button className="btn btn-outline-danger mt-3" type="button" onClick={clearCart} disabled={!cart.items?.length}>
                Clear Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
