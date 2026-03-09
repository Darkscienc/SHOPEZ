import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FeedbackMessage from '../components/FeedbackMessage';
import { cartApi, productsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadProduct() {
      setLoading(true);
      setError('');

      try {
        const response = await productsApi.getById(id);
        if (!ignore) {
          setProduct(response.data.product);
        }
      } catch (err) {
        if (!ignore) {
          setError('Failed to load product details.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadProduct();
    return () => {
      ignore = true;
    };
  }, [id]);

  const addToCart = async () => {
    setError('');
    setSuccess('');

    const parsedQuantity = Number(quantity);
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      setError('Quantity must be a positive integer.');
      return;
    }

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }

    setAdding(true);
    try {
      await cartApi.add({ productId: product.id, quantity: parsedQuantity });
      setSuccess('Added to cart successfully.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to add product to cart.');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <div className="spinner-border text-primary" role="status" aria-hidden="true" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="py-4">
        <FeedbackMessage message="Product not found." />
        <Link to="/products" className="btn btn-outline-primary btn-sm">Back to products</Link>
      </div>
    );
  }

  return (
    <div className="py-3">
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card shadow-sm">
            {product.imageUrl ? (
              <img src={product.imageUrl} className="product-detail-image" alt={product.name} />
            ) : (
              <div className="product-detail-image-placeholder">No image</div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <h1 className="h3 mb-2">{product.name}</h1>
          <p className="text-muted mb-1">SKU: {product.sku}</p>
          <p className="text-muted mb-3">Category: {product.category}</p>
          <p>{product.description || 'No description available.'}</p>

          <p className="h4 mb-1">${Number(product.price).toFixed(2)}</p>
          <p className="text-muted">Available: {product.inventory}</p>

          <FeedbackMessage message={error} />
          <FeedbackMessage type="success" message={success} />

          <div className="d-flex align-items-end gap-2 mb-3">
            <div>
              <label htmlFor="qty" className="form-label">Quantity</label>
              <input
                id="qty"
                type="number"
                className="form-control"
                min="1"
                max={Math.max(1, product.inventory)}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>
            <button
              className="btn btn-primary"
              type="button"
              disabled={adding || product.inventory < 1}
              onClick={addToCart}
            >
              {adding ? 'Adding...' : 'Add to Cart'}
            </button>
          </div>

          {!isAuthenticated && <p className="small text-muted">Login required to add items to cart and checkout.</p>}
        </div>
      </div>
    </div>
  );
}
