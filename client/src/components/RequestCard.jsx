import { Link } from 'react-router-dom';
import { formatDate, formatPrice, getRequestStatusBadgeClass } from '../utils/constants';

const RequestCard = ({
  request,
  mode = 'incoming',
  onUpdateStatus,
  onCancel,
  actionLoadingId = null,
}) => {
  const isBusy = actionLoadingId === request._id;
  const book = request.bookId;
  const otherPerson = mode === 'incoming' ? request.requesterId : request.ownerId;

  return (
    <div className="rebook-card p-3 p-md-4 mb-3">
      <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-2">
        <div>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span
              className={`badge ${
                request.requestType === 'Exchange' ? 'badge-type-exchange' : 'badge-type-sell'
              }`}
            >
              <i
                className={`bi ${
                  request.requestType === 'Exchange' ? 'bi-arrow-left-right' : 'bi-bag-check'
                } me-1`}
              />
              {request.requestType}
            </span>
            <span className={`badge ${getRequestStatusBadgeClass(request.status)}`}>
              {request.status}
            </span>
            <span className="text-muted small">
              <i className="bi bi-calendar3 me-1" />
              {formatDate(request.createdAt)}
            </span>
          </div>

          <h6 className="fw-bold mb-1">
            {book ? (
              <Link to={`/books/${book._id}`} className="text-decoration-none text-dark">
                {book.title}
              </Link>
            ) : (
              'Book Listing Removed'
            )}
          </h6>

          <div className="small text-muted">
            {mode === 'incoming' ? (
              <>
                From: <strong>{otherPerson?.name || 'Student'}</strong>
                {otherPerson?.college ? ` (${otherPerson.college})` : ''}
              </>
            ) : (
              <>
                Owner: <strong>{otherPerson?.name || 'Student'}</strong>
                {otherPerson?.college ? ` (${otherPerson.college})` : ''}
              </>
            )}
            {book?.price !== undefined && request.requestType === 'Purchase' && (
              <span className="ms-2">• Listed Price: {formatPrice(book.price)}</span>
            )}
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-start gap-2">
          {mode === 'incoming' && request.status === 'Pending' && (
            <>
              <button
                className="btn btn-rebook btn-sm"
                disabled={isBusy}
                onClick={() => onUpdateStatus(request._id, 'Accepted')}
              >
                <i className="bi bi-check-lg me-1" />
                Accept
              </button>
              <button
                className="btn btn-outline-danger btn-sm"
                disabled={isBusy}
                onClick={() => onUpdateStatus(request._id, 'Rejected')}
              >
                <i className="bi bi-x-lg me-1" />
                Reject
              </button>
            </>
          )}

          {request.status === 'Accepted' && (
            <button
              className="btn btn-sage btn-sm"
              disabled={isBusy}
              onClick={() => onUpdateStatus(request._id, 'Completed')}
            >
              <i className="bi bi-check2-all me-1" />
              Confirm Completed
            </button>
          )}

          {mode === 'sent' && request.status === 'Pending' && (
            <button
              className="btn btn-outline-secondary btn-sm"
              disabled={isBusy}
              onClick={() => onCancel(request._id)}
            >
              <i className="bi bi-trash me-1" />
              Cancel Request
            </button>
          )}
        </div>
      </div>

      {request.requestType === 'Exchange' && request.offeredBookTitle && (
        <div className="p-2 px-3 rounded bg-light border mb-2 small">
          <div>
            <strong>Offered Book:</strong> {request.offeredBookTitle}
          </div>
          {request.offeredBookDescription && (
            <div className="text-muted mt-1">{request.offeredBookDescription}</div>
          )}
        </div>
      )}

      {request.message && (
        <p className="mb-1 small">
          <strong>Message:</strong> {request.message}
        </p>
      )}

      {(mode === 'incoming' || ['Accepted', 'Completed'].includes(request.status)) && (
        <div className="small text-success mt-2">
          <i className="bi bi-envelope-check me-1" />
          <strong>Contact Details:</strong>{' '}
          {mode === 'incoming'
            ? request.contactInfo || otherPerson?.email
            : otherPerson?.email || 'Coordinate via campus meetup'}
        </div>
      )}
    </div>
  );
};

export default RequestCard;
