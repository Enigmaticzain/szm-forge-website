import { Link } from 'react-router-dom';
import { Mark, SectionHead, Status } from '../components/pg';
import { EarlyAccessForm } from '../components/EarlyAccessForm';

const STEPS = [
  {
    name: 'Download ZERO',
    body: 'One verified installation image, published here with its SHA-256 checksum and release notes.',
  },
  {
    name: 'Install on your workstation',
    body: 'Write the image to a USB drive and install ZERO on the machine you design on.',
  },
  {
    name: 'Start working',
    body: 'ZERO starts straight into SZM Forge. It installs the latest verified build and keeps it updated for you.',
  },
];

const FACTS = [
  { k: 'Platform', v: 'ZERO only' },
  { k: 'SZM Forge installer', v: 'Not distributed separately' },
  { k: 'Updates', v: 'Delivered through ZERO' },
  { k: 'Price', v: 'Free during the preview' },
];

export function DownloadPage() {
  return (
    <div className="pg">
      <div className="pg-wrap">
        <section className="pg-hero pg-hero--solo" aria-labelledby="dl-title">
          <div className="pg-hero-copy">
            <Mark no="D">Downloads</Mark>
            <h1 id="dl-title" className="cx-display">
              Download ZERO. SZM Forge comes with it.
            </h1>
            <p className="cx-lede">
              SZM Forge runs only on ZERO, the engineering operating system built alongside it. There is one thing to
              download, and it arrives with the latest verified SZM Forge already in place.
            </p>
            <div className="cx-actions">
              <button type="button" className="cx-btn cx-btn-line" disabled aria-describedby="dl-status">
                ZERO image — not yet available
              </button>
              <a href="#dl-notify" className="cx-btn cx-btn-amber">
                Get notified
              </a>
            </div>
            <p id="dl-status" className="cx-note">
              No verified build published yet · we will not post a placeholder link
            </p>
          </div>
        </section>

        <section className="pg-section" aria-labelledby="dl-facts">
          <SectionHead id="dl-facts" mark="At a glance" no="01" title="One download, one environment." />
          <dl className="dl-facts">
            {FACTS.map((f) => (
              <div key={f.k}>
                <dt className="pg-mono">{f.k}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="pg-section" aria-labelledby="dl-how">
          <SectionHead id="dl-how" mark="How it works" no="02" title="From download to first part.">
            When the first ZERO build passes verification, this is the whole process.
          </SectionHead>
          <ol className="pg-rows">
            {STEPS.map((s, i) => (
              <li key={s.name} className="pg-row">
                <div className="pg-row-key">
                  <span className="pg-row-no">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="pg-h3">{s.name}</h3>
                </div>
                <p className="pg-body">{s.body}</p>
                <Status s="planned" />
              </li>
            ))}
          </ol>
        </section>

        <section className="pg-section" id="dl-notify" aria-labelledby="dl-notify-title">
          <SectionHead id="dl-notify-title" mark="Early access" no="03" title="Hear first when ZERO is ready.">
            One email when a verified ZERO build is published. Free, no card, unsubscribe anytime.
          </SectionHead>
          <div className="cx-form">
            <EarlyAccessForm />
          </div>
          <p className="pg-body dl-more">
            Looking for what changed between builds? See the <Link to="/releases">release history</Link>, or read{' '}
            <Link to="/zero">why SZM Forge runs on ZERO</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
