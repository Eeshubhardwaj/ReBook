import { useEffect, useState, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import BookCard from '../components/BookCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const ExchangePage = () => {
  usePageTitle('Book Exchange');
  const { user, isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const formRef = useRef(null);

  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBookId, setSelectedBookId] = useState(searchParams.get('bookId') || '');
  const [offeredBookTitle, setOfferedBookTitle] = useState('');
  const [offeredBookDescription, setOfferedBookDescription] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchExchangeBooks = async () => {
      setLoading(true);
      try {
        const res = await api.get('/books', {
          params: { availableFor: 'exchange', limit: 24 },
        });
        setBooks(res.data.books || []);
      } catch (err) {
        setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to load exchange books.') });
      } finally {
        setLoading(false);
      }
    };
    fetchExchangeBooks();
  }, []);

  const requestableBooks = useMemo(() => {
    if (!user) return books;
    return books.filter((b) => b.ownerId?._id !== user._id && b.ownerId !== user._id);
  }, [books, user]);

  useEffect(() => {
    if (requestableBooks.length > 0 && !selectedBookId) {
      setSelectedBookId(requestableBooks[0]._id);
    }
  }, [requestableBooks, selectedBookId]);

  const selectedBook = useMemo(
    () => requestableBooks.find((b) => b._id === selectedBookId) || null,
    [requestableBooks, selectedBookId]
  );

  const handleExchangeSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', text: '' });

    if (!isAuthenticated) {
      setAlert({ type: 'warning', text: 'Please log in to send an exchange request.' });
      return;
    }

    if (!selectedBookId) {
      setAlert({ type: 'danger', text: 'Please select a book to request an exchange.' });
      return;
    }

    if (!offeredBookTitle.trim()) {
      setAlert({ type: 'danger', text: 'Please enter the title of the book you are offering.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/requests', {
        bookId: selectedBookId,
        requestType: 'Exchange',
        offeredBookTitle: offeredBookTitle.trim(),
        offeredBookDescription: offeredBookDescription.trim(),
        contactInfo: user?.email || '',
        message: message.trim(),
      });
      setOfferedBookTitle('');
      setOfferedBookDescription('');
      setMessage('');
      setAlert({
        type: 'success',
        text: res.data.message || 'Exchange request sent! Track it on your Requests page.',
      });
    } catch (err) {
      setAlert({ type: 'danger', text: getErrorMessage(err, 'Failed to send exchange request.') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="row align-items-center mb-4 g-3">
        <div className="col-lg-8">
          <span className="hero-badge mb-2">
            <i className="bi bi-arrow-left-right me-1" />
            Peer-to-Peer Book Swap
          </span>
          <h1 className="h2 fw-bold mb-1">Academic Book Exchange System</h1>
          <p className="text-muted small mb-0">
            Trade textbooks you have already completed for books you need this semester—no money
            required.
          </p>
        </div>
        <div className="col-lg-4 text-lg-end">
          <Link to="/requests" className="btn btn-rebook-outline me-2">
            <i className="bi bi-inbox me-1" />
            My Requests
          </Link>
          <Link to="/sell" className="btn btn-rebook">
            <i className="bi bi-plus-circle me-1" />
            Offer a Book
          </Link>
        </div>
      </div>

      <div className="row g-4 mb-5">
        {/* Exchange Request Form */}
        <div className="col-lg-5" ref={formRef}>
          <div className="rebook-card p-4 h-100">
            <h5 className="fw-bold mb-3">
              <i className="bi bi-send me-2 text-success" />
              Send an Exchange Request
            </h5>

            {alert.text && (
              <div className={`alert alert-${alert.type} small`} role="alert">
                {alert.text}
              </div>
            )}

            {!isAuthenticated ? (
              <div className="p-3 rounded bg-light border text-center">
                <p className="small text-muted mb-3">
                  Log in with your student account to propose a book exchange with another student.
                </p>
                <Link to="/login" className="btn btn-rebook btn-sm px-4">
                  Log In to Exchange
                </Link>
              </div>
            ) : requestableBooks.length === 0 ? (
              <div className="alert alert-info small mb-0">
                No other students&apos; books are currently open for exchange. Check back soon or
                browse all books!
              </div>
            ) : (
              <form onSubmit={handleExchangeSubmit}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">
                    Selected Book <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={selectedBookId}
                    onChange={(e) => setSelectedBookId(e.target.value)}
                    required
                  >
                    {requestableBooks.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.title} — {b.ownerId?.name || 'Student'}
                      </option>
                    ))}
                  </select>
                  {selectedBook?.exchangePreference && (
                    <div className="form-text text-success">
                      <strong>Owner wants:</strong> {selectedBook.exchangePreference}
                    </div>
                  )}
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Student Name</label>
                    <input
                      type="text"
                      className="form-control form-control-sm bg-light"
                      value={user?.name || ''}
                      readOnly
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Student Email</label>
                    <input
                      type="email"
                      className="form-control form-control-sm bg-light"
                      value={user?.email || ''}
                      readOnly
                    />
                  </div>
                </div>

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
                  <label className="form-label small fw-semibold">Offered Book Description</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={offeredBookDescription}
                    onChange={(e) => setOfferedBookDescription(e.target.value)}
                    placeholder="Edition, condition, author, semester..."
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-semibold">Optional Message</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Add campus meetup details or questions..."
                  />
                </div>

                <button type="submit" className="btn btn-rebook w-100" disabled={submitting}>
                  {submitting ? 'Submitting Request...' : 'Submit Exchange Request'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* How Exchange Lifecycle Works */}
        <div className="col-lg-7">
          <div className="rebook-card p-4 h-100" style={{ backgroundColor: '#F8F7F0' }}>
            <h5 className="fw-bold mb-3">Exchange Request Status Lifecycle</h5>
            <p className="small text-muted mb-3">
              Accepted exchanges reserve the book for coordination. Physical handovers happen on
              campus and are marked <strong>Completed</strong> only once confirmed by participants.
            </p>
            <div className="row g-3 small">
              <div className="col-sm-6">
                <div className="p-3 bg-white rounded border h-100">
                  <span className="badge bg-warning text-dark mb-1">Pending</span>
                  <div className="text-muted">
                    Sent to the book owner. You can still cancel it before they respond.
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-3 bg-white rounded border h-100">
                  <span className="badge bg-success mb-1">Accepted</span>
                  <div className="text-muted">
                    Owner approved the swap! Contact emails are unlocked to meet and exchange.
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-3 bg-white rounded border h-100">
                  <span className="badge bg-primary mb-1">Completed</span>
                  <div className="text-muted">
                    Confirmed by participants after the physical books have been swapped.
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="p-3 bg-white rounded border h-100">
                  <span className="badge bg-danger me-1 mb-1">Rejected</span>
                  <span className="badge bg-secondary mb-1">Cancelled</span>
                  <div className="text-muted">
                    Request declined by the owner or withdrawn by the requester.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Books Available for Exchange */}
      <div>
        <h3 className="h4 fw-bold mb-3">Books Open for Exchange</h3>
        {loading ? (
          <LoadingSpinner message="Loading exchangeable books..." />
        ) : books.length === 0 ? (
          <EmptyState
            icon="bi-arrow-left-right"
            title="No exchange listings available yet"
            description="List one of your books with listing type 'Exchange' or 'Both' to start swapping."
            actionLabel="List a Book for Exchange"
            actionTo="/sell"
          />
        ) : (
          <div className="row g-4">
            {books.map((book) => {
              const isOwn = user && (book.ownerId?._id === user._id || book.ownerId === user._id);
              return (
                <div key={book._id} className="col-sm-6 col-lg-4 d-flex flex-column">
                  <div className="flex-grow-1">
                    <BookCard book={book} />
                  </div>
                  {isAuthenticated && !isOwn && (
                    <button
                      type="button"
                      className="btn btn-sm btn-sage mt-2 w-100"
                      onClick={() => {
                        setSelectedBookId(book._id);
                        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                    >
                      <i className="bi bi-arrow-left-right me-1" />
                      Select for Exchange
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExchangePage;
