import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HELP_GUIDES } from '@szm-forge/shared';
import { formatDate } from '../lib/format';
import { BoltExample } from '../components/BoltExample';
import { PlateLineDrawing } from '../components/PlateArtwork';
import { EmptyState } from '../components/ui';
import { Callout, Frame } from '../components/cinema/Frame';

export function HelpPage() {
  const [query, setQuery] = useState('');
  const [hovered, setHovered] = useState<number | null>(null);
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
    <div className="mx">
      <section className="mx-hero" aria-labelledby="mx-title">
        <Frame
          src="/images/handwheel.png"
          alt=""
          ratio={16 / 9}
          focusX={70}
          className="mx-hero-frame"
        />
        <div className="cx-shade cx-shade-left" aria-hidden="true" />
        <div className="mx-hero-copy">
          <p className="mx-eyebrow">Service manual · Documentation</p>
          <h1 id="mx-title" className="cx-display">
            How can we help?
          </h1>
          <div className="mx-search">
            <label htmlFor="guide-search" className="sr-only">
              Search guides
            </label>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
              <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="1.8" />
            </svg>
            <input
              id="guide-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the guides"
              aria-describedby="guide-search-hint"
            />
          </div>
          <p id="guide-search-hint" className="mx-hint">
            Try “install”, “activation” or “invoices”. Still stuck? <Link to="/support">Contact support</Link>.
          </p>
        </div>
      </section>

      <section className="mx-index" aria-labelledby="mx-index-title">
        <div className="mx-index-grid">
          <div>
            <p className="mx-k" id="mx-index-title">
              Contents · {guides.length} {guides.length === 1 ? 'section' : 'sections'}
            </p>
            {guides.length === 0 ? (
              <EmptyState title="No guides match your search">
                <p>Try different words, or ask us directly:</p>
                <p>
                  <Link to="/support" className="cx-btn cx-btn-ink">
                    Contact support
                  </Link>
                </p>
              </EmptyState>
            ) : (
              <ol className="mx-rows">
                <li>
                  <Link to="/help/walkthrough" className="mx-row">
                    <span className="mx-row-no">00</span>
                    <span className="mx-row-text">
                      <span className="mx-row-title">Walkthrough: one millimetre on a pen plotter</span>
                      <span className="mx-row-summary">
                        Follow a single drawing error from symptom to mechanical cause, design decision and finished part.
                      </span>
                    </span>
                    <span className="mx-row-meta">
                      Lesson
                      <span aria-hidden="true" className="mx-row-arrow">
                        →
                      </span>
                    </span>
                  </Link>
                </li>
                {guides.map((guide, i) => (
                  <li key={guide.slug}>
                    <Link
                      to={`/help/${guide.slug}`}
                      className="mx-row"
                      onMouseEnter={() => setHovered(i)}
                      onFocus={() => setHovered(i)}
                      onMouseLeave={() => setHovered(null)}
                      onBlur={() => setHovered(null)}
                    >
                      <span className="mx-row-no">{String(i + 1).padStart(2, '0')}</span>
                      <span className="mx-row-text">
                        <span className="mx-row-title">{guide.title}</span>
                        <span className="mx-row-summary">{guide.summary}</span>
                      </span>
                      <span className="mx-row-meta">
                        Rev. {formatDate(guide.updatedAt)}
                        <span aria-hidden="true" className="mx-row-arrow">
                          →
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <figure className="mx-plate">
            <div className="mx-plate-sheet">
              <PlateLineDrawing />
            </div>
            <figcaption>
              <span>Fig. {hovered === null ? '1' : String(hovered + 1)}</span>
              <span>Carriage plate, LM-01 — workshop drawing created for this site, not a product screenshot.</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="mx-lesson" aria-labelledby="bolt-lesson-title">
        <div className="mx-lesson-inner">
          <div>
            <p className="mx-k mx-k-amber">Worked example</p>
            <h2 id="bolt-lesson-title" className="cx-display cx-display-md">
              The same arithmetic, on paper.
            </h2>
            <p className="mx-lesson-copy">
              Pitch × turns = travel. The bolt below is that arithmetic in its simplest form — change
              the pitch and the ideal travel follows, while the fixed nut no longer matches.
              Illustrative only.
            </p>
          </div>
          <div className="mx-lesson-panel">
            <BoltExample />
          </div>
        </div>
      </section>

      <section className="mx-support" aria-labelledby="support-cta-title">
        <Frame src="/images/cutaway.png" alt="" ratio={1344 / 756} focusX={62} className="mx-support-frame">
          <Callout at={[66, 36]} to={[54, 12]} label="Still stuck?" align="end" />
        </Frame>
        <div className="mx-support-copy">
          <h2 id="support-cta-title" className="cx-display cx-display-md">
            Need personal help?
          </h2>
          <p>
            Open a support request — signed in or as a guest — and we&apos;ll reply by email with a
            ticket reference you can follow in your account.
          </p>
          <Link to="/support" className="cx-btn cx-btn-amber">
            Contact support
          </Link>
        </div>
      </section>
    </div>
  );
}
