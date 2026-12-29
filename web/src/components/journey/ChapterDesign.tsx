import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { IMG, Mark, Rise, Tag } from './parts';

const STATES = [
  { key: 'sketch', label: 'Sketch', img: 'blade-sketch', alt: 'Graphite construction sketch of a turbine blade on drafting paper.' },
  { key: 'wire', label: 'Wireframe', img: 'blade-wire', alt: 'The turbine blade as a wireframe surface with amber silhouette edges.' },
  { key: 'solid', label: 'Solid', img: 'blade-solid', alt: 'The turbine blade as a clean solid model.' },
  { key: 'material', label: 'Material', img: 'blade-material', alt: 'The turbine blade rendered in brushed nickel alloy with cooling holes.' },
] as const;

const PAIR = [
  { img: 'design-upright', alt: 'A forged aluminium automotive suspension upright on graphite.', line: 'An automotive upright develops its contours.' },
  { img: 'design-housing', alt: 'A machined housing in section showing internal bores, ribs and oil galleries.', line: 'A housing gains its internal features.' },
] as const;

export function ChapterDesign() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const blade = segment(progress, 0.06, 0.6);
  const head = segment(progress, 0, 0.14);
  const pair = segment(progress, 0.6, 0.92);

  // Each successive state wipes over the previous one along a scan line.
  const span = 1 / (STATES.length - 1);
  const wipes = STATES.map((_, i) => (i === 0 ? 1 : segment(blade, (i - 1) * span, i * span)));
  const current = wipes.reduce((acc, w, i) => (w > 0.5 ? i : acc), 0);

  return (
    <section ref={ref} className="jx-ch jx-c2" aria-labelledby="j2-title">
      <div className="jx-stage">
        <div className="jx-plate jx-c2-plate" style={{ transform: `scale(${1 - pair * 0.12}) translateX(${-pair * 18}%)`, opacity: 1 - pair * 0.65 }}>
          {STATES.map((s, i) => (
            <img
              key={s.key}
              className="jx-fill"
              src={IMG(s.img)}
              alt={i === current ? s.alt : ''}
              aria-hidden={i === current ? undefined : true}
              loading="lazy"
              decoding="async"
              style={{ clipPath: i === 0 ? undefined : `inset(0 0 0 ${(1 - wipes[i]) * 100}%)` }}
            />
          ))}
          {STATES.slice(1).map((s, i) => {
            const w = wipes[i + 1];
            return w > 0.001 && w < 0.999 ? (
              <span key={s.key} className="jx-scan" style={{ left: `${(1 - w) * 100}%` }} aria-hidden="true" />
            ) : null;
          })}
        </div>
        <div className="jx-shade jx-shade-b" aria-hidden="true" />

        <div className="jx-copy jx-c2-copy">
          <Mark index={2} title="Design" />
          <h2 id="j2-title" className="jx-display">
            <Rise text="Every creation begins" t={head} />
            <br />
            <Rise text="with an idea." t={segment(progress, 0.04, 0.18)} />
          </h2>
        </div>

        <ol className="jx-rail" aria-label="Design states" style={{ opacity: 1 - pair }}>
          {STATES.map((s, i) => (
            <li key={s.key} data-state={i === current ? 'now' : i < current ? 'past' : 'next'}>
              <span className="jx-rail-bar" aria-hidden="true">
                <span style={{ transform: `scaleX(${i === 0 ? Math.min(1, blade * 6) : wipes[i]})` }} />
              </span>
              {s.label}
            </li>
          ))}
        </ol>

        <div className="jx-c2-pair" aria-hidden={pair < 0.2 ? true : undefined}>
          {PAIR.map((p, i) => {
            const t = segment(pair, i * 0.25, 0.6 + i * 0.25);
            return (
              <figure key={p.img} className="jx-c2-panel" style={{ transform: `translateY(${(1 - t) * 110}%)` }}>
                <img src={IMG(p.img)} alt={p.alt} loading="lazy" decoding="async" />
                <figcaption style={{ opacity: segment(t, 0.6, 1) }}>{p.line}</figcaption>
              </figure>
            );
          })}
        </div>

        <p className="jx-foot">
          <Tag kind="concept">Concept renders · interface captures follow verified builds</Tag>
        </p>
      </div>
    </section>
  );
}
