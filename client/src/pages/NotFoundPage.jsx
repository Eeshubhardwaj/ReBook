import { Link } from 'react-router-dom';
import usePageTitle from '../hooks/usePageTitle';

const NotFoundPage = () => {
  usePageTitle('Page Not Found');
  return (
    <div className="container py-5 text-center">
      <div className="rebook-card p-5 mx-auto" style={{ maxWidth: '520px' }}>
        <i className="bi bi-compass display-3 text-success mb-3 d-block" />
        <h1 className="h3 fw-bold mb-2">Page Not Found</h1>
        <p className="text-muted small mb-4">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link to="/" className="btn btn-rebook px-4">
          Return to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
