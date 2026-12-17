import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="rebook-footer pt-5 pb-4 mt-0">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4 col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="rebook-brand-icon" style={{ backgroundColor: '#174C3C' }}>
                <i className="bi bi-book-half" aria-hidden="true" />
              </span>
              <h5 className="mb-0 fw-bold text-white">ReBook</h5>
            </div>
            <p className="mb-2 fw-semibold" style={{ color: '#A8C5A0' }}>
              &ldquo;Read More. Spend Less. Share Knowledge.&rdquo;
            </p>
            <p className="small text-light opacity-75 mb-0" style={{ maxWidth: '360px' }}>
              Student-to-student marketplace for buying, selling, and exchanging second-hand
              academic textbooks across college semesters.
            </p>
          </div>

          <div className="col-lg-2 col-md-3 col-6">
            <h6 className="text-white fw-bold mb-3">Marketplace</h6>
            <ul className="list-unstyled small d-grid gap-2">
              <li>
                <Link to="/books">Browse Books</Link>
              </li>
              <li>
                <Link to="/sell">Sell Books</Link>
              </li>
              <li>
                <Link to="/exchange">Exchange Books</Link>
              </li>
              <li>
                <Link to="/dashboard">My Dashboard</Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-3 col-6">
            <h6 className="text-white fw-bold mb-3">Academic Subjects</h6>
            <ul className="list-unstyled small d-grid gap-2">
              <li>
                <Link to="/books?category=Computer%20Science">Computer Science</Link>
              </li>
              <li>
                <Link to="/books?category=Programming">Programming</Link>
              </li>
              <li>
                <Link to="/books?category=Database%20Management">Database Management</Link>
              </li>
              <li>
                <Link to="/books?category=Competitive%20Exams">Competitive Exams</Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-12">
            <h6 className="text-white fw-bold mb-3">Account &amp; Contact</h6>
            <ul className="list-unstyled small d-grid gap-2 opacity-75">
              <li>
                <Link to="/login">Student Login</Link>
              </li>
              <li>
                <Link to="/register">Register Account</Link>
              </li>
              <li>
                <i className="bi bi-envelope me-2" aria-hidden="true" />
                support@rebook.edu
              </li>
              <li>
                <i className="bi bi-mortarboard me-2" aria-hidden="true" />
                MCA Web Development-II Project
              </li>
            </ul>
          </div>
        </div>

        <hr className="border-secondary opacity-25 my-4" />
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center small opacity-75 gap-2">
          <span>&copy; {new Date().getFullYear()} ReBook. All rights reserved.</span>
          <span>Read More. Spend Less. Share Knowledge.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
