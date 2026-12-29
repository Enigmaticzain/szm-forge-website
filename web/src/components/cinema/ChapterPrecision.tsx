import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { ChapterMark, Frame } from './Frame';

const STEPS = [
  'A drawing, almost finished.',
  'Look closer at the last stroke.',
  'The line stops one millimetre short.',
];

/** Pen tip and the construction line it should have met, in frame percent. */
const NIB_X = 59.6;
const CORNER_X = 66.9;
const LINE_Y = 54.2;

export function ChapterPrecision() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const zoom = segment(progress, 0.1, 0.6);
  const reveal = segment(progress, 0.55, 0.8);
  const step = progress < 0.3 ? 0 : progress < 0.6 ? 1 : 2;

  return (
    <section ref={ref} className="cx-chapter cx-c2" aria-labelledby="c2-title">
      <div className="cx-stage">
        <Frame
          src="/images/precision-macro.png"
          alt="Macro photograph of a technical pen tip on ivory drafting paper; its ink line ends just before a pencil construction line, leaving a small gap."
          ratio={1248 / 832}
          focusX={60}
          style={{
            transform: `scale(${1 + zoom * 0.45})`,
            transformOrigin: `${NIB_X + 3}% ${LINE_Y}%`,
          }}
        >
          <svg className="cx-gap" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ opacity: reveal }}>
            <line x1={NIB_X} y1={LINE_Y - 4} x2={NIB_X} y2={LINE_Y + 7} vectorEffect="non-scaling-stroke" />
            <line x1={CORNER_X} y1={LINE_Y - 4} x2={CORNER_X} y2={LINE_Y + 7} vectorEffect="non-scaling-stroke" />
            <line x1={NIB_X} y1={LINE_Y + 5.5} x2={CORNER_X} y2={LINE_Y + 5.5} vectorEffect="non-scaling-stroke" />
          </svg>
          <span
            className="cx-gap-label"
            style={{ left: `${(NIB_X + CORNER_X) / 2}%`, top: `${LINE_Y + 9}%`, opacity: reveal }}
            aria-hidden="true"
          >
            1.00 mm
          </span>
        </Frame>
        <div className="cx-shade cx-shade-ivory" aria-hidden="true" />

        <div className="cx-copy cx-copy-left">
          <ChapterMark index={2} title="The precision" tone="light" />
          <h2 id="c2-title" className="cx-display cx-ink">
            One millimetre
            <br />
            is the whole story.
          </h2>
          <ol className="cx-steps" aria-label="What the macro view shows">
            {STEPS.map((s, i) => (
              <li key={s} className={i === step ? 'is-now' : i < step ? 'is-past' : undefined}>
                {s}
              </li>
            ))}
          </ol>
          <dl className="cx-readout cx-readout-ink">
            <div>
              <dt>Target</dt>
              <dd>5.00 mm</dd>
            </div>
            <div>
              <dt>Drawn</dt>
              <dd>{reveal > 0.5 ? '4.00 mm' : '—'}</dd>
            </div>
            <div>
              <dt>Error</dt>
              <dd className="is-amber">{reveal > 0.5 ? '1.00 mm' : '—'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
