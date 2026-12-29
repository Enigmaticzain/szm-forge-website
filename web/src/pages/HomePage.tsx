import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { EarlyAccessForm } from '../components/EarlyAccessForm';
import '../styles/forge.css';

/**
 * The homepage: the last-millimetre plotter (lazy-loaded so the Three.js
 * chunk only downloads when the film mounts), then one product example in
 * normal page flow. The bolt-pitch lesson lives in the help guides, where
 * it belongs; downloads, pricing, account, support and early access are
 * unchanged and reached from the shared navigation and the calls to action.
 */
const ForgeExperience = lazy(() =>
  import('../components/ForgeExperience').then((m) => ({ default: m.ForgeExperience })),
);

/**
 * A truthful, labelled workshop drawing — never a simulated screenshot.
 * The plate the LM-01 carriage rides on; the 5.00 mm guide edge is the same
 * distance the pen travelled above.
 */
function CarriagePlateDrawing() {
  const ink = '#2a2620';
  const faint = '#7a6f57';
  return (
    <svg viewBox="0 0 560 380" role="img" aria-label="Workshop drawing of the LM-01 carriage plate with a 5.00 mm guide edge dimension">
      {/* plate outline */}
      <rect x="70" y="60" width="420" height="210" fill="#f4ecd8" stroke={ink} strokeWidth="2.5" />
      {/* corner holes */}
      {[
        [100, 90],
        [460, 90],
        [100, 240],
        [460, 240],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="13" fill="none" stroke={ink} strokeWidth="2" />
          <circle cx={cx} cy={cy} r="6.5" fill="none" stroke={ink} strokeWidth="1.6" />
        </g>
      ))}
      {/* centre slot */}
      <rect x="180" y="143" width="200" height="44" rx="22" fill="none" stroke={ink} strokeWidth="2" />
      <line x1="202" y1="165" x2="358" y2="165" stroke={faint} strokeWidth="1.4" strokeDasharray="6 5" />
      {/* guide edge, highlighted */}
      <line x1="70" y1="270" x2="490" y2="270" stroke="#8a4d00" strokeWidth="4" />
      {/* 5.00 mm guide dimension */}
      <g stroke="#8a4d00" strokeWidth="1.8">
        <line x1="418" y1="282" x2="490" y2="282" />
        <line x1="418" y1="276" x2="418" y2="288" />
        <line x1="490" y1="276" x2="490" y2="288" />
      </g>
      <text x="454" y="306" textAnchor="middle" fill="#8a4d00" fontSize="17" fontFamily="'IBM Plex Mono', monospace">
        5.00 mm guide
      </text>
      {/* overall width dimension */}
      <g stroke={faint} strokeWidth="1.4">
        <line x1="70" y1="322" x2="490" y2="322" />
        <line x1="70" y1="316" x2="70" y2="328" />
        <line x1="490" y1="316" x2="490" y2="328" />
      </g>
      <text x="280" y="344" textAnchor="middle" fill={faint} fontSize="15" fontFamily="'IBM Plex Mono', monospace">
        84.00
      </text>
      {/* title block */}
      <g>
        <rect x="330" y="60" width="160" height="62" fill="none" stroke={ink} strokeWidth="1.8" />
        <line x1="330" y1="91" x2="490" y2="91" stroke={ink} strokeWidth="1.2" />
        <text x="340" y="80" fill={ink} fontSize="13" fontFamily="'IBM Plex Mono', monospace">SZM FORGE · WORKSHOP DRAWING</text>
        <text x="340" y="111" fill={ink} fontSize="13" fontFamily="'IBM Plex Mono', monospace">PLATE, CARRIAGE LM-01</text>
      </g>
      <text x="70" y="366" fill={faint} fontSize="13" fontFamily="'IBM Plex Mono', monospace">
        SCALE 1:1 · UNITS MM · TOLERANCE ±0.10 UNLESS NOTED
      </text>
    </svg>
  );
}

export function HomePage() {
  const [releaseAvailable, setReleaseAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .releases()
      .then((data) => {
        if (!cancelled) setReleaseAvailable(data.available);
      })
      .catch(() => {
        /* offline or source error: early access remains the honest CTA */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const primaryCta = releaseAvailable ? (
    <Link className="btn btn-primary" to="/download">Download SZM Forge</Link>
  ) : (
    <Link className="btn btn-primary" to="/early-access">Request early access</Link>
  );

  return (
    <>
      <Suspense
        fallback={
          <div className="fe-stage" role="status" style={{ position: 'relative', top: 0, height: 'auto', display: 'block' }}>
            <div style={{ padding: '3rem 1.6rem 3.5rem', maxWidth: 640 }}>
              <p className="fe-eyebrow">Desktop engineering software</p>
              <h1 className="fe-display">One millimetre short.</h1>
              <p className="fe-lede">
                Design parts, assemble machines and test how they move in <strong>SZM Forge</strong>. The
                interactive plotter is loading…
              </p>
              <div className="fe-cta-row">
                <Link className="btn btn-primary" to="/early-access">Request early access</Link>
                <Link className="btn btn-secondary" to="/product">See the product</Link>
              </div>
            </div>
          </div>
        }
      >
        <ForgeExperience releaseAvailable={releaseAvailable} />
      </Suspense>

      <div className="container">
        <section className="fe-final" aria-labelledby="example-h">
          <p className="k">From the dimension to the model</p>
          <h2 id="example-h">The last 5.00 mm, as a guide.</h2>
          <p>
            The dimension you measured on the plotter becomes the selection line around a real part.
            This is the carriage plate the LM-01 rides on — drawn here as a workshop drawing, with
            the same 5.00&nbsp;mm as a guide edge. <b>Measure first, then model.</b>
          </p>

          <div className="fe-example">
            <figure style={{ margin: 0 }}>
              <div className="fe-drawing">
                <CarriagePlateDrawing />
              </div>
              <figcaption className="fe-caption">
                Workshop drawing created for this demonstration — not a screenshot of SZM Forge.
                The plotter above is an illustration of kinematics, labelled as such.
              </figcaption>
            </figure>

            <ol className="fe-steps">
              <li>
                <h3>Open the drawing</h3>
                <p>Start from the guide edge: 5.00&nbsp;mm that the carriage must travel, exactly as the pen did.</p>
              </li>
              <li>
                <h3>Set the guide</h3>
                <p>In SZM&nbsp;Forge, place the dimension guide before you model the plate — the measurement comes first, not after.</p>
              </li>
              <li>
                <h3>Model, assemble, test the movement</h3>
                <p>Model the plate, assemble it on the beam and run the carriage through its travel. Local files only — your designs never leave this workstation.</p>
              </li>
            </ol>
          </div>

          <div className="fe-cta-row">
            {primaryCta}
            <Link className="btn btn-secondary" to="/help">Help &amp; guides</Link>
          </div>

          {!releaseAvailable ? (
            <section className="section card early-card" aria-labelledby="early-title">
              <h2 id="early-title" style={{ fontSize: '1.5rem' }}>Be first to know</h2>
              <p>
                When an approved build is published, early-access members hear about it first. No
                release dates promised — just a message when there is something real to download.
              </p>
              <EarlyAccessForm />
            </section>
          ) : null}
        </section>
      </div>
    </>
  );
}
