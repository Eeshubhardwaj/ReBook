import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import {
  BOOK_CATEGORIES,
  formatDate,
  formatPrice,
  getBookStatusBadgeClass,
  getRequestStatusBadgeClass,
} from '../utils/constants';
import DashboardCard from '../components/DashboardCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmationModal from '../components/ConfirmationModal';

const AdminDashboardPage = () => {
  usePageTitle('Admin Dashboard');
  const [activeTab, setActiveTab] = useState('books');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [books, setBooks] = useState([]);
  const [requests, setRequests] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', text: '' });

  // Filters
  const [bookSearchInput, setBookSearchInput] = useState('');
  const [debouncedBookSearch, setDebouncedBookSearch] = useState('');
  const [bookCategory, setBookCategory] = useState('All');
  const [bookStatus, setBookStatus] = useState('All');
  const [reqTypeFilter, setReqTypeFilter] = useState('All');
  const [reqStatusFilter, setReqStatusFilter] = useState('All');

  // Confirmation modals
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [userStatusTarget, setUserStatusTarget] = useState(null);
  const [togglingUser, setTogglingUser] = useState(false);

  // Debounce search input so typing never loses focus or spams API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedBookSearch(bookSearchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [bookSearchInput]);

  const loadSummaryAndUsers = useCallback(async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to load admin summary.') });
    }
  }, []);

  const loadBooks = useCallback(async () => {
    setTableLoading(true);
    try {
      const booksRes = await api.get('/admin/books', {
        params: { search: debouncedBookSearch, category: bookCategory, status: bookStatus },
      });
      setBooks(booksRes.data.books || []);
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to load books.') });
    } finally {
      setTableLoading(false);
    }
  }, [debouncedBookSearch, bookCategory, bookStatus]);

  const loadRequests = useCallback(async () => {
    setTableLoading(true);
    try {
      const reqRes = await api.get('/admin/requests', {
        params: { requestType: reqTypeFilter, status: reqStatusFilter },
      });
      setRequests(reqRes.data.requests || []);
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to load requests.') });
    } finally {
      setTableLoading(false);
    }
  }, [reqTypeFilter, reqStatusFilter]);

  useEffect(() => {
    const init = async () => {
      setInitialLoading(true);
      await Promise.all([loadSummaryAndUsers(), loadBooks(), loadRequests()]);
      setInitialLoading(false);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!initialLoading) loadBooks();
  }, [debouncedBookSearch, bookCategory, bookStatus, initialLoading, loadBooks]);

  useEffect(() => {
    if (!initialLoading) loadRequests();
  }, [reqTypeFilter, reqStatusFilter, initialLoading, loadRequests]);

  const handleConfirmUserToggle = async () => {
    if (!userStatusTarget) return;
    setTogglingUser(true);
    try {
      const res = await api.patch(`/admin/users/${userStatusTarget._id}/status`, {
        isActive: !userStatusTarget.isActive,
      });
      setAlert({ type: 'success', text: res.data.message });
      setUserStatusTarget(null);
      await loadSummaryAndUsers();
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Unable to update user status.') });
    } finally {
      setTogglingUser(false);
    }
  };

  const handleConfirmRemoveBook = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      const res = await api.delete(`/admin/books/${removeTarget._id}`);
      setAlert({ type: 'success', text: res.data.message });
      setRemoveTarget(null);
      await Promise.all([loadSummaryAndUsers(), loadBooks(), loadRequests()]);
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Unable to remove listing.') });
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="mb-4">
        <span className="hero-badge mb-2">
          <i className="bi bi-shield-lock me-1" />
          Administrator Panel
        </span>
        <h1 className="h2 fw-bold mb-1">ReBook Admin Dashboard</h1>
        <p className="text-muted small mb-0">
          Monitor platform statistics, manage student accounts, moderate listings, and track
          requests.
        </p>
      </div>

      {alert.text && (
        <div className={`alert alert-${alert.type} alert-dismissible`}>
          {alert.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlert({ type: '', text: '' })}
          />
        </div>
      )}

      {initialLoading ? (
        <LoadingSpinner message="Loading administrator records..." />
      ) : (
        <>
          {/* Platform Statistics */}
          {stats && (
            <div className="row g-3 mb-4">
              <div className="col-sm-6 col-lg-4 col-xl">
                <DashboardCard
                  title="Registered Students"
                  value={stats.totalStudents}
                  icon="bi-people"
                />
              </div>
              <div className="col-sm-6 col-lg-4 col-xl">
                <DashboardCard
                  title="Total Books Listed"
                  value={stats.totalBooks}
                  icon="bi-bookshelf"
                />
              </div>
              <div className="col-sm-6 col-lg-4 col-xl">
                <DashboardCard
                  title="Available Books"
                  value={stats.availableBooks}
                  icon="bi-check-circle"
                />
              </div>
              <div className="col-sm-6 col-lg-6 col-xl">
                <DashboardCard
                  title="Sale Requests"
                  value={stats.totalPurchaseRequests}
                  icon="bi-bag"
                />
              </div>
              <div className="col-sm-12 col-lg-6 col-xl">
                <DashboardCard
                  title="Exchange Requests"
                  value={stats.totalExchangeRequests}
                  icon="bi-arrow-left-right"
                />
              </div>
            </div>
          )}

          {/* Admin Tabs */}
          <ul className="nav nav-tabs mb-4">
            <li className="nav-item">
              <button
                className={`nav-link ${activeTab === 'books' ? 'active' : ''}`}
                onClick={() => setActiveTab('books')}
              >
                <i className="bi bi-book me-2" />
                Book Listings ({books.length})
              </button>
            </li>
            <li className="nav-item">
              <button
                className={`nav-link ${activeTab === 'users' ? 'active' : ''}`}
                onClick={() => setActiveTab('users')}
              >
                <i className="bi bi-people me-2" />
                Users ({users.length})
              </button>
            </li>
            <li className="nav-item">
              <button
                className={`nav-link ${activeTab === 'requests' ? 'active' : ''}`}
                onClick={() => setActiveTab('requests')}
              >
                <i className="bi bi-inbox me-2" />
                Requests ({requests.length})
              </button>
            </li>
          </ul>

          {activeTab === 'books' ? (
            <div className="rebook-card p-3 p-md-4">
              <div className="row g-2 mb-3">
                <div className="col-md-5">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Search books by title, author, or subject..."
                    value={bookSearchInput}
                    onChange={(e) => setBookSearchInput(e.target.value)}
                  />
                </div>
                <div className="col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={bookCategory}
                    onChange={(e) => setBookCategory(e.target.value)}
                  >
                    <option value="All">All Categories</option>
                    {BOOK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <select
                    className="form-select form-select-sm"
                    value={bookStatus}
                    onChange={(e) => setBookStatus(e.target.value)}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Available">Available</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Completed">Completed</option>
                    <option value="Removed">Removed</option>
                  </select>
                </div>
              </div>

              {tableLoading ? (
                <LoadingSpinner message="Filtering listings..." />
              ) : books.length === 0 ? (
                <p className="text-muted small text-center py-4 mb-0">
                  No book listings match the selected filters.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle small mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Title</th>
                        <th>Category</th>
                        <th>Owner</th>
                        <th>Type / Price</th>
                        <th>Status</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {books.map((book) => (
                        <tr key={book._id}>
                          <td>
                            <Link
                              to={`/books/${book._id}`}
                              className="fw-semibold text-decoration-none"
                            >
                              {book.title}
                            </Link>
                            <div className="text-muted">{book.author}</div>
                          </td>
                          <td>{book.category}</td>
                          <td>
                            <div>{book.ownerId?.name || 'Unknown'}</div>
                            <div className="text-muted">{book.ownerId?.email}</div>
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border me-1">
                              {book.listingType}
                            </span>
                            {book.listingType !== 'Exchange' && formatPrice(book.price)}
                          </td>
                          <td>
                            <span className={`badge ${getBookStatusBadgeClass(book.status)}`}>
                              {book.status}
                            </span>
                          </td>
                          <td className="text-end">
                            {book.status !== 'Removed' ? (
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => setRemoveTarget(book)}
                              >
                                Remove
                              </button>
                            ) : (
                              <span className="text-muted">Removed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : activeTab === 'users' ? (
            <div className="rebook-card p-3 p-md-4">
              <div className="table-responsive">
                <table className="table table-hover align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Name &amp; Email</th>
                      <th>Student ID</th>
                      <th>College</th>
                      <th>Role</th>
                      <th>Listings</th>
                      <th>Account Status</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <div className="fw-semibold">{u.name}</div>
                          <div className="text-muted">{u.email}</div>
                        </td>
                        <td>{u.studentId}</td>
                        <td>{u.college}</td>
                        <td>
                          <span
                            className={`badge ${
                              u.role === 'admin'
                                ? 'bg-dark'
                                : 'bg-success-subtle text-success border'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td>{u.listingsCount ?? 0}</td>
                        <td>
                          <span className={`badge ${u.isActive ? 'bg-success' : 'bg-danger'}`}>
                            {u.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="text-end">
                          {u.role !== 'admin' && (
                            <button
                              className={`btn btn-sm ${
                                u.isActive ? 'btn-outline-danger' : 'btn-outline-success'
                              }`}
                              onClick={() => setUserStatusTarget(u)}
                            >
                              {u.isActive ? 'Disable' : 'Enable'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rebook-card p-3 p-md-4">
              <div className="row g-2 mb-3">
                <div className="col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={reqTypeFilter}
                    onChange={(e) => setReqTypeFilter(e.target.value)}
                  >
                    <option value="All">All Request Types</option>
                    <option value="Purchase">Purchase Enquiries</option>
                    <option value="Exchange">Exchange Requests</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <select
                    className="form-select form-select-sm"
                    value={reqStatusFilter}
                    onChange={(e) => setReqStatusFilter(e.target.value)}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Accepted">Accepted</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              {tableLoading ? (
                <LoadingSpinner message="Filtering requests..." />
              ) : requests.length === 0 ? (
                <p className="text-muted small text-center py-4 mb-0">
                  No requests match the selected filters.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle small mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Book</th>
                        <th>Type</th>
                        <th>Requester</th>
                        <th>Owner</th>
                        <th>Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requests.map((r) => (
                        <tr key={r._id}>
                          <td>
                            <div className="fw-semibold">{r.bookId?.title || 'Deleted Book'}</div>
                            {r.offeredBookTitle && (
                              <div className="text-muted">Offered: {r.offeredBookTitle}</div>
                            )}
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border">{r.requestType}</span>
                          </td>
                          <td>{r.requesterId?.name || 'Student'}</td>
                          <td>{r.ownerId?.name || 'Owner'}</td>
                          <td>{formatDate(r.createdAt)}</td>
                          <td>
                            <span className={`badge ${getRequestStatusBadgeClass(r.status)}`}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmationModal
        show={Boolean(removeTarget)}
        title="Remove Inappropriate Listing"
        message={`Remove "${removeTarget?.title}" from the marketplace? Pending requests for this book will be automatically rejected.`}
        confirmText="Remove Listing"
        loading={removing}
        onConfirm={handleConfirmRemoveBook}
        onCancel={() => setRemoveTarget(null)}
      />

      <ConfirmationModal
        show={Boolean(userStatusTarget)}
        title={userStatusTarget?.isActive ? 'Disable Student Account' : 'Enable Student Account'}
        message={
          userStatusTarget?.isActive
            ? `Disable account for ${userStatusTarget?.name} (${userStatusTarget?.email})? They will no longer be able to log in.`
            : `Re-enable account for ${userStatusTarget?.name} (${userStatusTarget?.email})?`
        }
        confirmText={userStatusTarget?.isActive ? 'Disable Account' : 'Enable Account'}
        confirmVariant={userStatusTarget?.isActive ? 'danger' : 'success'}
        loading={togglingUser}
        onConfirm={handleConfirmUserToggle}
        onCancel={() => setUserStatusTarget(null)}
      />
    </div>
  );
};

export default AdminDashboardPage;
