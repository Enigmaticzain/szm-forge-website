import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { IMG, Mark, Rise, Tag } from './parts';

export function ChapterIntelligence() {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const head = segment(progress, 0, 0.12);
  const split = segment(progress, 0.1, 0.48);
  const out = segment(progress, 0.52, 0.66);
  const variants = segment(progress, 0.56, 0.8);
  const clash = segment(progress, 0.74, 0.96);

  return (
    <section ref={ref} className="jx-ch jx-c5" aria-labelledby="j5-title">
      <div className="jx-stage jx-c5-stage">
        <div className="jx-copy jx-c5-copy">
          <Mark index={5} title="Intelligence" tone="light" />
          <h2 id="j5-title" className="jx-display jx-ink">
            <Rise text="See what could" t={head} />
            <br />
            <Rise text="be better." t={segment(progress, 0.03, 0.14)} />
          </h2>
          <p className="jx-lede jx-ink-soft">
            Suggested alternatives, highlighted clashes, refined geometry. You decide what to keep.
          </p>
          <Tag kind="experimental">Experimental research · not yet in the product</Tag>
        </div>

        <figure
          className="jx-c5-compare"
          style={{ opacity: 1 - out, transform: `translateY(${-out * 8}%) scale(${1 - out * 0.06})` }}
        >
          <img src={IMG('intel-before')} alt="The original solid bracket." loading="lazy" decoding="async" />
          <img
            src={IMG('intel-after')}
            alt="The refined bracket, with material removed along the load path."
            loading="lazy"
            decoding="async"
            style={{ clipPath: `inset(0 0 0 ${(1 - split) * 100}%)` }}
          />
          <span className="jx-c5-divider" style={{ left: `${(1 - split) * 100}%` }} aria-hidden="true">
            <span className="jx-c5-chip jx-c5-chip-l">Original</span>
            <span className="jx-c5-chip jx-c5-chip-r">Refined</span>
          </span>
          <figcaption style={{ opacity: segment(split, 0.7, 1) }}>Same mounts. Same load. Material only where it works.</figcaption>
        </figure>

        <div className="jx-c5-pair" aria-hidden={variants < 0.1 ? true : undefined}>
          <figure style={{ transform: `translateY(${(1 - variants) * 120}%)`, opacity: variants }}>
            <img src={IMG('intel-variants')} alt="Four design alternatives for the same bracket, side by side." loading="lazy" decoding="async" />
            <figcaption>Four alternatives, one set of constraints.</figcaption>
          </figure>
          <figure style={{ transform: `translateY(${(1 - clash) * 120}%)`, opacity: clash }}>
            <img src={IMG('intel-interference')} alt="Two parts overlapping, with the interference volume highlighted in amber." loading="lazy" decoding="async" />
            <figcaption>An interference, found before it is machined.</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
