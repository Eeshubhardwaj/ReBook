import { BOOK_CATEGORIES, BOOK_CONDITIONS, LISTING_TYPES, SEMESTERS } from '../utils/constants';

const FilterSidebar = ({ filters, onFilterChange, onReset }) => {
  return (
    <div className="rebook-card p-3 p-md-4">
      <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
        <h6 className="fw-bold mb-0">
          <i className="bi bi-funnel me-2 text-success" />
          Filter Books
        </h6>
        <button type="button" className="btn btn-link btn-sm text-decoration-none p-0" onClick={onReset}>
          Reset All
        </button>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-semibold">Category</label>
        <select
          className="form-select form-select-sm"
          value={filters.category}
          onChange={(e) => onFilterChange('category', e.target.value)}
        >
          <option value="All">All Categories</option>
          {BOOK_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-semibold">Listing Type</label>
        <select
          className="form-select form-select-sm"
          value={filters.listingType}
          onChange={(e) => onFilterChange('listingType', e.target.value)}
        >
          <option value="All">All Types</option>
          {LISTING_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-semibold">Book Condition</label>
        <select
          className="form-select form-select-sm"
          value={filters.condition}
          onChange={(e) => onFilterChange('condition', e.target.value)}
        >
          <option value="All">Any Condition</option>
          {BOOK_CONDITIONS.map((cond) => (
            <option key={cond} value={cond}>
              {cond}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-semibold">Semester</label>
        <select
          className="form-select form-select-sm"
          value={filters.semester}
          onChange={(e) => onFilterChange('semester', e.target.value)}
        >
          <option value="All">All Semesters</option>
          {SEMESTERS.map((sem) => (
            <option key={sem} value={sem}>
              {sem}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-2">
        <label className="form-label small fw-semibold">Price Range (₹)</label>
        <div className="row g-2">
          <div className="col-6">
            <input
              type="number"
              min="0"
              className="form-control form-control-sm"
              placeholder="Min ₹"
              value={filters.minPrice}
              onChange={(e) => onFilterChange('minPrice', e.target.value)}
            />
          </div>
          <div className="col-6">
            <input
              type="number"
              min="0"
              className="form-control form-control-sm"
              placeholder="Max ₹"
              value={filters.maxPrice}
              onChange={(e) => onFilterChange('maxPrice', e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterSidebar;
