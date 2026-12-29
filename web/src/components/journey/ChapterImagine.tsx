import { Link } from 'react-router-dom';
import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { IMG, Mark, Tag } from './parts';

export function ChapterImagine({ releaseAvailable }: { releaseAvailable: boolean }) {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const reveal = segment(progress, 0.04, 0.7);
  const leave = segment(progress, 0.72, 1);
  const scanOn = reveal > 0.001 && reveal < 0.999;

  return (
    <section ref={ref} className="jx-ch jx-c1" aria-labelledby="j1-title">
      <div className="jx-stage">
        <div
          className="jx-plate jx-c1-plate"
          style={{ transform: `scale(${1.06 - reveal * 0.06 + leave * 0.05})`, opacity: 1 - leave * 0.5 }}
        >
          <img
            className="jx-fill jx-c1-lines"
            src={IMG('imagine-lines')}
            alt=""
            fetchPriority="high"
            decoding="async"
            style={{ opacity: 1 - reveal * 0.85 }}
          />
          <img
            className="jx-fill"
            src={IMG('imagine-render')}
            alt="A planetary gearbox, a turbofan stage and a six-axis robotic arm emerging from darkness as finished metal assemblies."
            decoding="async"
            style={{ clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)` }}
          />
          <span className="jx-scan" style={{ left: `${reveal * 100}%`, opacity: scanOn ? 1 : 0 }} aria-hidden="true" />
        </div>
        <div className="jx-shade jx-shade-l" aria-hidden="true" />

        <div className="jx-copy jx-c1-copy" style={{ opacity: 1 - leave, transform: `translateY(${-leave * 6}vh)` }}>
          <Mark index={1} title="Imagination" />
          <h1 id="j1-title" className="jx-hero">
            Imagine further.
            <br />
            <span className="jx-hero-2">Build the future.</span>
          </h1>
          <p className="jx-lede">
            SZM Forge is engineering software that brings design, assembly, simulation and intelligent assistance into one
            local workspace — for the machines, mechanisms and products you have not built yet.
          </p>
          <div className="jx-actions">
            {releaseAvailable ? (
              <Link to="/download" className="jx-btn jx-btn-amber">
                Download SZM Forge
              </Link>
            ) : (
              <Link to="/early-access" className="jx-btn jx-btn-amber">
                Request early access
              </Link>
            )}
            <Link to="/product" className="jx-btn jx-btn-line">
              Explore the product
            </Link>
          </div>
          <p className="jx-meta">
            <Tag kind="experimental">Active prototype · Windows, macOS, Linux</Tag>
          </p>
        </div>

        <p className="jx-cue" style={{ opacity: 1 - segment(progress, 0, 0.15) }} aria-hidden="true">
          Scroll
        </p>
      </div>
    </section>
  );
}
