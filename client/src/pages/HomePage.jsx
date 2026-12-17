import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { FEATURED_CATEGORIES } from '../utils/constants';
import BookCard from '../components/BookCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import heroBooksImg from '../assets/hero-books.jpg';
import bookstoreAisleImg from '../assets/bookstore-aisle.jpg';
import '../styles/home.css';

const HomePage = () => {
  usePageTitle('Read More. Spend Less. Share Knowledge.');
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [heroSearch, setHeroSearch] = useState('');
  const [listingFilter, setListingFilter] = useState('All');

  useEffect(() => {
    const fetchRecentBooks = async () => {
      try {
        const res = await api.get('/books', { params: { limit: 12, sort: 'newest' } });
        setBooks(res.data.books || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load books from the catalog right now.'));
      } finally {
        setLoading(false);
      }
    };
    fetchRecentBooks();
  }, []);

  const displayedBooks = useMemo(() => {
    let filtered = books;
    if (listingFilter === 'Sell') {
      filtered = books.filter((b) => b.listingType === 'Sell' || b.listingType === 'Both');
    } else if (listingFilter === 'Exchange') {
      filtered = books.filter((b) => b.listingType === 'Exchange' || b.listingType === 'Both');
    }
    return filtered.slice(0, 8);
  }, [books, listingFilter]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const query = heroSearch.trim();
    if (query) {
      navigate(`/books?search=${encodeURIComponent(query)}`);
    } else {
      navigate('/books');
    }
  };

  return (
    <div className="rb-home">
      {/* B. Asymmetric Two-Column Editorial Hero */}
      <section className="rb-hero">
        <div className="container-fluid px-0">
          <div className="container">
            <div className="rb-hero-grid">
              <div className="rb-hero-content">
                <span className="rb-kicker">Academic Textbook Marketplace</span>
                <h1 className="rb-hero-title">Good Books Deserve a Second Chapter.</h1>
                <p className="rb-hero-desc">
                  Buy affordable second-hand academic books directly from fellow students, sell
                  textbooks you no longer need, or exchange copies for your next semester.
                </p>

                <form className="rb-hero-search" onSubmit={handleHeroSearch}>
                  <div className="rb-hero-search-field">
                    <i className="bi bi-search" aria-hidden="true" />
                    <input
                      type="text"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder="Search by book title, author, subject, or category..."
                      aria-label="Search academic textbooks"
                    />
                  </div>
                  <button type="submit" className="rb-hero-search-btn">
                    Search
                  </button>
                </form>

                <div className="rb-hero-actions">
                  <Link to="/books" className="rb-btn-solid">
                    Explore Books
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                  <Link to="/sell" className="rb-btn-outline">
                    Sell a Book
                  </Link>
                </div>
              </div>

              <div className="rb-hero-media">
                <img
                  src={heroBooksImg}
                  alt="Hardcover and paperback academic textbooks stacked on a sunlit study desk"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Real Marketplace Section: Recently Listed Books */}
      <section className="rb-section rb-catalog" aria-labelledby="rb-recent-heading">
        <div className="container">
          <div className="rb-section-head flex-wrap">
            <div>
              <h2 id="rb-recent-heading">Recently Listed Textbooks</h2>
              <p>Live listings added by students for purchase or peer-to-peer exchange.</p>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-3">
              <div className="rb-tabs" role="group" aria-label="Filter recent listings">
                {[
                  { key: 'All', label: 'All Listings' },
                  { key: 'Sell', label: 'For Sale' },
                  { key: 'Exchange', label: 'For Exchange' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`rb-tab ${listingFilter === tab.key ? 'is-active' : ''}`}
                    onClick={() => setListingFilter(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <Link to="/books" className="rb-editorial-link">
                Browse Full Catalog <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner message="Loading books from the marketplace..." />
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : displayedBooks.length === 0 ? (
            <EmptyState
              icon="bi-book"
              title="No listings match this filter"
              description="Explore the full catalog or list one of your finished textbooks for sale or exchange."
              actionLabel="Sell a Book"
              actionTo="/sell"
            />
          ) : (
            <div className="row g-3 g-md-4">
              {displayedBooks.map((book) => (
                <div key={book._id} className="col-sm-6 col-lg-3">
                  <BookCard book={book} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* D. Category Discovery: Editorial Department Index */}
      <section className="rb-section rb-departments" aria-labelledby="rb-dept-heading">
        <div className="container">
          <div className="row g-4 g-lg-5 align-items-stretch">
            <div className="col-lg-4">
              <div className="rb-dept-photo-box h-100 d-flex flex-column">
                <img
                  src={bookstoreAisleImg}
                  alt="Academic bookstore wooden bookshelves organized by subject"
                  className="flex-grow-1"
                />
                <div className="rb-dept-caption">
                  Textbooks organized across computer science, mathematics, engineering, and
                  competitive exam streams.
                </div>
              </div>
            </div>

            <div className="col-lg-8 d-flex flex-column justify-content-center">
              <div className="rb-dept-header d-flex flex-wrap justify-content-between align-items-end gap-2">
                <div>
                  <span className="rb-kicker mb-1">Academic Disciplines</span>
                  <h2 id="rb-dept-heading">Browse by Subject</h2>
                  <p>Jump straight to course books in your department or semester.</p>
                </div>
                <Link to="/books" className="rb-editorial-link">
                  All Subjects <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>

              <div className="rb-dept-list">
                {FEATURED_CATEGORIES.map((cat, index) => (
                  <Link
                    key={cat.name}
                    to={`/books?category=${encodeURIComponent(cat.name)}`}
                    className="rb-dept-row"
                  >
                    <span className="rb-dept-row-left">
                      <span className="rb-dept-num">{String(index + 1).padStart(2, '0')}</span>
                      <span className="rb-dept-name">{cat.name}</span>
                    </span>
                    <i className="bi bi-arrow-right rb-dept-arrow" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* E. How ReBook Works: Ruled 3-Column Process Band */}
      <section className="rb-section rb-process" aria-labelledby="rb-process-heading">
        <div className="container">
          <div className="mb-4">
            <span className="rb-kicker mb-1">How ReBook Works</span>
            <h2
              id="rb-process-heading"
              className="font-serif fw-bold mb-1"
              style={{ color: '#10372b' }}
            >
              Buy, Sell, and Exchange in Three Direct Steps
            </h2>
            <p className="text-muted small mb-0">
              No middleman fees or payment complexity—connect directly with fellow students.
            </p>
          </div>

          <div className="rb-process-grid">
            <article className="rb-process-col">
              <div className="rb-process-step">01 / Buy a Book</div>
              <h3>Find Affordable Textbooks</h3>
              <p>
                Search available listings by title, author, subject, semester, or price range, then
                send a purchase enquiry to the student selling the book.
              </p>
            </article>

            <article className="rb-process-col">
              <div className="rb-process-step">02 / Sell Old Books</div>
              <h3>List Completed Course Books</h3>
              <p>
                Add your textbook details, upload a cover photo, specify the condition, and set a
                fair price for juniors or classmates who need it next.
              </p>
            </article>

            <article className="rb-process-col">
              <div className="rb-process-step">03 / Exchange</div>
              <h3>Swap with Other Students</h3>
              <p>
                Propose a book-for-book exchange by offering a textbook from your shelf and track
                request acceptance and completion in your dashboard.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* F. Verifiable Trust & Closing Strip */}
      <section className="rb-trust" aria-labelledby="rb-trust-heading">
        <div className="container">
          <h2 id="rb-trust-heading" className="visually-hidden">
            Platform Standards
          </h2>
          <div className="rb-trust-grid">
            <div className="rb-trust-item">
              <h3>Registered Student Sellers</h3>
              <p>
                Listings are created by registered student accounts displaying seller name and
                college details.
              </p>
            </div>
            <div className="rb-trust-item">
              <h3>Clear Condition Grading</h3>
              <p>
                Every book specifies New, Like New, Good, or Fair condition before you send a
                request.
              </p>
            </div>
            <div className="rb-trust-item">
              <h3>Zero Platform Fees</h3>
              <p>
                Payment and physical campus handovers are arranged directly between the two
                students.
              </p>
            </div>
            <div className="rb-trust-item">
              <h3>Managed Request Workflow</h3>
              <p>
                Owners can accept or reject requests, and participants confirm completion once the
                book changes hands.
              </p>
            </div>
          </div>

          <div className="rb-closing-strip">
            <div>
              <h2>Ready to pass on a textbook or find one for this semester?</h2>
              <p>Browse live student listings or publish your first book in under a minute.</p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/books" className="rb-btn-ivory">
                Browse Books
              </Link>
              <Link to="/sell" className="rb-btn-ghost-white">
                Sell a Book
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
