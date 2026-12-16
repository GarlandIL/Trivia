import React, { useEffect, useState } from 'react';
import { CloseIcon, SearchIcon } from './Icons';

function Search({ value = '', onSearch, onClear }) {
  const [query, setQuery] = useState(value);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      if (onClear) onClear();
      return;
    }
    onSearch(trimmed);
  };

  const handleClear = () => {
    setQuery('');
    if (onClear) onClear();
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <div className="search-bar__field">
        <span className="search-bar__icon">
          <SearchIcon size={15} />
        </span>
        <input
          type="search"
          className="search-bar__input"
          placeholder="Search questions by keyword…"
          aria-label="Search trivia questions"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="search-bar__clear"
            onClick={handleClear}
            aria-label="Clear search"
          >
            <CloseIcon size={14} />
          </button>
        )}
      </div>
      <button type="submit" className="btn btn--ink">
        Search
      </button>
    </form>
  );
}

export default Search;
