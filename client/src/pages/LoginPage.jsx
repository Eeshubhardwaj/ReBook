import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';

const LoginPage = () => {
  usePageTitle('Log In');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({ email: email.trim(), password });
      const fallbackPath = data.user?.role === 'admin' ? '/admin' : '/dashboard';
      const destination = location.state?.from?.pathname || fallbackPath;
      navigate(destination, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-5">
          <div className="rebook-card p-4 p-md-5">
            <div className="text-center mb-4">
              <span className="rebook-brand-icon mb-2">
                <i className="bi bi-box-arrow-in-right" />
              </span>
              <h2 className="h4 fw-bold mb-1">Welcome Back</h2>
              <p className="text-muted small mb-0">Log in to manage your books and requests</p>
            </div>

            {error && (
              <div className="alert alert-danger small" role="alert">
                <i className="bi bi-exclamation-circle me-2" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@rebook.edu"
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold">Password</label>
                <input
                  type="password"
                  className="form-control"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  required
                />
              </div>

              <button type="submit" className="btn btn-rebook w-100 py-2" disabled={submitting}>
                {submitting ? 'Signing In...' : 'Log In'}
              </button>
            </form>

            {/* Helpful Demo Quick-Fill for Academic Evaluation */}
            <div className="mt-4 p-3 rounded border bg-light small">
              <div className="fw-semibold mb-2 text-muted">
                <i className="bi bi-info-circle me-1" />
                Demo Accounts (after running seed script):
              </div>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-success"
                  onClick={() => fillDemoAccount('aarav@rebook.edu', 'Student@123')}
                >
                  Student Demo
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => fillDemoAccount('admin@rebook.edu', 'Admin@123')}
                >
                  Admin Demo
                </button>
              </div>
            </div>

            <p className="text-center small text-muted mt-4 mb-0">
              New to ReBook?{' '}
              <Link to="/register" className="fw-semibold text-success text-decoration-none">
                Register as a student
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
