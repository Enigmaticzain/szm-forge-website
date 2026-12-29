import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { PRODUCT } from '@szm-forge/shared';
import { useAuth } from '../hooks/AuthContext';
import '../styles/cinema.css';

const PRIMARY = [
  { label: 'Product', href: '/product' },
  { label: 'ZERO', href: '/zero' },
  { label: 'Downloads', href: '/download' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Documentation', href: '/help' },
  { label: 'Support', href: '/support' },
] as const;

const MORE = [
  { label: 'Features', href: '/features' },
  { label: 'Release history', href: '/releases' },
  { label: 'About SZM', href: '/about' },
  { label: 'Early access', href: '/early-access' },
] as const;

function Logo() {
  return (
    <Link to="/" className="brand" aria-label={`${PRODUCT.name} home`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="26" height="26" focusable="false">
          <rect width="32" height="32" rx="3" fill="#e8930c" />
          <path d="M8 22h16M8 16h16M8 10h10" stroke="#0c0c0d" strokeWidth="3.4" strokeLinecap="square" />
        </svg>
      </span>
      <span className="brand-name">{PRODUCT.name}</span>
    </Link>
  );
}

const navClass = ({ isActive }: { isActive: boolean }) => `nav-link${isActive ? ' is-active' : ''}`;

export function Layout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  const handleSignOut = async () => {
    await signOut();
    close();
    navigate('/');
  };

  return (
    <div className="site">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Logo />
          <span className="header-rule" aria-hidden="true" />
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="nav-toggle-bars" data-open={menuOpen} aria-hidden="true" />
            <span className="sr-only">Toggle navigation menu</span>
          </button>
          <nav id="primary-nav" className={`primary-nav${menuOpen ? ' is-open' : ''}`} aria-label="Primary">
            {PRIMARY.map((item) => (
              <NavLink key={item.href} to={item.href} className={navClass} onClick={close}>
                {item.label}
              </NavLink>
            ))}
            <NavLink to={user ? '/account' : '/signin'} className={({ isActive }) => `${navClass({ isActive })} nav-account`} onClick={close}>
              Account
            </NavLink>
            {user ? (
              <button type="button" className="nav-link nav-signout" onClick={handleSignOut}>
                Sign out
              </button>
            ) : null}
          </nav>
        </div>
      </header>

      <main id="main" className="site-main" tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <p className="footer-word" aria-hidden="true">
            <span className="footer-word-mark" />
            SZM Forge
          </p>
          <div className="footer-cols">
            <nav aria-label="Footer">
              <p className="footer-heading">Explore</p>
              <ul className="footer-links">
                {[...PRIMARY, ...MORE].map((item) => (
                  <li key={item.href}>
                    <Link to={item.href}>{item.label}</Link>
                  </li>
                ))}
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
              <p className="footer-heading">Status</p>
              <p className="footer-note">
                An active engineering prototype. Seller identity, terms, privacy and tax information
                will be published here before paid sales open. Until then, no charges are made.
              </p>
            </div>
          </div>
        </div>
        <div className="footer-base">
          <p>
            © {PRODUCT.name} · {PRODUCT.brandLine}
          </p>
          <p className="footer-scale" aria-hidden="true">
            1.25 mm / turn
          </p>
          <a href="#main" className="footer-top-link">
            Back to top <span aria-hidden="true">↑</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
