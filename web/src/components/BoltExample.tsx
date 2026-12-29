import { useId, useState } from 'react';
import { BOLT_EXAMPLE, idealTravel } from '@szm-forge/shared';

/**
 * Interactive, illustrative-only bolt pitch example from the brief.
 * Changing the pitch changes ideal linear travel; the nut pitch stays fixed,
 * so one option no longer matches the nut. This predicts nothing physical.
 */
export function BoltExample() {
  const [pitch, setPitch] = useState<number>(BOLT_EXAMPLE.pitchMmOptions[0]);
  const name = useId();
  const travel = idealTravel(pitch, BOLT_EXAMPLE.starts, BOLT_EXAMPLE.turns);
  const matches = pitch === BOLT_EXAMPLE.nutPitchMm;

  return (
    <section className="bolt-example card" aria-labelledby={`${name}-title`}>
      <h2 id={`${name}-title`}>Try it: change one part</h2>
      <p>{BOLT_EXAMPLE.description}</p>

      <fieldset className="pitch-picker">
        <legend>Bolt pitch (single-start)</legend>
        <div className="pitch-options" role="radiogroup" aria-label="Bolt pitch">
          {BOLT_EXAMPLE.pitchMmOptions.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={pitch === option}
              className={`pitch-option${pitch === option ? ' is-selected' : ''}`}
              onClick={() => setPitch(option)}
            >
              {option.toFixed(2)} mm pitch
            </button>
          ))}
        </div>
      </fieldset>

      <div className="bolt-result" aria-live="polite">
        <p>
          <strong>{BOLT_EXAMPLE.turns} turns</strong> move the ideal bolt{' '}
          <strong>
            {travel} mm
          </strong>{' '}
          (pitch × starts × turns = {pitch} × {BOLT_EXAMPLE.starts} × {BOLT_EXAMPLE.turns}).
        </p>
        <p className={matches ? 'match-ok' : 'match-warn'}>
          {matches
            ? `The bolt pitch matches the ${BOLT_EXAMPLE.nutPitchMm.toFixed(2)} mm nut.`
            : `Mismatch: the ${BOLT_EXAMPLE.nutPitchMm.toFixed(2)} mm nut no longer matches this bolt.`}
        </p>
      </div>
      <p className="fine-print">
        Illustrative arithmetic only — not a strength, fatigue or fit prediction.
      </p>
    </section>
  );
}
