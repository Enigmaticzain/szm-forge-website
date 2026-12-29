import { Link } from 'react-router-dom';
import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { EarlyAccessForm } from '../EarlyAccessForm';
import { ChapterMark } from './Frame';

export function ChapterCreation({ releaseAvailable }: { releaseAvailable: boolean }) {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const open = segment(progress, 0, 0.9);

  return (
    <section ref={ref} className="cx-chapter cx-c6" aria-labelledby="c6-title">
      <div className="cx-c6-head">
        <ChapterMark index={6} title="Creation" />
        <h2 id="c6-title" className="cx-display">
          The corner closes.
          <br />
          The machine is yours.
        </h2>
      </div>

      <figure className="cx-c6-hero" style={{ margin: 0 }}>
        <div className="cx-c6-reveal" style={{ clipPath: `inset(0 ${(1 - open) * 18}% 0 ${(1 - open) * 18}%)` }}>
          <img
            src="/images/machine-wide.png"
            alt="The completed drawing machine in a wide studio composition: twin guide rails, lead screw with bronze nut, aluminium carriage and a pen that has finished its line on ivory paper."
            loading="lazy"
          />
        </div>
        <figcaption>
          <span>LM-01 · single-axis drawing machine</span>
          <span>Travel 5.00 mm · pitch 1.25 mm · 4 turns</span>
        </figcaption>
      </figure>

      <div className="cx-c6-paths">
        <section className="cx-path" aria-labelledby="path-download">
          <p className="cx-path-k">Downloads</p>
          <h3 id="path-download">{releaseAvailable ? 'Install SZM Forge' : 'No public build yet'}</h3>
          <p>
            {releaseAvailable
              ? 'Get the current build for your workstation, with checksums and system requirements.'
              : 'The downloads page shows real build status, platforms and requirements as soon as a build is published.'}
          </p>
          <Link className="cx-btn cx-btn-line" to="/download">
            {releaseAvailable ? 'Download' : 'Check build status'}
          </Link>
        </section>

        <section className="cx-path cx-path-main" aria-labelledby="path-early">
          <p className="cx-path-k">Early access</p>
          <h3 id="path-early">Get the next build.</h3>
          <p>We&rsquo;ll email you when a build is ready. Nothing else.</p>
          <div className="cx-form">
            <EarlyAccessForm />
          </div>
        </section>

        <section className="cx-path" aria-labelledby="path-support">
          <p className="cx-path-k">Support</p>
          <h3 id="path-support">Talk to an engineer</h3>
          <p>Read the service manual, or open a request and follow it by ticket reference.</p>
          <div className="cx-path-links">
            <Link className="cx-btn cx-btn-line" to="/help">
              Documentation
            </Link>
            <Link className="cx-link" to="/support">
              Contact support
            </Link>
          </div>
        </section>
      </div>
    </section>
  );
}
