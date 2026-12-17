import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import {
  formatDate,
  formatPrice,
  getBookStatusBadgeClass,
  getRequestStatusBadgeClass,
} from '../utils/constants';
import DashboardCard from '../components/DashboardCard';
import LoadingSpinner from '../components/LoadingSpinner';

const DashboardPage = () => {
  usePageTitle('Student Dashboard');
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/stats');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner message="Loading your dashboard..." />;

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const myBooks = data?.myRecentBooks || [];
  const incoming = data?.incomingRequests || [];
  const sent = data?.sentRequests || [];
  const activity = data?.recentActivity || [];

  return (
    <div className="container py-4 py-md-5">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="h2 fw-bold mb-1">Welcome, {user?.name}</h1>
          <p className="text-muted small mb-0">
            {user?.college} • Student ID: <strong>{user?.studentId}</strong>
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/sell" className="btn btn-rebook">
            <i className="bi bi-plus-circle me-2" />
            List a Book
          </Link>
          <Link to="/requests" className="btn btn-rebook-outline">
            <i className="bi bi-inbox me-2" />
            Manage Requests
          </Link>
          <Link to="/profile" className="btn btn-light border">
            <i className="bi bi-person-gear me-1" />
            Profile
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-4 col-xl">
          <DashboardCard
            title="Total Books Listed"
            value={stats.totalBooksListed ?? 0}
            icon="bi-journal-bookmark"
          />
        </div>
        <div className="col-sm-6 col-lg-4 col-xl">
          <DashboardCard
            title="Active Listings"
            value={stats.activeListings ?? 0}
            icon="bi-check2-circle"
          />
        </div>
        <div className="col-sm-6 col-lg-4 col-xl">
          <DashboardCard
            title="Purchase Enquiries"
            value={stats.purchaseEnquiriesReceived ?? 0}
            icon="bi-bag-check"
            subtitle="Received"
          />
        </div>
        <div className="col-sm-6 col-lg-6 col-xl">
          <DashboardCard
            title="Exchange Requests"
            value={stats.exchangeRequestsReceived ?? 0}
            icon="bi-arrow-left-right"
            subtitle="Received"
          />
        </div>
        <div className="col-sm-12 col-lg-6 col-xl">
          <DashboardCard
            title="Requests Sent"
            value={stats.requestsSent ?? 0}
            icon="bi-send"
          />
        </div>
      </div>

      <div className="row g-4">
        {/* My Book Listings */}
        <div className="col-lg-6">
          <div className="rebook-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">My Book Listings</h5>
              <Link to="/my-listings" className="small text-success fw-semibold text-decoration-none">
                View All
              </Link>
            </div>

            {myBooks.length === 0 ? (
              <p className="text-muted small mb-0">
                You have not listed any books yet.{' '}
                <Link to="/sell" className="text-success fw-semibold">
                  Sell or exchange a book
                </Link>
                .
              </p>
            ) : (
              <div className="list-group list-group-flush">
                {myBooks.map((book) => (
                  <div
                    key={book._id}
                    className="list-group-item px-0 d-flex justify-content-between align-items-center"
                  >
                    <div>
                      <Link
                        to={`/books/${book._id}`}
                        className="fw-semibold text-decoration-none text-dark"
                      >
                        {book.title}
                      </Link>
                      <div className="small text-muted">
                        {book.listingType} •{' '}
                        {book.listingType === 'Exchange' ? 'Swap' : formatPrice(book.price)}
                      </div>
                    </div>
                    <span className={`badge ${getBookStatusBadgeClass(book.status)}`}>
                      {book.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Incoming Requests */}
        <div className="col-lg-6">
          <div className="rebook-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Incoming Requests</h5>
              <Link to="/requests" className="small text-success fw-semibold text-decoration-none">
                Manage All
              </Link>
            </div>

            {incoming.length === 0 ? (
              <p className="text-muted small mb-0">No incoming enquiries or exchange requests yet.</p>
            ) : (
              <div className="list-group list-group-flush">
                {incoming.map((reqItem) => (
                  <div
                    key={reqItem._id}
                    className="list-group-item px-0 d-flex justify-content-between align-items-center"
                  >
                    <div>
                      <div className="fw-semibold small">{reqItem.bookId?.title || 'Book'}</div>
                      <div className="small text-muted">
                        {reqItem.requestType} from {reqItem.requesterId?.name || 'Student'}
                      </div>
                    </div>
                    <span className={`badge ${getRequestStatusBadgeClass(reqItem.status)}`}>
                      {reqItem.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sent Requests */}
        <div className="col-lg-6">
          <div className="rebook-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Sent Requests</h5>
              <Link to="/requests" className="small text-success fw-semibold text-decoration-none">
                View Details
              </Link>
            </div>

            {sent.length === 0 ? (
              <p className="text-muted small mb-0">
                You haven&apos;t sent any purchase or exchange requests yet.
              </p>
            ) : (
              <div className="list-group list-group-flush">
                {sent.map((reqItem) => (
                  <div
                    key={reqItem._id}
                    className="list-group-item px-0 d-flex justify-content-between align-items-center"
                  >
                    <div>
                      <div className="fw-semibold small">{reqItem.bookId?.title || 'Book'}</div>
                      <div className="small text-muted">
                        {reqItem.requestType} to {reqItem.ownerId?.name || 'Owner'}
                      </div>
                    </div>
                    <span className={`badge ${getRequestStatusBadgeClass(reqItem.status)}`}>
                      {reqItem.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="col-lg-6">
          <div className="rebook-card p-4 h-100">
            <h5 className="fw-bold mb-3">Recent Activity</h5>
            {activity.length === 0 ? (
              <p className="text-muted small mb-0">No recent activity to display.</p>
            ) : (
              <ul className="list-unstyled mb-0 d-grid gap-2 small">
                {activity.map((item) => (
                  <li key={item.id} className="p-2 rounded bg-light border d-flex justify-content-between gap-2">
                    <span>{item.title}</span>
                    <span className="text-muted text-nowrap">{formatDate(item.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
