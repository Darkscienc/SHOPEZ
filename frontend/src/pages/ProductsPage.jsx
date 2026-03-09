import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import FeedbackMessage from '../components/FeedbackMessage';
import { cartApi, productsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { buildProductMeta } from '../utils/productCardMeta';

export default function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [quantities, setQuantities] = useState({});
  const [addingForProductId, setAddingForProductId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProducts = useCallback(async (searchValue, categoryValue) => {
    setLoading(true);
    setError('');

    try {
      const response = await productsApi.list(searchValue, categoryValue, true);
      const nextProducts = response.data.products || [];
      setProducts(nextProducts);
      setQuantities((prev) => {
        const next = { ...prev };
        nextProducts.forEach((product) => {
          if (!next[product.id]) {
            next[product.id] = '1';
          }
        });
        return next;
      });
    } catch (err) {
      setError('Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    const paramCategory = searchParams.get('category') || '';
    setSearch(paramSearch);
    setCategory(paramCategory);
    loadProducts(paramSearch, paramCategory);
  }, [searchParams, loadProducts]);

  const categories = useMemo(() => {
    const set = new Set(products.map((product) => product.category).filter(Boolean));
    return Array.from(set).sort();
  }, [products]);
  const hasActiveFilters = Boolean(search.trim() || category);

  const onSubmit = (event) => {
    event.preventDefault();
    const next = {};
    if (search.trim()) {
      next.search = search.trim();
    }
    if (category) {
      next.category = category;
    }
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setSearchParams({});
  };

  const updateQuantity = (productId, value) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: value
    }));
  };

  const addOrBuy = async (product, buyNow) => {
    setError('');
    setSuccess('');

    const quantity = Number(quantities[product.id] || 1);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Quantity must be a positive integer.');
      return;
    }

    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/products' } });
      return;
    }

    setAddingForProductId(product.id);
    try {
      await cartApi.add({ productId: product.id, quantity });
      if (buyNow) {
        navigate('/cart');
      } else {
        setSuccess('Item added to cart.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to add product to cart.');
    } finally {
      setAddingForProductId('');
    }
  };

  return (
    <div className="py-3">
      <div className="products-toolbar card shadow-sm border-0 mb-4">
        <div className="card-body p-3 p-md-4">
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
            <div>
              <h1 className="h3 mb-1">Products</h1>
              <p className="text-muted small mb-0">
                {loading ? 'Loading products...' : `${products.length} result${products.length === 1 ? '' : 's'}`}
              </p>
            </div>
            {hasActiveFilters && <span className="filter-state-chip">Filters Applied</span>}
          </div>

          <form className="products-filter-form" onSubmit={onSubmit}>
            <div className="filter-field filter-search-field">
              <label htmlFor="products-search" className="form-label form-label-sm mb-1">Search</label>
              <div className="search-input-wrap">
                <span className="search-input-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M10.5 3.5a7 7 0 0 1 5.55 11.26l4.35 4.34a.75.75 0 1 1-1.06 1.06l-4.34-4.35A7 7 0 1 1 10.5 3.5Zm0 1.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z" />
                  </svg>
                </span>
                <input
                  id="products-search"
                  className="form-control"
                  type="search"
                  placeholder="Search products by name"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            <div className="filter-field">
              <label htmlFor="products-category" className="form-label form-label-sm mb-1">Category</label>
              <select
                id="products-category"
                className="form-select"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div className="filter-actions">
              <button className="btn btn-primary filter-btn" type="submit">Apply Filter</button>
              <button
                className="btn btn-outline-secondary filter-btn"
                type="button"
                onClick={clearFilters}
                disabled={!hasActiveFilters}
              >
                Clear
              </button>
            </div>
          </form>
        </div>
      </div>

      <FeedbackMessage message={error} />
      <FeedbackMessage type="success" message={success} />

      {loading ? (
        <div className="d-flex justify-content-center py-4">
          <div className="spinner-border text-primary" role="status" aria-hidden="true" />
        </div>
      ) : (
        <div className="row g-3">
          {products.map((product) => {
            const cardMeta = buildProductMeta(product);
            return (
              <div className="col-sm-6 col-xl-4" key={product.id}>
                <div className="card h-100 shadow-sm product-card modern-product-card">
                  {product.imageUrl && (
                    <div className="products-card-image-wrap">
                      <img src={product.imageUrl} className="products-card-image" alt={product.name} />
                      <span className="product-discount-badge">{cardMeta.discountPercent}% OFF</span>
                      <span className="product-delivery-chip">{cardMeta.delivery}</span>
                    </div>
                  )}
                  <div className="card-body d-flex flex-column product-card-body">
                    <div className="d-flex justify-content-between align-items-start mb-1 gap-2">
                      <span className="product-category-text">{product.category || 'General'}</span>
                      <span className={`stock-pill ${product.inventory < 10 ? 'is-low' : ''}`}>
                        {product.inventory < 1 ? 'Out of stock' : `${product.inventory} left`}
                      </span>
                    </div>

                    <h2 className="product-title mb-1">{product.name}</h2>
                    <p className="small text-muted product-description mb-2">
                      {product.description || 'No description available.'}
                    </p>

                    <div className="product-rating-row mb-2">
                      <span className="rating-stars">{cardMeta.stars}</span>
                      <span className="rating-value">{cardMeta.rating}</span>
                      <span className="rating-reviews">({cardMeta.reviews.toLocaleString()})</span>
                    </div>

                    <div className="product-price-row mb-3">
                      <span className="price-current">${Number(product.price).toFixed(2)}</span>
                      <span className="price-original">${cardMeta.mrp.toFixed(2)}</span>
                      <span className="price-discount">{cardMeta.discountPercent}% off</span>
                    </div>

                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <Link className="btn btn-sm btn-outline-primary details-btn" to={`/products/${product.id}`}>Details</Link>
                    </div>

                    <div className="product-buy-panel mt-auto">
                      <div className="qty-field">
                        <label htmlFor={`qty-${product.id}`} className="form-label form-label-sm mb-1">Qty</label>
                        <input
                          id={`qty-${product.id}`}
                          className="form-control form-control-sm"
                          type="number"
                          min="1"
                          max={Math.max(1, product.inventory)}
                          value={quantities[product.id] || '1'}
                          onChange={(event) => updateQuantity(product.id, event.target.value)}
                        />
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm btn-primary buy-action-btn"
                        disabled={addingForProductId === product.id || product.inventory < 1}
                        onClick={() => addOrBuy(product, false)}
                      >
                        {addingForProductId === product.id ? 'Adding...' : 'Add to Cart'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-success buy-action-btn"
                        disabled={addingForProductId === product.id || product.inventory < 1}
                        onClick={() => addOrBuy(product, true)}
                      >
                        Buy Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {!products.length && <p className="text-muted">No products found.</p>}
        </div>
      )}
    </div>
  );
}
