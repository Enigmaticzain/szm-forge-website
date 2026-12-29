import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { EarlyAccessForm } from '../components/EarlyAccessForm';
import { PlateLineDrawing, PlateSolidDrawing } from '../components/PlateArtwork';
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
 * Side-elevation workshop drawing of the carriage and lead screw, with the
 * 5.00 mm final dimension marked — a labelled illustration created for this
 * demonstration, never a simulated screenshot.
 */
function ScrewDrawing() {
  const ink = '#2a2620';
  const faint = '#7a6f57';
  const guide = '#a85b06';
  const thread = Array.from({ length: 22 }, (_, i) => {
    const x = 300 + i * 9.5;
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${i % 2 === 0 ? 176 : 194}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 560 380" role="img" aria-label="Workshop drawing of the carriage and lead screw with the 5.00 millimetre final dimension">
      <line x1="24" y1="185" x2="545" y2="185" stroke={faint} strokeWidth="1.1" strokeDasharray="14 6 3 6" />
      {/* end support */}
      <rect x="52" y="128" width="38" height="114" fill="none" stroke={ink} strokeWidth="2" />
      <line x1="62" y1="128" x2="80" y2="148" stroke={faint} strokeWidth="1" />
      <line x1="62" y1="154" x2="80" y2="174" stroke={faint} strokeWidth="1" />
      <line x1="62" y1="180" x2="80" y2="200" stroke={faint} strokeWidth="1" />
      <line x1="62" y1="206" x2="80" y2="226" stroke={faint} strokeWidth="1" />
      {/* carriage block */}
      <rect x="96" y="110" width="204" height="132" fill="none" stroke={ink} strokeWidth="2.4" />
      <rect x="118" y="140" width="160" height="62" fill="none" stroke={ink} strokeWidth="1.5" />
      {/* nut around the screw */}
      <rect x="152" y="166" width="82" height="38" fill="none" stroke={guide} strokeWidth="2.2" />
      {/* screw shaft + thread */}
      <line x1="90" y1="185" x2="522" y2="185" stroke={ink} strokeWidth="2" />
      <path d={thread} fill="none" stroke={ink} strokeWidth="1.6" />
      <path d="M298,176 L298,194 M508,176 L508,194" stroke={ink} strokeWidth="1.6" />
      {/* bearing screws */}
      {[
        [150, 126],
        [256, 126],
        [150, 228],
        [256, 228],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`} stroke={ink} fill="none">
          <circle cx={cx} cy={cy} r="12" strokeWidth="1.7" />
          <circle cx={cx} cy={cy} r="5" strokeWidth="1.3" />
          <line x1={cx - 17} y1={cy} x2={cx - 12} y2={cy} strokeWidth="1" stroke={faint} />
          <line x1={cx + 12} y1={cy} x2={cx + 17} y2={cy} strokeWidth="1" stroke={faint} />
        </g>
      ))}
      {/* target line + nib */}
      <line x1="292" y1="118" x2="292" y2="252" stroke={faint} strokeWidth="1.3" strokeDasharray="6 5" />
      <polygon points="284,238 300,238 292,264" fill={ink} />
      {/* 5.00 mm dimension */}
      <g stroke={guide} strokeWidth="1.8">
        <line x1="234" y1="244" x2="234" y2="290" />
        <line x1="292" y2="290" x2="292" y1="244" />
        <line x1="234" y1="284" x2="292" y2="284" />
        <line x1="234" y1="278" x2="234" y2="290" />
        <line x1="292" y1="278" x2="292" y2="290" />
      </g>
      <text x="263" y="272" textAnchor="middle" fill={guide} fontSize="17" fontFamily="'IBM Plex Mono', monospace">
        5.00 mm
      </text>
      <text x="52" y="352" fill={faint} fontSize="13" fontFamily="'IBM Plex Mono', monospace">
        CARRIAGE + LEAD SCREW — SIDE ELEVATION · LM-01
      </text>
    </svg>
  );
}

export function HomePage() {
  const [releaseAvailable, setReleaseAvailable] = useState(false);
  const [study, setStudy] = useState(55);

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

  const band = study < 34 ? 0 : study < 78 ? 1 : 2;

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
                <div className="fe-plate-stage">
                  <div className="fe-plate-layer" style={{ opacity: 1 - study / 100 }}>
                    <PlateLineDrawing />
                  </div>
                  <div className="fe-plate-layer is-solid" style={{ opacity: study / 100 }} aria-hidden="true">
                    <PlateSolidDrawing />
                  </div>
                </div>
              </div>
              <figcaption className="fe-caption">
                Workshop study created for this demonstration — the same plate as line drawing and as
                solid. An illustration, not a screenshot of SZM Forge.
              </figcaption>
            </figure>

            <div>
              <div className="fe-study">
                <label className="sr-only" htmlFor="fe-study-range">
                  Sketch to solid to fit transition
                </label>
                <input
                  id="fe-study-range"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={study}
                  onChange={(e) => setStudy(parseInt(e.target.value, 10))}
                />
                <div className="fe-study-labels" aria-hidden="true">
                  <span data-on={band === 0}>Sketch</span>
                  <span data-on={band === 1}>Solid</span>
                  <span data-on={band === 2}>Fit</span>
                </div>
              </div>

              <ol className="fe-steps">
                <li className={band === 0 ? 'is-now' : undefined}>
                  <h3>Sketch the profile</h3>
                  <p>Trace the plate outline and the slot from the drawing — the guide edge is the 5.00&nbsp;mm the carriage must travel.</p>
                </li>
                <li className={band === 1 ? 'is-now' : undefined}>
                  <h3>Model the solid</h3>
                  <p>Cut the slot, counterbore the holes, and place the dimension guide before you model — the measurement comes first, not after.</p>
                </li>
                <li className={band === 2 ? 'is-now' : undefined}>
                  <h3>Fit it to the carriage</h3>
                  <p>Assemble the plate on the LM-01 beam and run the carriage through its travel. Local files only — your designs never leave this workstation.</p>
                </li>
              </ol>
            </div>
          </div>

          <div className="fe-cta-row">
            {primaryCta}
            <Link className="btn btn-secondary" to="/help">Help &amp; guides</Link>
          </div>

          {!releaseAvailable ? (
            <section className="fe-release" aria-labelledby="release-h">
              <div className="fe-release-copy">
                <p className="k">Release updates</p>
                <h2 id="release-h">Get the first build.</h2>
                <p>We&rsquo;ll email you when a build is ready.</p>
                <div className="fe-release-form">
                  <EarlyAccessForm />
                </div>
              </div>
              <figure className="fe-release-paper" style={{ margin: 0 }}>
                <ScrewDrawing />
                <figcaption className="fe-caption">
                  Workshop drawing created for this demonstration — carriage and lead screw with the
                  final 5.00&nbsp;mm dimension.
                </figcaption>
              </figure>
            </section>
          ) : null}
        </section>
      </div>
    </>
  );
}
