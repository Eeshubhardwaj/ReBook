import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import BookForm from '../components/BookForm';
import LoadingSpinner from '../components/LoadingSpinner';

const EditBookPage = () => {
  usePageTitle('Edit Book Listing');
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchBook = async () => {
      try {
        const res = await api.get(`/books/${id}`);
        const fetched = res.data.book;
        const ownerId = fetched.ownerId?._id || fetched.ownerId;
        if (user && ownerId !== user._id) {
          setError('You are only allowed to edit your own book listings.');
          setBook(null);
        } else {
          setBook(fetched);
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load listing for editing.'));
      } finally {
        setLoading(false);
      }
    };
    fetchBook();
  }, [id, user]);

  const handleUpdate = async (formData) => {
    setSubmitting(true);
    setError('');
    try {
      await api.put(`/books/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate('/my-listings', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading listing details..." />;

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h1 className="h2 fw-bold mb-1">Edit Book Listing</h1>
              <p className="text-muted small mb-0">Update pricing, condition, or exchange preferences</p>
            </div>
            <Link to="/my-listings" className="btn btn-sm btn-rebook-outline">
              Back to My Listings
            </Link>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          {book && (
            <div className="rebook-card p-4 p-md-5">
              <BookForm
                initialData={book}
                onSubmit={handleUpdate}
                submitting={submitting}
                submitLabel="Save Changes"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditBookPage;
