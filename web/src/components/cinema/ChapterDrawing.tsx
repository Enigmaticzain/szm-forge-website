import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { ChapterMark } from './Frame';

const STAGES = [
  { key: 'Sketch', title: 'Trace the profile', body: 'Outline the plate, the slot and four counterbored holes from the drawing.' },
  { key: 'Solid', title: 'Machine the solid', body: 'Extrude the profile, cut the slot and counterbore the holes in brushed aluminium.' },
  { key: 'Fit', title: 'Fit it to the carriage', body: 'Bolt the plate to the carriage and run it through its travel on the guide rails.' },
] as const;

export function ChapterDrawing() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const toSolid = segment(progress, 0.25, 0.5);
  const toFit = segment(progress, 0.62, 0.85);
  const stage = progress < 0.38 ? 0 : progress < 0.74 ? 1 : 2;

  return (
    <section ref={ref} className="cx-chapter cx-c5 cx-tall" aria-labelledby="c5-title">
      <div className="cx-stage">
        <div className="cx-c5-art">
          <figure className="cx-c5-layer" style={{ opacity: 1 - toSolid, transform: `scale(${1 + toSolid * 0.04})` }}>
            <img
              src="/images/plate-drawing.png"
              alt="Isometric pencil-and-ink engineering drawing of a carriage plate with a central slot and four counterbored holes."
              loading="lazy"
            />
          </figure>
          <figure
            className="cx-c5-layer"
            style={{ opacity: toSolid * (1 - toFit), transform: `scale(${1.04 - toSolid * 0.04})` }}
            aria-hidden={stage !== 1}
          >
            <img
              src="/images/plate-solid.png"
              alt="The same carriage plate machined in brushed aluminium with black cap screws."
              loading="lazy"
            />
          </figure>
          <figure
            className="cx-c5-layer cx-c5-fit"
            style={{ opacity: toFit, transform: `scale(${1.35 - toFit * 0.15})` }}
            aria-hidden={stage !== 2}
          >
            <img
              src="/images/machine-wide.png"
              alt="The aluminium plate bolted to the carriage of the assembled drawing machine, riding on its guide rails."
              loading="lazy"
            />
          </figure>
          <span className="cx-c5-scan" aria-hidden="true" style={{ left: `${toSolid * 100}%`, opacity: toSolid > 0 && toSolid < 1 ? 1 : 0 }} />
          <p className="cx-c5-tag" aria-hidden="true">
            LM-01 <span>/</span> Carriage plate
          </p>
        </div>

        <div className="cx-copy cx-c5-copy">
          <ChapterMark index={5} title="From drawing to reality" tone="light" />
          <h2 id="c5-title" className="cx-display cx-ink">
            From line
            <br />
            to part.
          </h2>
          <div className="cx-track" aria-hidden="true">
            <span className="cx-track-fill" style={{ width: `${Math.min(1, progress / 0.85) * 100}%` }} />
            {STAGES.map((s, i) => (
              <span key={s.key} className={`cx-track-stop${i <= stage ? ' is-on' : ''}`} style={{ left: `${i * 50}%` }}>
                <span>{s.key}</span>
              </span>
            ))}
          </div>
          <ol className="cx-stages">
            {STAGES.map((s, i) => (
              <li key={s.key} className={i === stage ? 'is-now' : undefined}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
