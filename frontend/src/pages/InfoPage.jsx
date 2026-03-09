import { Link, useParams } from 'react-router-dom';

const infoContent = {
  shipping: {
    title: 'Shipping Information',
    description: 'Shopez delivers to most serviceable locations with tracking-enabled shipments.',
    points: [
      'Standard dispatch in 24-48 hours for in-stock products.',
      'Delivery timeline depends on destination and courier network.',
      'Real-time tracking updates are available after shipment confirmation.'
    ]
  },
  returns: {
    title: 'Returns & Refunds',
    description: 'Easy return options are available for eligible products under return policy rules.',
    points: [
      'Return request window depends on item type and policy.',
      'Products should be unused and returned with original packaging.',
      'Refunds are processed after pickup and quality checks.'
    ]
  },
  'track-order': {
    title: 'Track Your Order',
    description: 'Track progress from order confirmation to final delivery.',
    points: [
      'Open the Orders section after login to see shipment milestones.',
      'Tracking IDs are shared once the package is handed to courier.',
      'For delays, contact support with your order ID.'
    ]
  },
  'gift-cards': {
    title: 'Gift Cards',
    description: 'Send gift cards to friends and family for flexible shopping.',
    points: [
      'Choose preset values and instant digital delivery.',
      'Gift cards can be redeemed at checkout.',
      'Codes are non-transferable after redemption.'
    ]
  },
  about: {
    title: 'About Shopez',
    description: 'Shopez is a modern shopping platform focused on experience, trust, and speed.',
    points: [
      'Curated products across multiple categories.',
      'Fast checkout and simple order flow.',
      'Admin-first operations for catalog and service quality.'
    ]
  },
  careers: {
    title: 'Careers',
    description: 'We are always looking for builders, designers, and operators.',
    points: [
      'Roles across product, engineering, design, and operations.',
      'Collaborative culture with impact-driven ownership.',
      'Hybrid-friendly opportunities based on role requirements.'
    ]
  },
  'sell-on-shopez': {
    title: 'Sell on Shopez',
    description: 'Grow your business by listing products on Shopez.',
    points: [
      'Create your catalog with clear pricing and inventory.',
      'Use dashboard tools to manage products and order flow.',
      'Expand your reach with marketplace visibility.'
    ]
  },
  press: {
    title: 'Press & Media',
    description: 'For media queries and brand assets, connect with our communications team.',
    points: [
      'Official brand information and product updates.',
      'Press resources for partner announcements.',
      'Contact details for interviews and briefings.'
    ]
  }
};

export default function InfoPage() {
  const { slug } = useParams();
  const content = infoContent[slug] || {
    title: 'Information',
    description: 'Requested content is not available right now.',
    points: ['Try browsing products or contact support for assistance.']
  };

  return (
    <section className="py-3">
      <div className="card shadow-sm border-0">
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 mb-2">{content.title}</h1>
          <p className="text-muted mb-3">{content.description}</p>
          <ul className="mb-4">
            {content.points.map((point) => (
              <li key={point} className="mb-2 text-muted">{point}</li>
            ))}
          </ul>
          <div className="d-flex gap-2 flex-wrap">
            <Link to="/products" className="btn btn-primary">Browse Products</Link>
            <Link to="/" className="btn btn-outline-secondary">Back to Home</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
