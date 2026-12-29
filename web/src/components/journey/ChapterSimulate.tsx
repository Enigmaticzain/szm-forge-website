import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { IMG, Mark, Tag } from './parts';

const SCENES = [
  { img: 'sim-suspension', name: 'Suspension', line: 'A suspension responds to movement.', alt: 'A double-wishbone suspension corner with motion trails showing wheel travel.', origin: '62% 58%' },
  { img: 'gearbox-exploded', name: 'Transmission', line: 'A gearbox transfers rotation.', alt: 'An exploded planetary gearbox with every component spaced along its axis.', origin: '55% 50%' },
  { img: 'sim-stress', name: 'Structure', line: 'A bracket shows where it bends.', alt: 'A structural bracket with a deformation study in blue-to-amber false colour.', origin: '50% 50%' },
  { img: 'sim-airflow', name: 'Airflow', line: 'A turbine reveals its airflow.', alt: 'Streamlines flowing through a turbine stage, coloured by velocity.', origin: '60% 45%' },
  { img: 'sim-robot', name: 'Motion', line: 'A robot follows its path.', alt: 'A six-axis robot arm with its tool path traced as a ribbon through space.', origin: '48% 40%' },
] as const;

export function ChapterSimulate() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const n = SCENES.length;
  const local = progress * n;
  const active = Math.min(n - 1, Math.floor(local));

  return (
    <section ref={ref} className="jx-ch jx-c4" aria-labelledby="j4-title">
      <div className="jx-stage">
        {SCENES.map((s, i) => {
          // Iris match-cut: each scene opens from the focal point of the next.
          const open = i === 0 ? 1 : segment(local, i - 0.28, i + 0.02);
          const drift = segment(local, i - 0.3, i + 1);
          return (
            <div
              key={s.img}
              className="jx-plate"
              style={{
                clipPath: i === 0 ? undefined : `circle(${open * 150}% at ${s.origin})`,
                visibility: i === 0 || open > 0 ? 'visible' : 'hidden',
              }}
            >
              <img
                className="jx-fill"
                src={IMG(s.img)}
                alt={i === active ? s.alt : ''}
                aria-hidden={i === active ? undefined : true}
                loading="lazy"
                decoding="async"
                style={{ transform: `scale(${1.12 - drift * 0.12})`, transformOrigin: s.origin }}
              />
            </div>
          );
        })}
        <div className="jx-shade jx-shade-l" aria-hidden="true" />

        <div className="jx-copy jx-c4-copy">
          <Mark index={4} title="Simulation" />
          <h2 id="j4-title" className="jx-display jx-display-md">
            Explore how
            <br />
            it performs.
          </h2>
          <div className="jx-c4-lines">
            {SCENES.map((s, i) => (
              <p key={s.img} className="jx-c4-line" data-on={i === active}>
                {s.line}
              </p>
            ))}
          </div>
        </div>

        <ol className="jx-index" aria-label="Simulation scenarios">
          {SCENES.map((s, i) => (
            <li key={s.img} data-on={i === active} data-past={i < active}>
              <span className="jx-index-no">{String(i + 1).padStart(2, '0')}</span>
              {s.name}
            </li>
          ))}
        </ol>

        <p className="jx-foot">
          <Tag kind="planned">Planned capability · concept visualisation</Tag>
        </p>
      </div>
    </section>
  );
}
