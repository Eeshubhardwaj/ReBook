import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import {
  formatDate,
  formatPrice,
  getBookStatusBadgeClass,
  resolveImageUrl,
} from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmationModal from '../components/ConfirmationModal';

const BookDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);

  // Purchase / Exchange modal state
  const [activeModal, setActiveModal] = useState(null); // 'Purchase' | 'Exchange' | null
  const [contactInfo, setContactInfo] = useState('');
  const [message, setMessage] = useState('');
  const [offeredBookTitle, setOfferedBookTitle] = useState('');
  const [offeredBookDescription, setOfferedBookDescription] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [actionAlert, setActionAlert] = useState({ type: '', text: '' });

  // Owner Delete confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  usePageTitle(book?.title || 'Book Details');

  useEffect(() => {
    const fetchBook = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/books/${id}`);
        setBook(res.data.book);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load book details.'));
      } finally {
        setLoading(false);
      }
    };
    fetchBook();
  }, [id]);

  useEffect(() => {
    if (user?.email) {
      setContactInfo(user.email);
    }
  }, [user]);

  const isOwner = Boolean(
    user && book?.ownerId && (book.ownerId._id === user._id || book.ownerId === user._id)
  );

  const openRequestModal = (type) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/books/${id}` } } });
      return;
    }
    setActionAlert({ type: '', text: '' });
    setActiveModal(type);
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setActionAlert({ type: '', text: '' });

    if (activeModal === 'Exchange' && !offeredBookTitle.trim()) {
      setActionAlert({ type: 'danger', text: 'Please enter the book title you are offering.' });
      return;
    }
    if (activeModal === 'Purchase' && !message.trim() && !contactInfo.trim()) {
      setActionAlert({
        type: 'danger',
        text: 'Please provide a message or your contact details.',
      });
      return;
    }

    setSubmittingRequest(true);
    try {
      const res = await api.post('/requests', {
        bookId: book._id,
        requestType: activeModal,
        offeredBookTitle: activeModal === 'Exchange' ? offeredBookTitle.trim() : '',
        offeredBookDescription: activeModal === 'Exchange' ? offeredBookDescription.trim() : '',
        contactInfo: contactInfo.trim(),
        message: message.trim(),
      });
      setActiveModal(null);
      setMessage('');
      setOfferedBookTitle('');
      setOfferedBookDescription('');
      setActionAlert({
        type: 'success',
        text: res.data.message || 'Your request has been sent to the book owner!',
      });
    } catch (err) {
      setActionAlert({
        type: 'danger',
        text: getErrorMessage(err, 'Could not submit request.'),
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleDeleteBook = async () => {
    setDeleting(true);
    try {
      await api.delete(`/books/${book._id}`);
      navigate('/my-listings', { replace: true });
    } catch (err) {
      setActionAlert({
        type: 'danger',
        text: getErrorMessage(err, 'Failed to delete listing.'),
      });
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading book details..." />;

  if (error || !book) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error || 'Book not found.'}</div>
        <Link to="/books" className="btn btn-rebook-outline">
          <i className="bi bi-arrow-left me-2" />
          Back to Browse Books
        </Link>
      </div>
    );
  }

  const coverSrc = resolveImageUrl(book.imageUrl);
  const canBuy = book.listingType === 'Sell' || book.listingType === 'Both';
  const canExchange = book.listingType === 'Exchange' || book.listingType === 'Both';

  return (
    <div className="container py-4 py-md-5">
      <div className="mb-3">
        <Link to="/books" className="btn btn-sm btn-rebook-outline">
          <i className="bi bi-arrow-left me-1" />
          Back to Browse Books
        </Link>
      </div>

      {actionAlert.text && !activeModal && (
        <div className={`alert alert-${actionAlert.type} alert-dismissible`} role="alert">
          {actionAlert.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setActionAlert({ type: '', text: '' })}
          />
        </div>
      )}

      <div className="rebook-card p-4 p-md-5">
        <div className="row g-4">
          <div className="col-md-5 col-lg-4">
            <div
              className="rounded-3 overflow-hidden border bg-light d-flex align-items-center justify-content-center"
              style={{ minHeight: '340px' }}
            >
              {coverSrc && !imgError ? (
                <img
                  src={coverSrc}
                  alt={book.title}
                  className="img-fluid w-100"
                  style={{ maxHeight: '420px', objectFit: 'cover' }}
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="book-cover-placeholder p-4" style={{ minHeight: '340px' }}>
                  <i className="bi bi-book fs-1 mb-3" />
                  <h5 className="fw-bold">{book.title}</h5>
                  <div className="small opacity-75">{book.author}</div>
                </div>
              )}
            </div>
          </div>

          <div className="col-md-7 col-lg-8">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="badge bg-success-subtle text-success border border-success-subtle">
                {book.category}
              </span>
              <span className="badge bg-light text-dark border">Condition: {book.condition}</span>
              <span className={`badge ${getBookStatusBadgeClass(book.status)}`}>
                {book.status}
              </span>
              {book.isDemo && (
                <span className="badge bg-info-subtle text-dark border">Demo Listing</span>
              )}
            </div>

            <h1 className="h2 fw-bold mb-1">{book.title}</h1>
            <p className="text-muted mb-3">
              by <strong>{book.author}</strong>
            </p>

            <div className="fs-3 fw-bold mb-3" style={{ color: '#174C3C' }}>
              {book.listingType === 'Exchange'
                ? 'Available for Exchange'
                : formatPrice(book.price)}
            </div>

            <div className="row g-2 small mb-4">
              <div className="col-sm-6">
                <div className="p-2 px-3 rounded bg-light border">
                  <strong>Subject:</strong> {book.subject}
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-2 px-3 rounded bg-light border">
                  <strong>Semester:</strong> {book.semester || 'General'}
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-2 px-3 rounded bg-light border">
                  <strong>Listing Type:</strong> {book.listingType}
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-2 px-3 rounded bg-light border">
                  <strong>Listed On:</strong> {formatDate(book.createdAt)}
                </div>
              </div>
            </div>

            {book.description && (
              <div className="mb-3">
                <h6 className="fw-bold mb-1">Book Description</h6>
                <p className="text-muted small mb-0">{book.description}</p>
              </div>
            )}

            {book.exchangePreference && (
              <div className="p-3 rounded mb-4" style={{ backgroundColor: '#F8F7F0', border: '1px solid #DCE5DC' }}>
                <div className="fw-bold small mb-1 text-success">
                  <i className="bi bi-arrow-left-right me-1" />
                  Owner&apos;s Exchange Preference
                </div>
                <div className="small">{book.exchangePreference}</div>
              </div>
            )}

            {/* Seller Information */}
            <div className="p-3 rounded border mb-4 d-flex align-items-center gap-3">
              <div className="stat-icon-box">
                <i className="bi bi-person-badge" />
              </div>
              <div>
                <div className="small text-muted">Listed By</div>
                <div className="fw-bold">{book.ownerId?.name || 'Student Member'}</div>
                <div className="small text-muted">{book.ownerId?.college || 'Campus Member'}</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="d-flex flex-wrap gap-2">
              {isOwner ? (
                <>
                  <Link to={`/edit-book/${book._id}`} className="btn btn-rebook px-4">
                    <i className="bi bi-pencil-square me-2" />
                    Edit Listing
                  </Link>
                  <button
                    type="button"
                    className="btn btn-outline-danger px-4"
                    onClick={() => setShowDeleteModal(true)}
                  >
                    <i className="bi bi-trash me-2" />
                    Delete Listing
                  </button>
                </>
              ) : book.status !== 'Available' ? (
                <div className="alert alert-secondary mb-0 py-2 px-3 small">
                  This book is currently <strong>{book.status}</strong> and is no longer accepting
                  new requests.
                </div>
              ) : (
                <>
                  {canBuy && (
                    <button
                      type="button"
                      className="btn btn-rebook px-4"
                      onClick={() => openRequestModal('Purchase')}
                    >
                      <i className="bi bi-bag-check me-2" />
                      Buy / Send Purchase Enquiry
                    </button>
                  )}
                  {canExchange && (
                    <button
                      type="button"
                      className="btn btn-sage px-4"
                      onClick={() => openRequestModal('Exchange')}
                    >
                      <i className="bi bi-arrow-left-right me-2" />
                      Request Exchange
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Purchase / Exchange Modal */}
      {activeModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title fw-bold">
                  {activeModal === 'Purchase'
                    ? 'Send Purchase Enquiry'
                    : 'Send Book Exchange Request'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setActiveModal(null)}
                />
              </div>
              <form onSubmit={handleRequestSubmit}>
                <div className="modal-body">
                  <div className="p-2 px-3 rounded bg-light border mb-3 small">
                    <strong>Book:</strong> {book.title} ({book.author})
                  </div>

                  {actionAlert.text && (
                    <div className={`alert alert-${actionAlert.type} small`}>
                      {actionAlert.text}
                    </div>
                  )}

                  {activeModal === 'Exchange' && (
                    <>
                      <div className="mb-3">
                        <label className="form-label small fw-semibold">
                          Offered Book Title <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          value={offeredBookTitle}
                          onChange={(e) => setOfferedBookTitle(e.target.value)}
                          placeholder="e.g., Java: The Complete Reference"
                          required
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label small fw-semibold">
                          Offered Book Description
                        </label>
                        <textarea
                          className="form-control"
                          rows="2"
                          value={offeredBookDescription}
                          onChange={(e) => setOfferedBookDescription(e.target.value)}
                          placeholder="Edition, condition, and notes about your book..."
                        />
                      </div>
                    </>
                  )}

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Your Contact Details (Email / Phone)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={contactInfo}
                      onChange={(e) => setContactInfo(e.target.value)}
                      placeholder="Email or phone number for meetup coordination"
                    />
                  </div>

                  <div className="mb-2">
                    <label className="form-label small fw-semibold">
                      Message to Owner {activeModal === 'Purchase' && <span className="text-danger">*</span>}
                    </label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        activeModal === 'Purchase'
                          ? 'Hi, I would like to buy this book. When can we meet on campus?'
                          : 'Optional note for the book owner...'
                      }
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-light border"
                    onClick={() => setActiveModal(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-rebook" disabled={submittingRequest}>
                    {submittingRequest ? 'Sending...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        show={showDeleteModal}
        title="Delete Book Listing"
        message={`Are you sure you want to permanently delete "${book.title}"? This action cannot be undone.`}
        confirmText="Delete Listing"
        loading={deleting}
        onConfirm={handleDeleteBook}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
};

export default BookDetailsPage;
