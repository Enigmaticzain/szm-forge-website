import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { NAV, PRODUCT } from '@szm-forge/shared';
import { useAuth } from '../hooks/AuthContext';

function Logo() {
  return (
    <Link to="/" className="brand" aria-label={`${PRODUCT.name} home`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="26" height="26" focusable="false">
          <rect width="32" height="32" rx="7" fill="#f59e0b" />
          <path d="M8 22h16M8 16h16M8 10h10" stroke="#0b0f14" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      </span>
      <span className="brand-name">{PRODUCT.name}</span>
    </Link>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="site">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <Logo />
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
            <span className="sr-only">Toggle navigation menu</span>
          </button>
          <nav id="primary-nav" className={`primary-nav${menuOpen ? ' is-open' : ''}`} aria-label="Primary">
            {NAV.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/support"
              className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              Support
            </NavLink>
            {user ? (
              <>
                <NavLink
                  to="/account"
                  className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  Account
                </NavLink>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/signin" className="nav-link" onClick={() => setMenuOpen(false)}>
                  Sign in
                </NavLink>
                <Link to="/signup" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main" className="site-main" tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="container">
          <p className="footer-word" aria-hidden="true">SZM Forge</p>
        </div>
        <div className="container footer-grid">
          <div>
            <p className="footer-brand">{PRODUCT.name}</p>
            <p className="footer-line">{PRODUCT.brandLine}</p>
            <p className="footer-note">
              An active engineering prototype. Features marked experimental or planned may change.
            </p>
          </div>
          <nav aria-label="Footer">
            <p className="footer-heading">Explore</p>
            <ul className="footer-links">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link to={item.href}>{item.label}</Link>
                </li>
              ))}
              <li>
                <Link to="/support">Support</Link>
              </li>
              <li>
                <Link to="/early-access">Early access</Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Account links">
            <p className="footer-heading">Account</p>
            <ul className="footer-links">
              {user ? (
                <>
                  <li>
                    <Link to="/account">Your account</Link>
                  </li>
                  <li>
                    <button type="button" className="footer-button" onClick={handleSignOut}>
                      Sign out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/signin">Sign in</Link>
                  </li>
                  <li>
                    <Link to="/signup">Create account</Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
          <div>
            <p className="footer-heading">Legal</p>
            <p className="footer-note">
              Seller identity, terms, privacy and tax information will be published here before
              paid sales open. Until then, no charges are made.
            </p>
          </div>
        </div>
        <div className="container footer-base">
          <p>© {PRODUCT.name}. Prototype software — see the Help section for honest status.</p>
        </div>
      </footer>
    </div>
  );
}
