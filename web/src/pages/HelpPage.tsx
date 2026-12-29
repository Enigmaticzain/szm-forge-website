import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HELP_GUIDES } from '@szm-forge/shared';
import { formatDate } from '../lib/format';
import { BoltExample } from '../components/BoltExample';
import { PlateLineDrawing } from '../components/PlateArtwork';
import { EmptyState } from '../components/ui';

/** Decorative handwheel line art for the service-manual hero. */
function HandwheelArt() {
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i * 6 * Math.PI) / 180;
    const long = i % 5 === 0;
    const r1 = long ? 118 : 126;
    return {
      x1: 190 + r1 * Math.cos(a),
      y1: 185 + r1 * Math.sin(a),
      x2: 190 + 138 * Math.cos(a),
      y2: 185 + 138 * Math.sin(a),
      long,
    };
  });
  return (
    <svg viewBox="0 0 560 380" aria-hidden="true" focusable="false">
      <rect x="20" y="30" width="340" height="310" fill="none" stroke="#3a4048" strokeWidth="1.4" />
      <circle cx="190" cy="185" r="150" fill="none" stroke="#c9ced4" strokeWidth="2" />
      <circle cx="190" cy="185" r="118" fill="none" stroke="#7d848d" strokeWidth="1.2" />
      {ticks.map((t, i) => (
        <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.long ? '#9aa1a9' : '#565d66'} strokeWidth={t.long ? 2 : 1.2} />
      ))}
      <circle cx="190" cy="185" r="52" fill="none" stroke="#c9ced4" strokeWidth="2" />
      <polygon points="190,158 213,172 213,199 190,213 167,199 167,172" fill="none" stroke="#9aa1a9" strokeWidth="1.8" />
      <line x1="30" y1="185" x2="352" y2="185" stroke="#565d66" strokeWidth="1" strokeDasharray="8 6" />
      <line x1="190" y1="25" x2="190" y2="345" stroke="#565d66" strokeWidth="1" strokeDasharray="8 6" />
      {/* amber index mark */}
      <circle cx="190" cy="47" r="7" fill="#e8930c" />
      {/* diameter dimension */}
      <g stroke="#9aa1a9" strokeWidth="1.4">
        <line x1="402" y1="35" x2="402" y2="335" />
        <line x1="394" y1="35" x2="410" y2="35" />
        <line x1="394" y1="335" x2="410" y2="335" />
        <line x1="356" y1="35" x2="402" y2="35" />
        <line x1="356" y1="335" x2="402" y2="335" />
      </g>
      <text x="418" y="120" fill="#c9ced4" fontSize="16" fontFamily="'IBM Plex Mono', monospace">
        Ø64.00
      </text>
    </svg>
  );
}

export function HelpPage() {
  const [query, setQuery] = useState('');
  const guides = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_GUIDES;
    return HELP_GUIDES.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.body.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <>
      <section className="help-hero">
        <div className="container help-hero-inner">
          <div>
            <p className="help-eyebrow">Service manual</p>
            <h1 className="help-title">How can we help?</h1>
            <div className="field help-search">
              <label htmlFor="guide-search" className="sr-only">
                Search guides
              </label>
              <input
                id="guide-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the guides"
                aria-describedby="guide-search-hint"
              />
              <p id="guide-search-hint" className="help-search-hint">
                Try “install”, “activation” or “invoices”. Still stuck? <Link to="/support">Contact support</Link>.
              </p>
            </div>
          </div>
          <div className="help-hero-art" aria-hidden="true">
            <HandwheelArt />
          </div>
        </div>
      </section>

      <section className="help-guides" aria-label="Guides">
        <div className="container help-guides-grid">
          <div>
            {guides.length === 0 ? (
              <EmptyState title="No guides match your search">
                <p>Try different words, or ask us directly:</p>
                <p>
                  <Link to="/support" className="btn btn-primary">
                    Contact support
                  </Link>
                </p>
              </EmptyState>
            ) : (
              <ol className="help-rows">
                {guides.map((guide, i) => (
                  <li key={guide.slug}>
                    <Link to={`/help/${guide.slug}`} className="help-row">
                      <span className="help-row-marker" aria-hidden="true" />
                      <span className="help-row-no">{String(i + 1).padStart(2, '0')}</span>
                      <span className="help-row-text">
                        <span className="help-row-title">{guide.title}</span>
                        <span className="help-row-summary">{guide.summary}</span>
                        <span className="help-row-updated">Updated {formatDate(guide.updatedAt)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <figure className="help-plate" style={{ margin: 0 }}>
            <PlateLineDrawing />
            <figcaption>
              Plate, carriage LM-01 — workshop drawing created for this site (illustration, not a
              product screenshot).
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="container">
        <section className="section" aria-labelledby="bolt-lesson-title">
          <h2 id="bolt-lesson-title">The same arithmetic, on paper</h2>
          <p style={{ maxWidth: '68ch' }}>
            The plotter&rsquo;s closing stroke is one worked example: pitch × turns = travel. The bolt
            below is that arithmetic in its simplest form — change the pitch and the ideal travel
            follows, while the fixed nut no longer matches. Illustrative only.
          </p>
          <BoltExample />
        </section>

        <section className="section card" aria-labelledby="support-cta-title">
          <h2 id="support-cta-title">Need personal help?</h2>
          <p>
            Open a support request — signed in or as a guest — and we&apos;ll reply by email with a
            ticket reference you can follow in your account.
          </p>
          <p>
            <Link to="/support" className="btn btn-primary">
              Contact support
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
