/**
 * The plotter's last 5.00 mm — one pure calculation feeding every view.
 *
 * A matched single-start screw-and-nut pair advances exactly one pitch per
 * turn. Planned travel, instantaneous travel and signed remaining distance
 * are all derived from `measure()` so the 3D scene, the DOM readout, the
 * inspector and the no-WebGL fallback can never disagree: a gap marker and a
 * "corner closed" message cannot coexist because both come from here.
 *
 * Arithmetic is done in sixteenths of a millimetre so quarter-turn steps at
 * 1.25 mm pitch (0.3125 mm per quarter turn) are represented exactly.
 */

export type TravelState = 'short' | 'closed' | 'past';

export interface TravelMeasure {
  /** Planned travel for the settled programme, in mm. */
  travelMm: number;
  /** Signed distance to the target: positive = still short, negative = past. */
  signedGapMm: number;
  state: TravelState;
  /** The gap marker/dimension is shown only while the pen is short. */
  showGap: boolean;
}

/** Distance the closing stroke must travel, in mm. */
export const TARGET_MM = 5;

/** The two matched screw-and-nut pairs offered in the decision. */
export const PITCH_OPTIONS = [1, 1.25] as const;
export type PitchOption = (typeof PITCH_OPTIONS)[number];

/** Formats a millimetre value with two decimals, e.g. `4.00 mm`. */
export function mm(value: number): string {
  return `${value.toFixed(2)} mm`;
}

/** Formats a turn count without a trailing unit, e.g. `4`, `4.5`, `3.75`. */
export function turnsLabel(turns: number): string {
  return Number.isInteger(turns) ? String(turns) : String(turns);
}

/**
 * Settled-state model for a matched pair. Throws on unsupported input —
 * the UI only ever offers supported pitches and quarter-turn steps from
 * 0 to 8 turns, so a throw means a programming error, not a user state.
 */
export function measure(pitchMm: number, turns: number): TravelMeasure {
  if (!(PITCH_OPTIONS as readonly number[]).includes(pitchMm)) {
    throw new RangeError(`Unsupported pitch ${pitchMm}; choose 1.00 mm or 1.25 mm`);
  }
  if (!Number.isInteger(4 * turns) || turns < 0 || turns > 8) {
    throw new RangeError('Choose 0 to 8 turns in quarter-turn steps');
  }
  const distance = Math.round(pitchMm * 16) * turns; // exact in sixteenths
  const delta = TARGET_MM * 16 - distance;
  return {
    travelMm: distance / 16,
    signedGapMm: delta / 16,
    state: delta > 0 ? 'short' : delta < 0 ? 'past' : 'closed',
    showGap: delta > 0,
  };
}

/**
 * One-line result shared by the decision readout, the scene caption and the
 * screen-reader announcement. The three states are mutually exclusive.
 */
export function resultText(m: TravelMeasure, pitchMm: number, turns: number): string {
  const travel = `${mm(m.travelMm)} travelled`;
  const programme = turns === 4 ? '' : ` (${mm(pitchMm)} × ${turnsLabel(turns)} turns)`;
  if (m.state === 'closed') return `${travel}${programme}. The corner closes.`;
  if (m.state === 'past') return `${travel}${programme} — ${mm(-m.signedGapMm)} past the corner.`;
  return `${travel}${programme} — ${mm(m.signedGapMm)} short of the corner.`;
}
