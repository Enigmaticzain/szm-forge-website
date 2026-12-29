import { Link, useParams } from 'react-router-dom';
import { HELP_GUIDES, findGuide } from '@szm-forge/shared';
import { formatDate } from '../lib/format';

const sectionNo = (i: number) => String(i + 1).padStart(2, '0');

/** Split a guide body into procedure steps, one sentence each. */
function toSteps(body: string): string[] {
  return body
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function GuidePage() {
  const { slug } = useParams<{ slug: string }>();
  const guide = slug ? findGuide(slug) : undefined;
  const index = guide ? HELP_GUIDES.indexOf(guide) : -1;

  if (!guide) {
    return (
      <div className="mx">
        <section className="mg">
          <div className="mg-missing">
            <p className="mx-k">Service manual · Section not found</p>
            <h1 className="mg-title">That page isn&apos;t in the manual.</h1>
            <p className="mg-lead">
              The link may be out of date. Browse the <Link to="/help">contents</Link> or{' '}
              <Link to="/support">contact support</Link> and we&apos;ll point you to the right place.
            </p>
          </div>
        </section>
      </div>
    );
  }

  const prev = index > 0 ? HELP_GUIDES[index - 1] : undefined;
  const next = index < HELP_GUIDES.length - 1 ? HELP_GUIDES[index + 1] : undefined;
  const steps = toSteps(guide.body);

  return (
    <div className="mx">
      <section className="mg" aria-labelledby="guide-title">
        <div className="mg-grid">
          <nav className="mg-toc" aria-label="Manual contents">
            <Link to="/help" className="mg-toc-back">
              ← Contents
            </Link>
            <ol>
              {HELP_GUIDES.map((g, i) => (
                <li key={g.slug}>
                  <Link
                    to={`/help/${g.slug}`}
                    className="mg-toc-link"
                    aria-current={g.slug === guide.slug ? 'page' : undefined}
                  >
                    <span className="mg-toc-no">{sectionNo(i)}</span>
                    <span>{g.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>

          <article className="mg-article">
            <header className="mg-head">
              <p className="mx-k">
                Section {sectionNo(index)} · {guide.category.replace('-', ' ')}
              </p>
              <h1 id="guide-title" className="mg-title">
                {guide.title}
              </h1>
              <p className="mg-lead">{guide.summary}</p>
              <dl className="mg-meta">
                <div>
                  <dt>Revised</dt>
                  <dd>{formatDate(guide.updatedAt)}</dd>
                </div>
                <div>
                  <dt>Steps</dt>
                  <dd>{steps.length}</dd>
                </div>
              </dl>
            </header>

            <div className="mg-sheet">
            <h2 className="mg-sub">Procedure</h2>
            <ol className="mg-steps">
              {steps.map((step, i) => (
                <li key={i}>
                  <span className="mg-step-no" aria-hidden="true">
                    {index + 1}.{i + 1}
                  </span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>

            <aside className="mg-note" aria-label="Note">
              <span className="mg-note-k">Note</span>
              <p>
                Never send passwords, licence keys or confidential designs to support. A description of the problem and
                redacted details are always enough.
              </p>
            </aside>
            </div>

            <nav className="mg-pager" aria-label="Previous and next sections">
              {prev ? (
                <Link to={`/help/${prev.slug}`} className="mg-pager-link">
                  <span className="mg-pager-k">← Section {sectionNo(index - 1)}</span>
                  <span className="mg-pager-title">{prev.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link to={`/help/${next.slug}`} className="mg-pager-link mg-pager-next">
                  <span className="mg-pager-k">Section {sectionNo(index + 1)} →</span>
                  <span className="mg-pager-title">{next.title}</span>
                </Link>
              ) : (
                <Link to="/support" className="mg-pager-link mg-pager-next">
                  <span className="mg-pager-k">Still stuck? →</span>
                  <span className="mg-pager-title">Contact support</span>
                </Link>
              )}
            </nav>
          </article>
        </div>
      </section>
    </div>
  );
}
