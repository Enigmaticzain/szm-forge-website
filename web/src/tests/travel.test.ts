import { describe, expect, it } from 'vitest';
import { measure, resultText } from '../lib/travel';

/**
 * The settled plotter states. Adapted from the standalone executable example:
 * every pitch/turns combination the UI can offer must produce exactly one
 * outcome, and a shortfall can never be reported as a closed corner.
 */
describe('measure — matched screw-and-nut travel', () => {
  const cases: Array<[number, number, number, number, 'short' | 'closed' | 'past']> = [
    [1, 4, 4, 1, 'short'],
    [1.25, 4, 5, 0, 'closed'],
    [1, 5, 5, 0, 'closed'],
    [1.25, 5, 6.25, -1.25, 'past'],
    [1.25, 3.75, 4.6875, 0.3125, 'short'],
    [1.25, 8, 10, -5, 'past'],
    [1, 0, 0, 5, 'short'],
  ];

  it.each(cases)('pitch %s × %s turns → travel %s, signed gap %s (%s)', (pitch, turns, travel, gap, state) => {
    expect(measure(pitch, turns)).toEqual({
      travelMm: travel,
      signedGapMm: gap,
      state,
      showGap: gap > 0,
    });
  });

  it('rejects unsupported pitches and non-quarter turns', () => {
    expect(() => measure(1.1, 4)).toThrow(RangeError);
    expect(() => measure(1, 0.1)).toThrow(RangeError);
    expect(() => measure(1.25, 8.25)).toThrow(RangeError);
    expect(() => measure(1.25, -0.25)).toThrow(RangeError);
  });

  it('never reports a gap and a closed corner at the same time', () => {
    for (const pitch of [1, 1.25]) {
      for (let q = 0; q <= 32; q++) {
        const m = measure(pitch, q / 4);
        const text = resultText(m, pitch, q / 4);
        if (m.state === 'short') {
          expect(m.showGap).toBe(true);
          expect(text).toContain('short of the corner');
          expect(text).not.toContain('corner closes');
        } else if (m.state === 'closed') {
          expect(m.showGap).toBe(false);
          expect(m.signedGapMm).toBe(0);
          expect(text).toContain('The corner closes.');
        } else {
          expect(m.showGap).toBe(false);
          expect(text).toContain('past the corner');
          expect(text).not.toContain('corner closes');
        }
      }
    }
  });

  it('describes the four-turn decision in words', () => {
    expect(resultText(measure(1, 4), 1, 4)).toBe('4.00 mm travelled — 1.00 mm short of the corner.');
    expect(resultText(measure(1.25, 4), 1.25, 4)).toBe('5.00 mm travelled. The corner closes.');
    expect(resultText(measure(1.25, 5), 1.25, 5)).toBe('6.25 mm travelled (1.25 mm × 5 turns) — 1.25 mm past the corner.');
  });
});
