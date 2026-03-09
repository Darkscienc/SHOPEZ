import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import FeedbackMessage from '../components/FeedbackMessage';
import { useAuth } from '../context/AuthContext';

function parseError(error) {
  if (!error?.response?.data && (error?.code === 'ERR_NETWORK' || error?.code === 'ECONNABORTED')) {
    return 'Cannot reach API server. Start backend on http://localhost:5000 and try again.';
  }
  return error?.response?.data?.message || 'Admin login failed. Please verify your credentials.';
}

export default function AdminLoginPage() {
  const { adminLogin, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password.trim()) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    try {
      await adminLogin({
        email: form.email.trim(),
        password: form.password
      });
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(parseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="row justify-content-center py-4">
      <div className="col-md-6 col-lg-4">
        <div className="card shadow-sm border-danger-subtle">
          <div className="card-body p-4">
            <h1 className="h4 mb-1">Admin Login</h1>
            <p className="text-muted small mb-3">Only admin accounts can access product management.</p>
            <FeedbackMessage message={error} />

            <form onSubmit={onSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label" htmlFor="admin-email">Email</label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={onChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="admin-password">Password</label>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={onChange}
                  required
                />
              </div>

              <button className="btn btn-danger w-100" type="submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Login as Admin'}
              </button>
            </form>

            <p className="text-muted mt-3 mb-0">
              User login? <Link to="/login">Go to user login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
