import { useState, useEffect } from 'react';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  SEMESTERS,
  resolveImageUrl,
} from '../utils/constants';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const BookForm = ({ initialData = null, onSubmit, submitting = false, submitLabel = 'List Book' }) => {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    subject: '',
    category: 'Computer Science',
    semester: 'Semester 1',
    condition: 'Good',
    description: '',
    price: '',
    listingType: 'Sell',
    exchangePreference: '',
    status: 'Available',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        author: initialData.author || '',
        subject: initialData.subject || '',
        category: initialData.category || 'Computer Science',
        semester: initialData.semester || 'General',
        condition: initialData.condition || 'Good',
        description: initialData.description || '',
        price: initialData.price !== undefined ? String(initialData.price) : '',
        listingType: initialData.listingType || 'Sell',
        exchangePreference: initialData.exchangePreference || '',
        status: initialData.status || 'Available',
      });
      if (initialData.imageUrl) {
        setPreviewUrl(resolveImageUrl(initialData.imageUrl));
      }
    }
  }, [initialData]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Please upload a valid image file (JPG, PNG, or WEBP).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image size must be 2 MB or less.');
      e.target.value = '';
      return;
    }

    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.author.trim() || !formData.subject.trim()) {
      setError('Book title, author name, and subject are required.');
      return;
    }

    if (formData.listingType !== 'Exchange' && String(formData.price).trim() === '') {
      setError('Please enter a selling price for this book.');
      return;
    }

    const numericPrice = formData.listingType === 'Exchange' && formData.price === ''
      ? 0
      : Number(formData.price);

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Please enter a valid non-negative price.');
      return;
    }

    if (
      (formData.listingType === 'Exchange' || formData.listingType === 'Both') &&
      !formData.exchangePreference.trim()
    ) {
      setError('Please specify what book or subject you would like in exchange.');
      return;
    }

    const payload = new FormData();
    payload.append('title', formData.title.trim());
    payload.append('author', formData.author.trim());
    payload.append('subject', formData.subject.trim());
    payload.append('category', formData.category);
    payload.append('semester', formData.semester);
    payload.append('condition', formData.condition);
    payload.append('description', formData.description.trim());
    payload.append('price', String(numericPrice));
    payload.append('listingType', formData.listingType);
    payload.append('exchangePreference', formData.exchangePreference.trim());
    if (initialData) {
      payload.append('status', formData.status);
    }
    if (imageFile) {
      payload.append('image', imageFile);
    }

    onSubmit(payload);
  };

  const showExchangeField = formData.listingType === 'Exchange' || formData.listingType === 'Both';

  return (
    <form onSubmit={handleSubmit} noValidate>
      {error && (
        <div className="alert alert-danger d-flex align-items-center gap-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill" />
          <span>{error}</span>
        </div>
      )}

      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label fw-semibold">
            Book Title <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            className="form-control"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., Database System Concepts"
            required
          />
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold">
            Author Name <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            className="form-control"
            name="author"
            value={formData.author}
            onChange={handleChange}
            placeholder="e.g., Abraham Silberschatz"
            required
          />
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold">
            Subject <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            className="form-control"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            placeholder="e.g., Database Management Systems"
            required
          />
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold">
            Category <span className="text-danger">*</span>
          </label>
          <select
            className="form-select"
            name="category"
            value={formData.category}
            onChange={handleChange}
          >
            {BOOK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold">Semester</label>
          <select
            className="form-select"
            name="semester"
            value={formData.semester}
            onChange={handleChange}
          >
            {SEMESTERS.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold">
            Book Condition <span className="text-danger">*</span>
          </label>
          <select
            className="form-select"
            name="condition"
            value={formData.condition}
            onChange={handleChange}
          >
            {BOOK_CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold">
            Listing Type <span className="text-danger">*</span>
          </label>
          <select
            className="form-select"
            name="listingType"
            value={formData.listingType}
            onChange={handleChange}
          >
            <option value="Sell">Sell</option>
            <option value="Exchange">Exchange</option>
            <option value="Both">Both (Sell &amp; Exchange)</option>
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold">
            Book Price (₹) {formData.listingType !== 'Exchange' && <span className="text-danger">*</span>}
          </label>
          <input
            type="number"
            min="0"
            className="form-control"
            name="price"
            value={formData.price}
            onChange={handleChange}
            placeholder={formData.listingType === 'Exchange' ? '0 (optional for exchange)' : 'e.g., 350'}
            required={formData.listingType !== 'Exchange'}
          />
        </div>

        <div className="col-md-6">
          <label className="form-label fw-semibold">Book Cover Image (JPG/PNG/WEBP, max 2 MB)</label>
          <input
            type="file"
            className="form-control"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
          />
        </div>

        {initialData && (
          <div className="col-md-4">
            <label className="form-label fw-semibold">Listing Status</label>
            <select
              className="form-select"
              name="status"
              value={formData.status}
              onChange={handleChange}
            >
              <option value="Available">Available</option>
              <option value="Reserved">Reserved</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        )}

        {showExchangeField && (
          <div className="col-12">
            <label className="form-label fw-semibold">
              Exchange Preference <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              name="exchangePreference"
              value={formData.exchangePreference}
              onChange={handleChange}
              placeholder="e.g., Looking for Java: The Complete Reference or Web Technologies textbook"
              required
            />
          </div>
        )}

        <div className="col-12">
          <label className="form-label fw-semibold">Book Description</label>
          <textarea
            className="form-control"
            name="description"
            rows="3"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe edition, highlights/notes, wear & tear, or meetup preference..."
          />
        </div>

        {previewUrl && (
          <div className="col-12">
            <div className="small fw-semibold mb-1 text-muted">Cover Preview</div>
            <img
              src={previewUrl}
              alt="Book cover preview"
              className="rounded border"
              style={{ maxHeight: '160px', objectFit: 'cover' }}
            />
          </div>
        )}

        <div className="col-12 pt-2">
          <button type="submit" className="btn btn-rebook px-4 py-2" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                Saving...
              </>
            ) : (
              <>
                <i className="bi bi-check-circle me-2" />
                {submitLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
};

export default BookForm;
