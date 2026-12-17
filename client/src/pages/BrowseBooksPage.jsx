import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import BookCard from '../components/BookCard';
import SearchBar from '../components/SearchBar';
import FilterSidebar from '../components/FilterSidebar';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const BrowseBooksPage = () => {
  usePageTitle('Browse Books');
  const [searchParams, setSearchParams] = useSearchParams();

  const parseFiltersFromParams = useCallback((params) => ({
    search: params.get('search') || '',
    category: params.get('category') || 'All',
    listingType: params.get('listingType') || 'All',
    condition: params.get('condition') || 'All',
    semester: params.get('semester') || 'All',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    sort: params.get('sort') || 'newest',
    page: Number(params.get('page')) || 1,
  }), []);

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [filters, setFilters] = useState(() => parseFiltersFromParams(searchParams));

  // Keep filters synced when navigating via Navbar/Category links
  useEffect(() => {
    const fromUrl = parseFiltersFromParams(searchParams);
    setFilters((prev) => {
      if (JSON.stringify(prev) === JSON.stringify(fromUrl)) return prev;
      setSearchInput(fromUrl.search);
      return fromUrl;
    });
  }, [searchParams, parseFiltersFromParams]);

  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const updateFiltersAndUrl = useCallback((updater) => {
    const next = typeof updater === 'function' ? updater(filters) : updater;
    const nextParams = {};
    if (next.search) nextParams.search = next.search;
    if (next.category !== 'All') nextParams.category = next.category;
    if (next.listingType !== 'All') nextParams.listingType = next.listingType;
    if (next.condition !== 'All') nextParams.condition = next.condition;
    if (next.semester !== 'All') nextParams.semester = next.semester;
    if (next.minPrice) nextParams.minPrice = next.minPrice;
    if (next.maxPrice) nextParams.maxPrice = next.maxPrice;
    if (next.sort !== 'newest') nextParams.sort = next.sort;
    if (next.page > 1) nextParams.page = String(next.page);
    setFilters(next);
    setSearchParams(nextParams, { replace: true });
  }, [filters, setSearchParams]);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/books', {
        params: {
          search: filters.search,
          category: filters.category,
          listingType: filters.listingType,
          condition: filters.condition,
          semester: filters.semester,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          sort: filters.sort,
          page: filters.page,
          limit: 9,
        },
      });
      setBooks(res.data.books || []);
      setPagination({
        total: res.data.total || 0,
        page: res.data.page || 1,
        totalPages: res.data.totalPages || 1,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch books.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleFilterChange = (field, value) => {
    updateFiltersAndUrl((prev) => ({
      ...prev,
      [field]: value,
      page: 1,
    }));
  };

  const handleSearchSubmit = () => {
    updateFiltersAndUrl((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const handleSearchClear = () => {
    setSearchInput('');
    updateFiltersAndUrl((prev) => ({ ...prev, search: '', page: 1 }));
  };

  const handleResetFilters = () => {
    setSearchInput('');
    updateFiltersAndUrl({
      search: '',
      category: 'All',
      listingType: 'All',
      condition: 'All',
      semester: 'All',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
      page: 1,
    });
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="mb-4">
        <h1 className="h2 fw-bold mb-1">Browse Academic Books</h1>
        <p className="text-muted small mb-3">
          Search, filter, and discover affordable textbooks listed by fellow students.
        </p>

        <div className="row g-3 align-items-center">
          <div className="col-lg-8">
            <SearchBar
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={handleSearchSubmit}
              onClear={handleSearchClear}
            />
          </div>
          <div className="col-lg-4 d-flex justify-content-lg-end align-items-center gap-2">
            <label className="small fw-semibold text-muted text-nowrap mb-0">Sort by:</label>
            <select
              className="form-select form-select-sm"
              style={{ maxWidth: '210px' }}
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
            >
              <option value="newest">Recently Added</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-3">
          <FilterSidebar
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
          />
        </div>

        <div className="col-lg-9">
          <div className="d-flex justify-content-between align-items-center mb-3 small text-muted">
            <span>
              Showing <strong>{books.length}</strong> of <strong>{pagination.total}</strong>{' '}
              available books
            </span>
          </div>

          {loading ? (
            <LoadingSpinner message="Fetching available books..." />
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : books.length === 0 ? (
            <EmptyState
              icon="bi-search"
              title="No matching books found"
              description="Try clearing some filters or searching with a broader title, author, or subject."
              actionLabel="Reset All Filters"
              onAction={handleResetFilters}
            />
          ) : (
            <>
              <div className="row g-4">
                {books.map((book) => (
                  <div key={book._id} className="col-sm-6 col-xl-4">
                    <BookCard book={book} />
                  </div>
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <nav className="mt-4 d-flex justify-content-center" aria-label="Book pagination">
                  <ul className="pagination">
                    <li className={`page-item ${pagination.page <= 1 ? 'disabled' : ''}`}>
                      <button
                        className="page-link"
                        onClick={() =>
                          updateFiltersAndUrl((prev) => ({
                            ...prev,
                            page: Math.max(1, prev.page - 1),
                          }))
                        }
                      >
                        Previous
                      </button>
                    </li>
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                      <li
                        key={p}
                        className={`page-item ${pagination.page === p ? 'active' : ''}`}
                      >
                        <button
                          className="page-link"
                          onClick={() => updateFiltersAndUrl((prev) => ({ ...prev, page: p }))}
                        >
                          {p}
                        </button>
                      </li>
                    ))}
                    <li
                      className={`page-item ${
                        pagination.page >= pagination.totalPages ? 'disabled' : ''
                      }`}
                    >
                      <button
                        className="page-link"
                        onClick={() =>
                          updateFiltersAndUrl((prev) => ({
                            ...prev,
                            page: Math.min(pagination.totalPages, prev.page + 1),
                          }))
                        }
                      >
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BrowseBooksPage;
