import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { GearboxScene } from './GearboxScene';
import { Mark, Rise, Tag } from './parts';

/** Each line appears with the exact event it describes in the 3D scene. */
const BEATS = [
  { from: 0.0, to: 0.12, line: 'Twenty-nine parts, waiting.' },
  { from: 0.12, to: 0.3, line: 'Planets slide onto their pins.' },
  { from: 0.3, to: 0.42, line: 'The bearing seats.' },
  { from: 0.42, to: 0.6, line: 'The housing closes. Twelve bolts.' },
  { from: 0.6, to: 0.74, line: 'Rotation flows through the mesh.' },
  { from: 0.74, to: 1.01, line: 'Cut it open. See inside.' },
] as const;

export function ChapterAssembly() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const head = segment(progress, 0, 0.1);
  const beat = BEATS.findIndex((b) => progress >= b.from && progress < b.to);

  return (
    <section ref={ref} className="jx-ch jx-c3" aria-labelledby="j3-title">
      <div className="jx-stage">
        <GearboxScene
          progress={progress}
          label="A planetary gearbox assembling in 3D: ring gear, three planets on a carrier, sun gear and shaft, output bearing, housing and bolted cover, then turning and opening in section."
        />

        <div className="jx-copy jx-c3-copy">
          <Mark index={3} title="Assembly" />
          <h2 id="j3-title" className="jx-display">
            <Rise text="Bring every part" t={head} />
            <br />
            <Rise text="together." t={segment(progress, 0.03, 0.12)} />
          </h2>
        </div>

        <div className="jx-beats" aria-live="polite">
          {BEATS.map((b, i) => (
            <p key={b.line} className="jx-beat" data-on={i === beat}>
              {b.line}
            </p>
          ))}
        </div>

        <p className="jx-foot">
          <Tag kind="live">Real-time 3D on this page · illustrative assembly</Tag>
        </p>
      </div>
    </section>
  );
}
