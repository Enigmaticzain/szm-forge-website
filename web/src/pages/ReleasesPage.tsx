import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ReleaseCatalogResponse, ReleaseNote } from '@szm-forge/shared';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { Mark, SectionHead } from '../components/pg';
import { Spinner } from '../components/ui';

export function ReleasesPage() {
  const [catalog, setCatalog] = useState<ReleaseCatalogResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .releases()
      .then((d) => !cancelled && setCatalog(d))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const notes: ReleaseNote[] = catalog
    ? [catalog.manifest.stable?.notes, catalog.manifest.preview?.notes].filter((n): n is ReleaseNote => Boolean(n))
    : [];
  const loading = !catalog && !failed;

  return (
    <div className="pg">
      <div className="pg-wrap">
        <section className="pg-hero" aria-labelledby="rel-title" style={{ minHeight: 'auto' }}>
          <div className="pg-hero-copy">
            <Mark no="R">Release history</Mark>
            <h1 id="rel-title" className="cx-display">
              Every build, what changed, what is known.
            </h1>
            <p className="cx-lede">
              Only approved, published builds are listed. Stable and preview channels are kept separate, and each entry
              carries its known issues.
            </p>
          </div>
        </section>

        <section className="pg-section" aria-labelledby="rel-list">
          <SectionHead id="rel-list" mark="Published builds" no="01" title="Changelog" />
          {loading ? <Spinner label="Loading releases…" /> : null}
          {failed || catalog?.sourceError ? (
            <p className="pg-body" role="status">
              The release service could not be reached just now. Please try again shortly.
            </p>
          ) : null}
          {catalog && !catalog.sourceError && notes.length === 0 ? (
            <div className="pg-band">
              <p className="pg-body">
                No public build has been published yet. The first approved release will appear here with its notes and
                checksums.
              </p>
              <Link to="/early-access" className="cx-btn cx-btn-line">
                Join early access
              </Link>
            </div>
          ) : null}
          {notes.length > 0 ? (
            <ol className="rl-line">
              {notes.map((n) => (
                <li key={`${n.channel}-${n.version}`} className="rl-entry" data-channel={n.channel}>
                  <div className="rl-meta">
                    <h3 className="rl-version">{n.version}</h3>
                    <span className="pg-mono">{n.channel === 'stable' ? 'Stable' : 'Preview'}</span>
                    <time className="pg-mono" dateTime={n.date}>
                      {formatDate(n.date)}
                    </time>
                  </div>
                  <ul>
                    {n.notes.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  {n.knownIssues?.length ? (
                    <>
                      <p className="pg-mono">Known issues</p>
                      <ul>
                        {n.knownIssues.map((k) => (
                          <li key={k}>{k}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      </div>
    </div>
  );
}
