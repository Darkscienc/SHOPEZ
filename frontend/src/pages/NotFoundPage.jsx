import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="text-center py-5">
      <h1 className="display-6">404 - Page Not Found</h1>
      <p className="text-muted">The page you requested does not exist.</p>
      <Link to="/" className="btn btn-primary">Back Home</Link>
    </div>
  );
}

