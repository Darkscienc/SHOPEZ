import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FeedbackMessage from '../components/FeedbackMessage';
import { productsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { buildProductMeta } from '../utils/productCardMeta';

export default function HomePage() {
  const { isAdmin } = useAuth();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadProducts() {
      try {
        const response = await productsApi.list('', '', true);
        if (!ignore) {
          setFeaturedProducts((response.data.products || []).slice(0, 6));
        }
      } catch (err) {
        if (!ignore) {
          setError('Unable to load featured products.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadProducts();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="py-3">
      <section className="p-4 p-md-5 mb-4 rounded-3 hero-panel text-white">
        <div className="col-md-8">
          <h1 className="display-6 fw-bold">Shopez - Smart E-Commerce Platform</h1>
          <p className="lead mb-4">
            Discover products, manage your cart, place orders, and run virtual buy/sell simulations with live market polling.
          </p>
          <div className="d-flex gap-2 flex-wrap">
            <Link className="btn btn-warning" to="/products">Shop Products</Link>
            {isAdmin && <Link className="btn btn-outline-light" to="/market">Live Market</Link>}
            <Link className="btn btn-outline-light" to="/register">Create Account</Link>
          </div>
        </div>
      </section>

      <FeedbackMessage message={error} />

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h4 mb-0">Featured Products</h2>
        <Link className="btn btn-sm btn-outline-primary" to="/products">Browse all</Link>
      </div>

      {loading ? (
        <div className="d-flex justify-content-center py-4">
          <div className="spinner-border text-primary" role="status" aria-hidden="true" />
        </div>
      ) : (
        <div className="row g-3">
          {featuredProducts.map((product) => {
            const cardMeta = buildProductMeta(product);
            return (
              <div className="col-sm-6 col-lg-4" key={product.id}>
                <div className="card h-100 shadow-sm product-card modern-product-card">
                  {product.imageUrl && (
                    <div className="products-card-image-wrap">
                      <img src={product.imageUrl} className="products-card-image" alt={product.name} />
                      <span className="product-discount-badge">{cardMeta.discountPercent}% OFF</span>
                    </div>
                  )}
                  <div className="card-body d-flex flex-column product-card-body">
                    <div className="d-flex justify-content-between align-items-start mb-1 gap-2">
                      <span className="product-category-text">{product.category || 'General'}</span>
                      <span className={`stock-pill ${product.inventory < 10 ? 'is-low' : ''}`}>
                        {product.inventory < 1 ? 'Out of stock' : `${product.inventory} left`}
                      </span>
                    </div>

                    <h3 className="product-title mb-1">{product.name}</h3>
                    <p className="small text-muted product-description mb-2">
                      {product.description || 'No description available.'}
                    </p>

                    <div className="product-rating-row mb-2">
                      <span className="rating-stars">{cardMeta.stars}</span>
                      <span className="rating-value">{cardMeta.rating}</span>
                    </div>

                    <div className="product-price-row mt-auto">
                      <span className="price-current">${Number(product.price).toFixed(2)}</span>
                      <span className="price-original">${cardMeta.mrp.toFixed(2)}</span>
                      <Link to={`/products/${product.id}`} className="btn btn-sm btn-primary ms-auto">View</Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {!featuredProducts.length && <p className="text-muted">No products available yet.</p>}
        </div>
      )}
    </div>
  );
}
