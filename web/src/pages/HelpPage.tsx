import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HELP_GUIDES } from '@szm-forge/shared';
import { formatDate } from '../lib/format';
import { BoltExample } from '../components/BoltExample';
import { EmptyState, PageHeader } from '../components/ui';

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
    <div className="container">
      <PageHeader
        eyebrow="Help"
        title="Help guides"
        intro="Straightforward answers about installing, projects, updates, activation and billing. Still stuck? Our support team replies by email."
      />

      <div className="field search-field">
        <label htmlFor="guide-search">Search guides</label>
        <input
          id="guide-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. install, activation, invoices"
        />
      </div>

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
        <div className="card-grid">
          {guides.map((guide) => (
            <article key={guide.slug} className="card">
              <h2 className="guide-title">
                <Link to={`/help/${guide.slug}`}>{guide.title}</Link>
              </h2>
              <p>{guide.summary}</p>
              <p className="fine-print">Updated {formatDate(guide.updatedAt)}</p>
            </article>
          ))}
        </div>
      )}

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
  );
}
