import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice, resolveImageUrl } from '../utils/constants';

const getListingLabel = (type) => {
  if (type === 'Sell') return 'For Sale';
  if (type === 'Exchange') return 'For Exchange';
  return 'Sale & Exchange';
};

const BookCard = ({ book }) => {
  const [imgError, setImgError] = useState(false);
  const coverSrc = resolveImageUrl(book.imageUrl);
  const sellerName = book.ownerId?.name;
  const sellerCollege = book.ownerId?.college;

  return (
    <article className="book-card">
      <Link to={`/books/${book._id}`} className="book-cover-wrapper text-decoration-none">
        {coverSrc && !imgError ? (
          <img
            src={coverSrc}
            alt={`${book.title} cover`}
            className="book-cover-img"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="book-cover-placeholder">
            <i className="bi bi-book fs-2 mb-2 rebook-text-primary" aria-hidden="true" />
            <div className="fw-semibold small text-dark text-truncate w-100">{book.title}</div>
            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
              No cover uploaded
            </div>
          </div>
        )}
      </Link>

      <div className="p-3 d-flex flex-column flex-grow-1">
        <div
          className="d-flex justify-content-between align-items-center gap-2 mb-2 text-muted"
          style={{ fontSize: '0.74rem' }}
        >
          <span className="text-uppercase fw-semibold text-truncate">{book.category}</span>
          <span className="text-nowrap fw-medium text-dark">{book.condition}</span>
        </div>

        <h3 className="h6 fw-bold mb-1 book-card-title" title={book.title}>
          <Link to={`/books/${book._id}`} className="text-decoration-none text-dark">
            {book.title}
          </Link>
        </h3>
        <p className="text-muted small mb-2 text-truncate">by {book.author}</p>

        <div className="small text-muted mb-2 text-truncate">
          {getListingLabel(book.listingType)}
          {sellerName ? (
            <>
              {' '}
              &bull; <span className="text-dark">{sellerName}</span>
              {sellerCollege ? ` (${sellerCollege})` : ''}
            </>
          ) : null}
        </div>

        <div className="mt-auto pt-2 border-top d-flex justify-content-between align-items-center gap-2">
          <span className="book-price-tag">
            {book.listingType === 'Exchange' ? 'For Exchange' : formatPrice(book.price)}
          </span>
          <Link to={`/books/${book._id}`} className="btn btn-rebook-outline btn-sm px-2">
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
};

export default BookCard;
