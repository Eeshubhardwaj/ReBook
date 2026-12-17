import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { formatPrice, getBookStatusBadgeClass, resolveImageUrl } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmationModal from '../components/ConfirmationModal';

const MyListingsPage = () => {
  usePageTitle('My Listings');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ type: '', text: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMyListings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/my-listings');
      setBooks(res.data.books || []);
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to fetch your listings.') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyListings();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/books/${deleteTarget._id}`);
      setBooks((prev) => prev.filter((b) => b._id !== deleteTarget._id));
      setAlert({ type: 'success', text: `"${deleteTarget.title}" was deleted.` });
      setDeleteTarget(null);
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Unable to delete book.') });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h1 className="h2 fw-bold mb-1">My Book Listings</h1>
          <p className="text-muted small mb-0">
            Manage your listed textbooks, update prices, or view incoming requests
          </p>
        </div>
        <Link to="/sell" className="btn btn-rebook">
          <i className="bi bi-plus-circle me-2" />
          Add New Book
        </Link>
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

      {loading ? (
        <LoadingSpinner message="Loading your book listings..." />
      ) : books.length === 0 ? (
        <EmptyState
          icon="bi-journal-plus"
          title="You haven't listed any books yet"
          description="List your finished semester textbooks for sale or exchange with other students."
          actionLabel="List Your First Book"
          actionTo="/sell"
        />
      ) : (
        <div className="row g-3">
          {books.map((book) => {
            const cover = resolveImageUrl(book.imageUrl);
            return (
              <div key={book._id} className="col-12">
                <div className="rebook-card p-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="rounded border overflow-hidden flex-shrink-0 d-flex align-items-center justify-content-center bg-light"
                      style={{ width: '74px', height: '94px' }}
                    >
                      {cover ? (
                        <img
                          src={cover}
                          alt={book.title}
                          className="w-100 h-100"
                          style={{ objectFit: 'cover' }}
                        />
                      ) : (
                        <i className="bi bi-book fs-3 text-success" />
                      )}
                    </div>

                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <span className={`badge ${getBookStatusBadgeClass(book.status)}`}>
                          {book.status}
                        </span>
                        <span className="badge bg-light text-dark border">{book.listingType}</span>
                      </div>
                      <h6 className="fw-bold mb-1">
                        <Link to={`/books/${book._id}`} className="text-decoration-none text-dark">
                          {book.title}
                        </Link>
                      </h6>
                      <div className="small text-muted">
                        {book.author} •{' '}
                        <strong className="text-success">
                          {book.listingType === 'Exchange' ? 'Swap Only' : formatPrice(book.price)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap gap-2">
                    <Link to="/requests" className="btn btn-sm btn-sage">
                      <i className="bi bi-inbox me-1" />
                      Requests ({book.requestStats?.pending || 0} pending)
                    </Link>
                    <Link to={`/edit-book/${book._id}`} className="btn btn-sm btn-rebook-outline">
                      <i className="bi bi-pencil me-1" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => setDeleteTarget(book)}
                    >
                      <i className="bi bi-trash me-1" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmationModal
        show={Boolean(deleteTarget)}
        title="Delete Book Listing"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? Any pending requests for this book will also be removed.`}
        confirmText="Yes, Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default MyListingsPage;
