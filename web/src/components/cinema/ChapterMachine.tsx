import { Link } from 'react-router-dom';
import { segment, useScrollProgress } from '../../hooks/useScrollProgress';
import { Callout, ChapterMark, Frame } from './Frame';

export function ChapterMachine({ releaseAvailable }: { releaseAvailable: boolean }) {
  const { ref, progress } = useScrollProgress<HTMLElement>();
  const settle = segment(progress, 0, 0.6);
  const labels = segment(progress, 0.15, 0.55);

  return (
    <section ref={ref} className="cx-chapter cx-c1" aria-labelledby="c1-title">
      <div className="cx-stage">
        <Frame
          src="/images/machine-hero.png"
          alt="A precision single-axis drawing machine on a dark studio surface: lead screw, twin guide rails, machined carriage and a technical pen above ivory paper."
          ratio={1344 / 756}
          focusX={62}
          priority
          style={{ transform: `scale(${1.08 - settle * 0.08}) translateY(${settle * -2}%)` }}
        >
          <Callout at={[58.5, 50]} to={[44, 80]} label="Lead screw" align="end" visible={labels > 0.2} />
          <Callout at={[66, 31]} to={[78, 14]} label="Carriage" visible={labels > 0.5} />
          <Callout at={[74, 69]} to={[86, 84]} label="Pen" visible={labels > 0.8} />
        </Frame>
        <div className="cx-shade cx-shade-left" aria-hidden="true" />

        <div className="cx-copy cx-copy-left">
          <ChapterMark index={1} title="The machine" />
          <h1 id="c1-title" className="cx-display">
            Build it right
            <br />
            before you build it.
          </h1>
          <p className="cx-lede">
            <strong>SZM Forge</strong> is desktop engineering software for designing parts,
            assembling machines and testing how they move — on your own workstation, before a
            single chip is cut.
          </p>
          <div className="cx-actions">
            {releaseAvailable ? (
              <Link className="cx-btn cx-btn-amber" to="/download">
                Download SZM Forge
              </Link>
            ) : (
              <Link className="cx-btn cx-btn-amber" to="/early-access">
                Request early access
              </Link>
            )}
            <Link className="cx-btn cx-btn-line" to="/product">
              See the product
            </Link>
          </div>
          <p className="cx-note">An active engineering prototype. Features may change.</p>
        </div>

        <p className="cx-scrollcue" aria-hidden="true" style={{ opacity: 1 - segment(progress, 0, 0.2) }}>
          Scroll to open the machine
        </p>
      </div>
    </section>
  );
}
