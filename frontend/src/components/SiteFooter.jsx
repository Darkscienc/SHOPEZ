import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const trustPoints = [
  {
    title: 'Secure Checkout',
    copy: 'Trusted payments with layered transaction security.',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5a.75.75 0 0 1 .34.08l7 3.5a.75.75 0 0 1 .41.67v5.74c0 3.99-2.23 7.63-5.77 9.42l-1.64.83a.75.75 0 0 1-.68 0l-1.64-.83A10.49 10.49 0 0 1 4.25 12.5V6.75a.75.75 0 0 1 .41-.67l7-3.5A.75.75 0 0 1 12 2.5Zm0 1.59L5.75 7.18v5.32c0 3.42 1.91 6.54 4.95 8.08L12 21.25l1.3-.66a8.99 8.99 0 0 0 4.95-8.09V7.18L12 4.09Z" />
      </svg>
    )
  },
  {
    title: 'Fast Dispatch',
    copy: 'Orders are processed quickly with reliable tracking.',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3.75 4.5A2.25 2.25 0 0 1 6 2.25h8A2.25 2.25 0 0 1 16.25 4.5v1.25h2.53c.69 0 1.34.32 1.77.87l1.76 2.25c.24.3.37.68.37 1.06v4.57a2.25 2.25 0 0 1-2.25 2.25h-.8a2.75 2.75 0 1 1-5.5 0h-4.3a2.75 2.75 0 1 1-5.5 0H4.5a2.25 2.25 0 0 1-2.25-2.25V4.5Zm12.5 2.75v2.5h4.68l-1.54-1.98a.75.75 0 0 0-.59-.3h-2.55ZM6.75 16.75a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Zm10.25 0a1.25 1.25 0 1 0 .01 2.5 1.25 1.25 0 0 0-.01-2.5Z" />
      </svg>
    )
  },
  {
    title: 'Always On Support',
    copy: 'Quick help for order, account, and product issues.',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5a9.5 9.5 0 0 0-9.5 9.5v5.25a.75.75 0 0 0 .75.75h2.5a2.75 2.75 0 0 0 2.75-2.75V12A2.75 2.75 0 0 0 5.75 9.25H4.04a8 8 0 0 1 15.92 0h-1.71A2.75 2.75 0 0 0 15.5 12v3.25A2.75 2.75 0 0 0 18.25 18h1.14a2.5 2.5 0 0 1-2.39 1.75h-2a.75.75 0 0 0 0 1.5h2A4 4 0 0 0 21 17.25V12A9.5 9.5 0 0 0 12 2.5Z" />
      </svg>
    )
  }
];

const categoryLinks = [
  { label: 'Electronics', to: '/products?category=Electronics' },
  { label: 'Furniture', to: '/products?category=Furniture' },
  { label: 'Wearables', to: '/products?category=Wearables' },
  { label: 'Accessories', to: '/products?category=Accessories' },
  { label: 'Home', to: '/products?category=Home' }
];

const helpLinks = [
  { label: 'Shipping Info', to: '/info/shipping' },
  { label: 'Returns', to: '/info/returns' },
  { label: 'Track Order', to: '/info/track-order' }
];

const discoverLinks = [
  { label: 'Today Deals', to: '/products?search=deal' },
  { label: 'Gift Cards', to: '/info/gift-cards' },
  { label: 'Admin Panel', to: '/admin-login' }
];

const companyLinks = [
  { label: 'About Shopez', to: '/info/about' },
  { label: 'Careers', to: '/info/careers' },
  { label: 'Sell on Shopez', to: '/info/sell-on-shopez' },
  { label: 'Press', to: '/info/press' }
];

const socialLinks = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7.25 3.5A3.75 3.75 0 0 0 3.5 7.25v9.5a3.75 3.75 0 0 0 3.75 3.75h9.5a3.75 3.75 0 0 0 3.75-3.75v-9.5a3.75 3.75 0 0 0-3.75-3.75h-9.5Zm9.5 1.5c1.24 0 2.25 1.01 2.25 2.25v9.5c0 1.24-1.01 2.25-2.25 2.25h-9.5A2.25 2.25 0 0 1 5 16.75v-9.5C5 6.01 6.01 5 7.25 5h9.5Zm-4.75 2.25a4.75 4.75 0 1 0 0 9.5 4.75 4.75 0 0 0 0-9.5Zm0 1.5a3.25 3.25 0 1 1 0 6.5 3.25 3.25 0 0 1 0-6.5Zm5.1-.98a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z" />
      </svg>
    )
  },
  {
    label: 'Facebook',
    href: 'https://www.facebook.com',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M13.5 3.25h2.25a.75.75 0 0 1 0 1.5H13.5c-.69 0-1.25.56-1.25 1.25v2h3.25a.75.75 0 0 1 .74.87l-.5 3a.75.75 0 0 1-.74.63h-2.75v7.75a.75.75 0 0 1-1.5 0V12.5H8.5a.75.75 0 0 1 0-1.5h2.25V6a2.75 2.75 0 0 1 2.75-2.75Z" />
      </svg>
    )
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21.36 8.29a2.6 2.6 0 0 0-1.83-1.84C17.91 6 12 6 12 6s-5.91 0-7.53.45a2.6 2.6 0 0 0-1.83 1.84C2.2 9.93 2.2 12 2.2 12s0 2.07.44 3.71a2.6 2.6 0 0 0 1.83 1.84C6.09 18 12 18 12 18s5.91 0 7.53-.45a2.6 2.6 0 0 0 1.83-1.84c.44-1.64.44-3.71.44-3.71s0-2.07-.44-3.71ZM10.25 14.5v-5l4.5 2.5-4.5 2.5Z" />
      </svg>
    )
  }
];

function linkItem(item) {
  return (
    <li key={item.label}>
      <Link to={item.to} className="footer-link">{item.label}</Link>
    </li>
  );
}

export default function SiteFooter() {
  const { isAdmin } = useAuth();
  const scopedHelpLinks = isAdmin
    ? [{ label: 'Customer Service', to: '/customer-service' }].concat(helpLinks)
    : helpLinks;
  const scopedDiscoverLinks = isAdmin
    ? [{ label: 'Live Market', to: '/market' }].concat(discoverLinks)
    : discoverLinks;
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer mt-auto">
      <div className="footer-glow" aria-hidden="true" />
      <div className="container py-4 py-lg-5 position-relative">
        <div className="footer-trust-grid mb-4 mb-lg-5">
          {trustPoints.map((point) => (
            <article className="footer-trust-item" key={point.title}>
              <span className="trust-icon" aria-hidden="true">{point.icon}</span>
              <div>
                <h3 className="trust-title">{point.title}</h3>
                <p className="trust-copy mb-0">{point.copy}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="row g-4">
          <div className="col-lg-5">
            <section className="footer-brand-panel h-100">
              <Link className="footer-brand-logo" to="/">
                <span className="footer-brand-mark">S</span>
                <span className="footer-brand-word">Shopez</span>
              </Link>
              <p className="footer-copy mb-3">
                Explore trend-forward products, faster checkout, and a shopping experience designed for modern buyers.
              </p>

              <form className="footer-newsletter mb-3" onSubmit={(event) => event.preventDefault()}>
                <input className="form-control" type="email" placeholder="Enter email for offers" aria-label="Email for offers" />
                <button type="submit" className="btn btn-light">Subscribe</button>
              </form>

              <div className="footer-socials">
                {socialLinks.map((item) => (
                  <a key={item.label} className="footer-social-link" href={item.href} target="_blank" rel="noreferrer" aria-label={item.label}>
                    {item.icon}
                  </a>
                ))}
              </div>
            </section>
          </div>

          <div className="col-lg-7">
            <section className="footer-links-panel h-100">
              <div className="row g-4">
                <div className="col-sm-6 col-xl-3">
                  <h3 className="footer-heading">Shop</h3>
                  <ul className="footer-list">
                    {categoryLinks.map(linkItem)}
                  </ul>
                </div>

                <div className="col-sm-6 col-xl-3">
                  <h3 className="footer-heading">Support</h3>
                  <ul className="footer-list">
                    {scopedHelpLinks.map(linkItem)}
                  </ul>
                </div>

                <div className="col-sm-6 col-xl-3">
                  <h3 className="footer-heading">Discover</h3>
                  <ul className="footer-list">
                    {scopedDiscoverLinks.map(linkItem)}
                  </ul>
                </div>

                <div className="col-sm-6 col-xl-3">
                  <h3 className="footer-heading">Company</h3>
                  <ul className="footer-list">
                    {companyLinks.map(linkItem)}
                  </ul>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container py-3 d-flex justify-content-between flex-wrap gap-2">
          <small>{currentYear} Shopez. All rights reserved.</small>
          <small>Secure payments • Easy returns • Fast shipping</small>
        </div>
      </div>
    </footer>
  );
}
