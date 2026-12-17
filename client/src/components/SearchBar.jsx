import { useRef } from 'react';

const SearchBar = ({ value, onChange, onSubmit, onClear, placeholder }) => {
  const inputRef = useRef(null);

  const handleClear = () => {
    onClear();
    inputRef.current?.focus();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="input-group shadow-sm"
    >
      <span className="input-group-text bg-white border-end-0 text-muted">
        <i className="bi bi-search" />
      </span>
      <input
        ref={inputRef}
        type="text"
        className="form-control border-start-0"
        placeholder={placeholder || 'Search by book title, author, subject, or category...'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Search books"
      />
      {value && (
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={handleClear}
          title="Clear search"
        >
          <i className="bi bi-x-lg" />
        </button>
      )}
      <button type="submit" className="btn btn-rebook px-4">
        Search
      </button>
    </form>
  );
};

export default SearchBar;
