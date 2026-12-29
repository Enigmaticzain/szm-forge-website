import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { MechanismStrip } from './MechanismStrip';
import { Callout, ChapterMark, Frame } from './Frame';

const PITCH = 1;
const TURNS = 4;

const SENTENCES = ['The screw turns.', 'The nut moves.', 'The pen follows.'] as const;

export function ChapterMechanism() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const open = segment(progress, 0, 0.3);
  const labels = segment(progress, 0.1, 0.4);
  const motion = segment(progress, 0.35, 0.95);

  // Each sentence lights at the moment its part starts moving: the screw
  // first, the nut once the thread engages, the pen once the nut carries it.
  const screwTurns = TURNS * motion;
  const nutMm = PITCH * TURNS * segment(motion, 0.12, 1);
  const penMm = PITCH * TURNS * segment(motion, 0.24, 1);
  const active = motion <= 0 ? -1 : motion < 0.12 ? 0 : motion < 0.24 ? 1 : 2;

  return (
    <section ref={ref} className="cx-chapter cx-c3 cx-tall" aria-labelledby="c3-title">
      <div className="cx-stage">
        <Frame
          src="/images/cutaway.png"
          alt="Sectional cutaway of the carriage: a steel lead screw through a bronze nut, angular-contact bearings in the end block, and two guide rails with recirculating ball blocks."
          ratio={1344 / 756}
          focusX={66}
          focusY={44}
          style={{
            clipPath: `inset(0 0 0 ${(1 - open) * 45}%)`,
            transform: `scale(${1.04 - open * 0.04})`,
          }}
        >
          <Callout at={[62, 38]} to={[58, 15]} label="Bronze nut" detail="Single start" align="end" visible={labels > 0.15} />
          <Callout at={[76, 26]} to={[96, 15]} label="Guide rail" detail="Ball recirculation" align="end" visible={labels > 0.45} />
          <Callout at={[88, 50]} to={[96, 38]} label="Lead screw" detail="Ø12 · 1.00 mm pitch" align="end" visible={labels > 0.75} />
        </Frame>
        <div className="cx-shade cx-shade-left" aria-hidden="true" />

        <div className="cx-copy cx-copy-left cx-copy-narrow">
          <ChapterMark index={3} title="The mechanism" />
          <h2 id="c3-title" className="cx-display">
            Inside the
            <br />
            carriage.
          </h2>
          <p className="cx-lede">
            Open the housing and the error has a cause. Rotation becomes travel through one thread.
          </p>
          <ol className="cx-sentences" aria-label="How the carriage moves">
            {SENTENCES.map((s, i) => (
              <li key={s} className={i === active ? 'is-now' : i < active ? 'is-past' : undefined}>
                {s}
              </li>
            ))}
          </ol>
        </div>

        <MechanismStrip
          className="cx-strip-float"
          pitch={PITCH}
          screwTurns={screwTurns}
          nutMm={nutMm}
          penMm={penMm}
          active={active}
          maxMm={5}
          targetMm={5}
        />
      </div>
    </section>
  );
}
