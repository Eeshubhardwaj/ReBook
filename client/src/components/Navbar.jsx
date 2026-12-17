import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const collapseRef = useRef(null);
  const [navSearch, setNavSearch] = useState('');

  useEffect(() => {
    const el = collapseRef.current;
    if (el && el.classList.contains('show')) {
      el.classList.remove('show');
    }
  }, [location.pathname, location.search]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleNavSearch = (e) => {
    e.preventDefault();
    const q = navSearch.trim();
    if (q) {
      navigate(`/books?search=${encodeURIComponent(q)}`);
      setNavSearch('');
    } else {
      navigate('/books');
    }
  };

  return (
    <header className="sticky-top">
      {/* Editorial Top Bar */}
      <div className="rebook-topbar py-1 d-none d-md-block">
        <div className="container d-flex justify-content-between align-items-center">
          <span>ReBook &mdash; Read More. Spend Less. Share Knowledge.</span>
          <div className="d-flex align-items-center gap-3">
            <Link to="/books">Book Catalog</Link>
            <Link to="/sell">Sell Books</Link>
            <Link to="/exchange">Exchange</Link>
          </div>
        </div>
      </div>

      {/* Main Bookstore Navbar */}
      <nav className="navbar navbar-expand-lg rebook-navbar py-2" aria-label="Primary navigation">
        <div className="container gap-lg-2">
          <Link className="navbar-brand d-flex align-items-center gap-2 rebook-brand me-lg-3" to="/">
            <span className="rebook-brand-icon">
              <i className="bi bi-book-half" aria-hidden="true" />
            </span>
            <span>ReBook</span>
          </Link>

          <button
            className="navbar-toggler border-secondary-subtle"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#rebookNavbar"
            aria-controls="rebookNavbar"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div ref={collapseRef} className="collapse navbar-collapse" id="rebookNavbar">
            <form
              onSubmit={handleNavSearch}
              className="rebook-header-search my-2 my-lg-0 me-lg-3"
              role="search"
            >
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search title, author, subject..."
                aria-label="Search books from navigation"
              />
              <button type="submit" aria-label="Search catalog">
                <i className="bi bi-search" aria-hidden="true" />
              </button>
            </form>

            <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-1">
              <li className="nav-item">
                <NavLink className="nav-link rebook-nav-link" to="/books">
                  Browse Books
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link rebook-nav-link" to="/sell">
                  Sell Books
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link rebook-nav-link" to="/exchange">
                  Exchange
                </NavLink>
              </li>
              {isAuthenticated && (
                <li className="nav-item">
                  <NavLink className="nav-link rebook-nav-link" to="/dashboard">
                    Dashboard
                  </NavLink>
                </li>
              )}
              {isAdmin && (
                <li className="nav-item">
                  <NavLink className="nav-link rebook-nav-link" to="/admin">
                    Admin
                  </NavLink>
                </li>
              )}
            </ul>

            <div className="d-flex flex-wrap align-items-center gap-2 pt-2 pt-lg-0 border-top border-lg-0">
              {!isAuthenticated ? (
                <>
                  <Link className="btn btn-rebook-outline btn-sm px-3 py-2" to="/login">
                    Log In
                  </Link>
                  <Link className="btn btn-rebook btn-sm px-3 py-2" to="/register">
                    Register
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/requests"
                    className="btn btn-sage btn-sm px-3 py-2"
                    title="Manage requests and enquiries"
                  >
                    <i className="bi bi-inbox me-1" aria-hidden="true" />
                    Requests
                  </Link>
                  <div className="dropdown">
                    <button
                      className="btn btn-light border dropdown-toggle d-flex align-items-center gap-2 btn-sm px-3 py-2"
                      type="button"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      <i className="bi bi-person-circle rebook-text-primary" aria-hidden="true" />
                      <span className="fw-semibold">{user?.name?.split(' ')[0]}</span>
                    </button>
                    <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                      <li className="px-3 py-2 border-bottom">
                        <div className="fw-semibold small">{user?.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {user?.email}
                        </div>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/dashboard">
                          <i className="bi bi-speedometer2 me-2" aria-hidden="true" />
                          My Dashboard
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/my-listings">
                          <i className="bi bi-journal-bookmark me-2" aria-hidden="true" />
                          My Listings
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/requests">
                          <i className="bi bi-inbox me-2" aria-hidden="true" />
                          Requests &amp; Enquiries
                        </Link>
                      </li>
                      <li>
                        <Link className="dropdown-item" to="/profile">
                          <i className="bi bi-person-gear me-2" aria-hidden="true" />
                          Profile Settings
                        </Link>
                      </li>
                      {isAdmin && (
                        <li>
                          <Link
                            className="dropdown-item rebook-text-primary fw-semibold"
                            to="/admin"
                          >
                            <i className="bi bi-shield-check me-2" aria-hidden="true" />
                            Admin Dashboard
                          </Link>
                        </li>
                      )}
                      <li>
                        <hr className="dropdown-divider" />
                      </li>
                      <li>
                        <button className="dropdown-item text-danger" onClick={handleLogout}>
                          <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                          Logout
                        </button>
                      </li>
                    </ul>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
