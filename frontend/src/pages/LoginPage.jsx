import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import FeedbackMessage from '../components/FeedbackMessage';
import { useAuth } from '../context/AuthContext';

function parseError(error) {
  if (!error?.response?.data && (error?.code === 'ERR_NETWORK' || error?.code === 'ECONNABORTED')) {
    return 'Cannot reach API server. Start backend on http://localhost:5000 and try again.';
  }
  return error?.response?.data?.message || 'Login failed. Please verify your credentials.';
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      const authData = await login({
        email: form.email.trim(),
        password: form.password
      });
      if (location.state?.from) {
        navigate(location.state.from, { replace: true });
      } else if (authData?.user?.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/products', { replace: true });
      }
    } catch (err) {
      setError(parseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="row justify-content-center py-4">
      <div className="col-md-6 col-lg-4">
        <div className="card shadow-sm">
          <div className="card-body p-4">
            <h1 className="h4 mb-3">Login</h1>
            <FeedbackMessage message={error} />

            <form onSubmit={onSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label" htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={onChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={onChange}
                  required
                />
              </div>

              <button className="btn btn-primary w-100" type="submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Login'}
              </button>
            </form>

            <p className="text-muted mt-3 mb-0">
              New user? <Link to="/register">Create an account</Link>
            </p>
            <p className="text-muted mt-1 mb-0">
              Admin access? <Link to="/admin-login">Login as admin</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

