import { useState } from 'react';
import { PITCH_OPTIONS, TARGET_MM, measure, mm, resultText } from '../../lib/travel';
import { MechanismStrip } from './MechanismStrip';
import { ChapterMark } from './Frame';

const MAX_TURNS = 8;

export function ChapterDecision() {
  const [turns, setTurns] = useState(4);
  const lanes = PITCH_OPTIONS.map((pitch) => ({ pitch, m: measure(pitch, turns) }));

  const nudge = (delta: number) =>
    setTurns((t) => Math.min(MAX_TURNS, Math.max(0, Math.round((t + delta) * 4) / 4)));

  return (
    <section className="cx-chapter cx-c4" aria-labelledby="c4-title">
      <div className="cx-c4-inner">
        <header className="cx-c4-head">
          <ChapterMark index={4} title="The engineering decision" />
          <h2 id="c4-title" className="cx-display">
            Change one part.
            <br />
            Watch the outcome move.
          </h2>
          <p className="cx-lede">
            The same motor programme drives two lead screws. Only the pitch differs. Turn both by
            the same amount and compare where each pen lands against the {mm(TARGET_MM)} corner.
          </p>
        </header>

        <div className="cx-control" role="group" aria-labelledby="c4-turns-label">
          <p id="c4-turns-label" className="cx-control-label">
            Motor turns
          </p>
          <div className="cx-control-row">
            <button type="button" className="cx-step" onClick={() => nudge(-0.25)} aria-label="Quarter turn back" disabled={turns <= 0}>
              −¼
            </button>
            <input
              type="range"
              min={0}
              max={MAX_TURNS}
              step={0.25}
              value={turns}
              onChange={(e) => setTurns(Number(e.target.value))}
              aria-label="Motor turns"
              aria-valuetext={`${turns} turns`}
            />
            <button type="button" className="cx-step" onClick={() => nudge(0.25)} aria-label="Quarter turn forward" disabled={turns >= MAX_TURNS}>
              +¼
            </button>
            <output className="cx-control-value" htmlFor="c4-turns-label">
              {turns.toFixed(2)}
            </output>
          </div>
        </div>

        <div className="cx-lanes">
          {lanes.map(({ pitch, m }) => (
            <article key={pitch} className="cx-lane" data-state={m.state}>
              <header className="cx-lane-head">
                <h3>
                  <span className="cx-lane-tag">Pitch</span> {mm(pitch)}
                </h3>
                <p className="cx-lane-state">
                  {m.state === 'closed' ? 'Corner closes' : m.state === 'past' ? 'Overshoots' : 'Falls short'}
                </p>
              </header>
              <MechanismStrip
                pitch={pitch}
                screwTurns={turns}
                nutMm={m.travelMm}
                penMm={m.travelMm}
                active={-1}
                maxMm={10}
                targetMm={TARGET_MM}
                label={`${mm(pitch)} pitch lead screw after ${turns} turns`}
              />
              <dl className="cx-readout">
                <div>
                  <dt>Travel</dt>
                  <dd>{mm(m.travelMm)}</dd>
                </div>
                <div>
                  <dt>{m.signedGapMm >= 0 ? 'Short by' : 'Past by'}</dt>
                  <dd className={m.state === 'closed' ? 'is-ok' : 'is-amber'}>{mm(Math.abs(m.signedGapMm))}</dd>
                </div>
              </dl>
              <p className="cx-lane-result">{resultText(m, pitch, turns)}</p>
            </article>
          ))}
        </div>

        <p className="cx-c4-foot">
          Travel = pitch × turns. Four turns of the 1.00&nbsp;mm screw leave the drawing 1.00&nbsp;mm
          short; four turns of the 1.25&nbsp;mm screw close the corner exactly. An illustrative
          calculation for a matched single-start screw and nut — not a strength or accuracy
          prediction.
        </p>
      </div>
    </section>
  );
}
