import { useEffect, useMemo, useState } from 'react';
import { ARCH_LABELS, OS_LABELS, formatBytes, type ReleaseAsset, type ReleaseCatalogResponse } from '@szm-forge/shared';
import { api } from '../lib/api';
import { detectPlatform } from '../lib/platform';
import { formatDate, truncateMiddle } from '../lib/format';
import { EarlyAccessForm } from '../components/EarlyAccessForm';
import { Alert, PageHeader, Spinner } from '../components/ui';

interface Channel {
  version: string;
  channel: 'stable' | 'preview';
  date: string;
  assets: ReleaseAsset[];
  requirements: string;
  install: string[];
  uninstall: string[];
  notes: import('@szm-forge/shared').ReleaseNote;
}

function AssetRows({ assets, detected }: { assets: ReleaseAsset[]; detected: ReturnType<typeof detectPlatform> }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption className="sr-only">Download assets for this channel</caption>
        <thead>
          <tr>
            <th scope="col">Platform</th>
            <th scope="col">Size</th>
            <th scope="col">SHA-256</th>
            <th scope="col">Minimum requirements</th>
            <th scope="col">Download</th>
          </tr>
        </thead>
        <tbody>
          {assets.map((asset) => {
            const recommended = asset.os === detected.os && asset.arch === detected.arch;
            return (
              <tr key={`${asset.os}-${asset.arch}`} className={recommended ? 'row-recommended' : undefined}>
                <th scope="row">
                  {asset.label}
                  {recommended ? (
                    <span className="chip chip--available rec-chip">Detected for you</span>
                  ) : null}
                </th>
                <td>{formatBytes(asset.sizeBytes)}</td>
                <td>
                  <code className="hash" title={asset.sha256}>
                    {truncateMiddle(asset.sha256)}
                  </code>
                </td>
                <td>{asset.minRequirements ?? 'See release notes'}</td>
                <td>
                  <a className="btn btn-primary btn-sm" href={asset.url} download>
                    Download {OS_LABELS[asset.os]} · {ARCH_LABELS[asset.arch]}
                  </a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ChannelSection({ title, intro, channel, detected }: { title: string; intro: string; channel: Channel; detected: ReturnType<typeof detectPlatform> }) {
  return (
    <section className="section card" aria-labelledby={`ch-${title}`}>
      <h2 id={`ch-${title}`}>
        {title} · v{channel.notes.version} <span className="fine-print">({formatDate(channel.notes.date)})</span>
      </h2>
      <p>{intro}</p>
      <AssetRows assets={channel.assets} detected={detected} />
      <div className="download-meta-grid">
        <div>
          <h3>System requirements</h3>
          <p>{channel.requirements}</p>
        </div>
        <div>
          <h3>Install</h3>
          <ol className="steps">
            {channel.install.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
        <div>
          <h3>Uninstall</h3>
          <ol className="steps">
            {channel.uninstall.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      </div>
      <div className="download-meta-grid">
        <div>
          <h3>Release notes</h3>
          <ul className="feature-list">
            {channel.notes.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
        {channel.notes.knownIssues && channel.notes.knownIssues.length > 0 ? (
          <div>
            <h3>Known issues</h3>
            <ul className="feature-list">
              {channel.notes.knownIssues.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <p className="fine-print">
        Verify the SHA-256 checksum after downloading, before installing. Only download approved
        builds from this page.
      </p>
    </section>
  );
}

export function DownloadPage() {
  const [catalog, setCatalog] = useState<ReleaseCatalogResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const detected = useMemo(() => detectPlatform(), []);

  useEffect(() => {
    let cancelled = false;
    api
      .releases()
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch(() => {
        if (!cancelled) setError('We could not load the release catalog just now. You can still join early access below.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="container">
      <PageHeader
        eyebrow="Download"
        title="Get SZM Forge"
        intro={`Detected platform: ${OS_LABELS[detected.os]} · ${ARCH_LABELS[detected.arch]}. We highlight the matching build, but every platform stays one click away. No account needed to download.`}
      />

      {error ? (
        <Alert tone="warning" title="Release catalog unavailable">
          {error}
        </Alert>
      ) : null}

      {!catalog && !error ? <Spinner label="Loading releases…" /> : null}

      {catalog?.sourceError ? (
        <Alert tone="warning" title="Release source unreachable">
          The release service could not be reached, which is different from there being no release.
          Try again shortly, or join early access and we&apos;ll let you know.
        </Alert>
      ) : null}

      {catalog && !catalog.available && !catalog.sourceError ? (
        <section className="section card" aria-labelledby="no-build-title">
          <h2 id="no-build-title">No approved build is published yet</h2>
          <p>
            We only list builds the owner has approved for public release — never private CI
            artifacts. When the first approved build is published it will appear here with
            checksums, requirements and release notes. Join early access to be notified.
          </p>
        </section>
      ) : null}

      {catalog?.manifest.stable ? (
        <ChannelSection
          title="Stable"
          intro="Approved public release. Recommended for most people."
          channel={catalog.manifest.stable}
          detected={detected}
        />
      ) : null}

      {catalog?.manifest.preview ? (
        <ChannelSection
          title="Preview"
          intro="Separate preview channel. May contain unfinished features — read the known issues."
          channel={catalog.manifest.preview}
          detected={detected}
        />
      ) : null}

      <section className="section card early-card" aria-labelledby="early-dl-title">
        <h2 id="early-dl-title">Early access notifications</h2>
        <p>One email when an approved build lands. Unsubscribe anytime.</p>
        <EarlyAccessForm />
      </section>
    </div>
  );
}
