import { Link } from 'react-router-dom';
import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { IMG, Mark, Rise } from './parts';

const MADE = [
  { img: 'create-aluminium', label: 'Machined aluminium', alt: 'A machined aluminium component with crisp milled pockets.' },
  { img: 'create-carbon', label: 'Carbon-fibre assembly', alt: 'A carbon-fibre assembly with bonded titanium inserts.' },
  { img: 'create-robot', label: 'Precision mechanism', alt: 'A precision robotic wrist mechanism with exposed gearing.' },
  { img: 'create-machine', label: 'Industrial machine', alt: 'A complete industrial machine in a clean workshop.' },
] as const;

export function ChapterCreation({ releaseAvailable }: { releaseAvailable: boolean }) {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const head = segment(progress, 0, 0.12);
  const finale = segment(progress, 0.56, 0.82);
  const brand = segment(progress, 0.76, 0.96);

  return (
    <section ref={ref} className="jx-ch jx-c6" aria-labelledby="j6-title">
      <div className="jx-stage">
        <div className="jx-copy jx-c6-copy" style={{ opacity: 1 - finale }}>
          <Mark index={6} title="Creation" />
          <h2 id="j6-title" className="jx-display">
            <Rise text="From possibility" t={head} />
            <br />
            <Rise text="to reality." t={segment(progress, 0.03, 0.14)} />
          </h2>
        </div>

        <div className="jx-c6-grid" style={{ opacity: 1 - finale * 0.9, transform: `scale(${1 - finale * 0.08})` }}>
          {MADE.map((m, i) => {
            const t = segment(progress, 0.08 + i * 0.09, 0.3 + i * 0.09);
            return (
              <figure key={m.img} className="jx-c6-tile" data-i={i} style={{ clipPath: `inset(${(1 - t) * 100}% 0 0 0)` }}>
                <img src={IMG(m.img)} alt={m.alt} loading="lazy" decoding="async" style={{ transform: `scale(${1.15 - t * 0.15})` }} />
                <figcaption>{m.label}</figcaption>
              </figure>
            );
          })}
        </div>

        <div className="jx-c6-final" style={{ clipPath: `inset(${(1 - finale) * 30}% ${(1 - finale) * 38}% round ${(1 - finale) * 6}px)`, visibility: finale > 0 ? 'visible' : 'hidden' }}>
          <img
            className="jx-fill"
            src={IMG('create-final')}
            alt="A turbine, a gearbox, a robotic arm and a carbon chassis arranged together in one dark studio."
            loading="lazy"
            decoding="async"
            style={{ transform: `scale(${1.1 - finale * 0.1})` }}
          />
          <div className="jx-shade jx-shade-b" aria-hidden="true" />
          <div className="jx-c6-brand" style={{ opacity: brand, transform: `translateY(${(1 - brand) * 4}vh)` }}>
            <p className="jx-wordmark">SZM Forge</p>
            <p className="jx-lede">Design it. Assemble it. Test it. Make it.</p>
            <div className="jx-actions">
              {releaseAvailable ? (
                <Link to="/download" className="jx-btn jx-btn-amber" tabIndex={brand > 0.5 ? 0 : -1}>
                  Download SZM Forge
                </Link>
              ) : (
                <Link to="/early-access" className="jx-btn jx-btn-amber" tabIndex={brand > 0.5 ? 0 : -1}>
                  Request early access
                </Link>
              )}
              <Link to="/pricing" className="jx-btn jx-btn-line" tabIndex={brand > 0.5 ? 0 : -1}>
                See plans
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
