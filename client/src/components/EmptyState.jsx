import { Link } from 'react-router-dom';

const EmptyState = ({
  icon = 'bi-journal-x',
  title = 'Nothing here yet',
  description = 'No records match your current selection.',
  actionLabel = '',
  actionTo = '',
  onAction = null,
}) => {
  return (
    <div className="rebook-card p-5 text-center my-3">
      <div
        className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
        style={{
          width: '68px',
          height: '68px',
          backgroundColor: '#E6EFE3',
          color: '#174C3C',
          fontSize: '1.8rem',
        }}
      >
        <i className={`bi ${icon}`} />
      </div>
      <h5 className="fw-bold mb-2">{title}</h5>
      <p className="text-muted small mx-auto mb-3" style={{ maxWidth: '420px' }}>
        {description}
      </p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn-rebook px-4">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-rebook px-4" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
