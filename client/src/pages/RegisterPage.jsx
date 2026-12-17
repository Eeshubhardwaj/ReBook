import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';

const RegisterPage = () => {
  usePageTitle('Create Account');
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    college: '',
    email: '',
    studentId: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, college, email, studentId, password, confirmPassword } = formData;

    if (!name.trim() || !college.trim() || !email.trim() || !studentId.trim() || !password) {
      setError('All fields are required.');
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register(formData);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="rebook-card p-4 p-md-5">
            <div className="text-center mb-4">
              <span className="rebook-brand-icon mb-2">
                <i className="bi bi-person-plus" />
              </span>
              <h2 className="h4 fw-bold mb-1">Join ReBook</h2>
              <p className="text-muted small mb-0">
                Create your student account to buy, sell, and exchange textbooks
              </p>
            </div>

            {error && (
              <div className="alert alert-danger small" role="alert">
                <i className="bi bi-exclamation-circle me-2" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g., Ananya Rao"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Student ID / Roll Number</label>
                  <input
                    type="text"
                    className="form-control"
                    name="studentId"
                    value={formData.studentId}
                    onChange={handleChange}
                    placeholder="e.g., MCA2026-019"
                    required
                  />
                </div>

                <div className="col-12">
                  <label className="form-label small fw-semibold">College Name</label>
                  <input
                    type="text"
                    className="form-control"
                    name="college"
                    value={formData.college}
                    onChange={handleChange}
                    placeholder="e.g., Department of Computer Science, University"
                    required
                  />
                </div>

                <div className="col-12">
                  <label className="form-label small fw-semibold">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="student@college.edu"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="At least 6 characters"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Confirm Password</label>
                  <input
                    type="password"
                    className="form-control"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    required
                  />
                </div>

                <div className="col-12 pt-2">
                  <button
                    type="submit"
                    className="btn btn-rebook w-100 py-2"
                    disabled={submitting}
                  >
                    {submitting ? 'Creating Account...' : 'Create Student Account'}
                  </button>
                </div>
              </div>
            </form>

            <p className="text-center small text-muted mt-4 mb-0">
              Already have an account?{' '}
              <Link to="/login" className="fw-semibold text-success text-decoration-none">
                Log in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
