import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const categoryNav = [
  { label: 'Men', category: 'Accessories' },
  { label: 'Women', category: 'Home' },
  { label: 'Kids', category: 'Wearables' },
  { label: 'Home', category: 'Home' }
];

function primaryLinkClass({ isActive }) {
  return `primary-nav-link ${isActive ? 'is-active' : ''}`;
}

function utilityLinkClass({ isActive }) {
  return `utility-link ${isActive ? 'is-active' : ''}`;
}

function iconRailLinkClass({ isActive }) {
  return `nav-icon-link ${isActive ? 'is-active' : ''}`;
}

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.25a4.75 4.75 0 1 1 0 9.5 4.75 4.75 0 0 1 0-9.5Zm0 11.75c4.93 0 8.5 2.38 8.5 5.25a.75.75 0 0 1-1.5 0c0-1.78-2.76-3.75-7-3.75s-7 1.97-7 3.75a.75.75 0 0 1-1.5 0C3.5 17.38 7.07 15 12 15Z" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5a.75.75 0 0 1 .34.08l7 3.5a.75.75 0 0 1 .41.67v5.74c0 3.99-2.23 7.63-5.77 9.42l-1.64.83a.75.75 0 0 1-.68 0l-1.64-.83A10.49 10.49 0 0 1 4.25 12.5V6.75a.75.75 0 0 1 .41-.67l7-3.5A.75.75 0 0 1 12 2.5Zm0 1.59L5.75 7.18v5.32c0 3.42 1.91 6.54 4.95 8.08L12 21.25l1.3-.66a8.99 8.99 0 0 0 4.95-8.09V7.18L12 4.09Zm-1.25 7.16c0 .69.56 1.25 1.25 1.25h.01a1.25 1.25 0 1 0-1.26-1.25Zm1.25 2.85c-1.52 0-2.75 1.1-2.75 2.45a.75.75 0 0 0 1.5 0c0-.48.56-.95 1.25-.95s1.25.47 1.25.95a.75.75 0 1 0 1.5 0c0-1.35-1.23-2.45-2.75-2.45Z" />
    </svg>
  );
}

function IconCart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.25 4.75a.75.75 0 0 1 .75-.75h1.64c.83 0 1.55.57 1.74 1.38l.35 1.5h11.52c1.16 0 2.01 1.1 1.7 2.21l-1.32 4.65a1.75 1.75 0 0 1-1.68 1.27H9.52a1.75 1.75 0 0 1-1.69-1.3L6.2 6.72a.25.25 0 0 0-.24-.2H4a.75.75 0 0 1-.75-.77Zm5.03 3.63 1.01 4.32c.03.11.12.19.23.19h8.42c.11 0 .2-.07.23-.18l1.32-4.65a.25.25 0 0 0-.24-.32H8.28ZM9.5 17a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />
    </svg>
  );
}

function IconOrders() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3.25A2.75 2.75 0 0 0 3.25 6v12A2.75 2.75 0 0 0 6 20.75h12A2.75 2.75 0 0 0 20.75 18V8.56a.75.75 0 0 0-.22-.53l-4.56-4.56a.75.75 0 0 0-.53-.22H6ZM4.75 6c0-.69.56-1.25 1.25-1.25h8.69L19.25 9.3V18c0 .69-.56 1.25-1.25 1.25H6c-.69 0-1.25-.56-1.25-1.25V6Zm3 4.25a.75.75 0 0 1 .75-.75h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1-.75-.75Zm0 4a.75.75 0 0 1 .75-.75h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1-.75-.75Z" />
    </svg>
  );
}

function IconProfile() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.75a9.25 9.25 0 1 1 0 18.5 9.25 9.25 0 0 1 0-18.5Zm0 1.5a7.75 7.75 0 0 0-5.37 13.34c.85-1.32 2.41-2.22 4.21-2.22h2.33c1.8 0 3.36.9 4.21 2.22A7.75 7.75 0 0 0 12 4.25Zm-2.6 7.17A2.6 2.6 0 1 0 12 8.82a2.6 2.6 0 0 0-2.6 2.6Zm3.77 5.45h-2.33c-1.24 0-2.31.61-2.98 1.55A7.72 7.72 0 0 0 12 20c1.56 0 3.01-.46 4.23-1.25a3.63 3.63 0 0 0-3.06-1.88Z" />
    </svg>
  );
}

export default function AppNavbar() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }

    const onDocumentClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const onEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', onDocumentClick);
    document.addEventListener('keydown', onEscape);

    return () => {
      document.removeEventListener('mousedown', onDocumentClick);
      document.removeEventListener('keydown', onEscape);
    };
  }, [menuOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(`/products?search=${encodeURIComponent(search.trim())}`);
  };

  const closeAccountMenu = () => {
    setMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
  };

  return (
    <header className="myntra-shell sticky-top">
      <nav className="navbar navbar-expand-xl myntra-navbar shadow-sm">
        <div className="container-fluid px-3 px-lg-4">
          <Link className="brand-logo" to="/">
            <span className="brand-mark">S</span>
            <span className="brand-text">Shopez</span>
          </Link>

          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNavbar"
            aria-controls="mainNavbar"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className="collapse navbar-collapse" id="mainNavbar">
            <ul className="navbar-nav ms-xl-4 me-xl-3 mb-3 mb-xl-0">
              {categoryNav.map((item) => (
                <li className="nav-item" key={item.label}>
                  <NavLink
                    to={`/products?category=${encodeURIComponent(item.category)}`}
                    className={primaryLinkClass}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>

            <form className="myntra-search me-xl-3 mb-3 mb-xl-0" onSubmit={submitSearch}>
              <input
                className="form-control"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products, brands and categories"
                aria-label="Search products"
              />
              <button className="btn btn-search" type="submit">Search</button>
            </form>

            <div className="nav-icon-rail ms-xl-auto">
              {!isAuthenticated && (
                <NavLink to="/login" className={iconRailLinkClass} title="Login" aria-label="Login">
                  <IconUser />
                  <span>Login</span>
                </NavLink>
              )}

              {isAuthenticated && (
                <NavLink to="/orders" className={iconRailLinkClass} title="Orders" aria-label="Orders">
                  <IconOrders />
                  <span>Orders</span>
                </NavLink>
              )}

              {isAuthenticated && (
                <NavLink to="/cart" className={iconRailLinkClass} title="Cart" aria-label="Cart">
                  <IconCart />
                  <span>Cart</span>
                </NavLink>
              )}

              <NavLink
                to={isAdmin ? '/admin' : '/admin-login'}
                className={iconRailLinkClass}
                title={isAdmin ? 'Admin Panel' : 'Admin Login'}
                aria-label={isAdmin ? 'Admin Panel' : 'Admin Login'}
              >
                <IconShield />
                <span>Admin</span>
              </NavLink>

              <div className="account-menu-wrap" ref={menuRef}>
                <button
                  type="button"
                  className={`nav-icon-button ${menuOpen ? 'is-open' : ''}`}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                  aria-label="Open profile menu"
                >
                  <IconProfile />
                </button>

                {menuOpen && (
                  <div className="account-popover">
                    {isAuthenticated ? (
                      <>
                        <p className="account-name">{user?.name || 'User'}</p>
                        <p className="account-email">{user?.email || 'No email'}</p>
                        <span className="account-role">{(user?.role || 'user').toUpperCase()}</span>
                        <div className="account-popover-actions">
                          <Link to="/orders" onClick={closeAccountMenu}>User Profile</Link>
                          {isAdmin && <Link to="/admin" onClick={closeAccountMenu}>Admin Dashboard</Link>}
                          <button type="button" onClick={handleLogout}>Logout</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="account-name">Guest User</p>
                        <p className="account-email">Login to access your profile details.</p>
                        <div className="account-popover-actions">
                          <Link to="/login" onClick={closeAccountMenu}>Login</Link>
                          <Link to="/admin-login" onClick={closeAccountMenu}>Admin Login</Link>
                          <Link to="/register" onClick={closeAccountMenu}>Create Account</Link>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="utility-strip">
        <div className="container d-flex flex-wrap gap-3 py-2">
          <NavLink to="/products?search=deal" className={utilityLinkClass}>Today Deals</NavLink>
          <NavLink to="/products" className={utilityLinkClass}>New Arrivals</NavLink>
          <NavLink to="/products?search=gift" className={utilityLinkClass}>Gift Cards</NavLink>
          {isAdmin && <NavLink to="/market" className={utilityLinkClass}>Live Market</NavLink>}
          {isAdmin && <NavLink to="/customer-service" className={utilityLinkClass}>Customer Service</NavLink>}
        </div>
      </div>
    </header>
  );
}
