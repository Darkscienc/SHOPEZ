import { Link } from 'react-router-dom';

export default function CustomerServicePage() {
  return (
    <section className="py-3">
      <div className="card shadow-sm border-0">
        <div className="card-body p-4">
          <h1 className="h3 mb-2">Customer Service Console</h1>
          <p className="text-muted mb-4">
            This area is restricted to admin users for customer assistance and order issue handling.
          </p>

          <div className="row g-3">
            <div className="col-md-6">
              <div className="p-3 border rounded h-100">
                <h2 className="h6 mb-2">Order Management</h2>
                <p className="small text-muted mb-3">
                  Review and update order statuses for delivery and support cases.
                </p>
                <Link className="btn btn-sm btn-primary" to="/admin">Open Admin Panel</Link>
              </div>
            </div>
            <div className="col-md-6">
              <div className="p-3 border rounded h-100">
                <h2 className="h6 mb-2">User Assistance</h2>
                <p className="small text-muted mb-3">
                  Inspect user accounts and activity logs before responding to customer issues.
                </p>
                <Link className="btn btn-sm btn-outline-primary" to="/admin">View User Activity</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
