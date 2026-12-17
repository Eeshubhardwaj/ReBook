import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import BookForm from '../components/BookForm';

const SellBookPage = () => {
  usePageTitle('Sell or Exchange a Book');
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreateBook = async (formData) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/books', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/books/${res.data.book._id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create book listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="mb-4">
            <h1 className="h2 fw-bold mb-1">Sell or Exchange a Book</h1>
            <p className="text-muted small mb-0">
              List your used academic textbook so another student can benefit from it.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          <div className="rebook-card p-4 p-md-5">
            <BookForm
              onSubmit={handleCreateBook}
              submitting={submitting}
              submitLabel="Publish Book Listing"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SellBookPage;
