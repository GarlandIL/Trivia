import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRightIcon, MoonIcon, SunIcon } from './Icons';
import '../stylesheets/Header.css';

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem('folio-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (err) {
    // Ignore storage access errors
  }
  return 'dark';
}

function Header() {
  const location = useLocation();
  const isPlaying = location.pathname === '/play';
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('folio-theme', theme);
    } catch (err) {
      // Ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0D0F12' : '#F6F6F3');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <header className="masthead">
      <div className="masthead__inner">
        <div className="masthead__brand-row">
          <Link to="/" className="masthead__brand" aria-label="Folio Trivia home">
            <span className="masthead__wordmark">Folio</span>
            <span className="masthead__divider" aria-hidden="true" />
            <span className="masthead__kicker font-mono">TRIVIA</span>
          </Link>

          <button
            type="button"
            className="theme-toggle theme-toggle--mobile"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
        </div>

        <nav className="masthead__nav" aria-label="Primary navigation">
          <NavLink
            to="/"
            exact
            className="masthead__link"
            activeClassName="masthead__link--active"
          >
            Archive
          </NavLink>
          <NavLink
            to="/add"
            className="masthead__link"
            activeClassName="masthead__link--active"
          >
            Compose
          </NavLink>
          <NavLink
            to="/play"
            className="masthead__link"
            activeClassName="masthead__link--active"
          >
            Quiz Edition
          </NavLink>
        </nav>

        <div className="masthead__actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>

          {isPlaying ? (
            <span className="masthead__live font-mono">
              <span className="masthead__live-dot" aria-hidden="true" />
              IN SESSION
            </span>
          ) : (
            <Link to="/play" className="btn btn--accent btn--sm">
              <span>Play Round</span>
              <ArrowRightIcon size={14} />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
