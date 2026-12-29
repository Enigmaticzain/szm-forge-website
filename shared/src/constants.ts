/**
 * SZM Forge product identity and copy.
 *
 * These are facts about the product as described in the website brief. Prices,
 * release dates and customer claims are intentionally NOT part of this file —
 * they live in development fixtures (see plans.ts / releases.ts) and are marked
 * as samples or gated behind feature flags so they can never reach production
 * as if they were real.
 */

export const PRODUCT = {
  name: 'SZM Forge',
  /** The canonical production domain. Configurable per environment. */
  canonicalDomain: 'szmforge.com',
  /** Hero question from the brief. */
  heroQuestion: 'What happens if you change one part?',
  /** Supporting brand line. */
  brandLine: 'Imagine Further. Build the Future.',
  /** One-line description of the prototype. */
  tagline:
    'An active engineering prototype for people designing machines.',
} as const;

export const NAV = [
  { label: 'Product', href: '/product' },
  { label: 'Download', href: '/download' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Help', href: '/help' },
] as const;

/**
 * Illustrative bolt-pitch calculation shown on the home page.
 * This is an EXAMPLE ONLY. It does not predict strength, fatigue or any
 * engineering property — it simply demonstrates how one parameter changes a
 * linear travel result.
 */
export interface BoltExample {
  description: string;
  starts: 1;
  pitchMmOptions: [number, number];
  turns: number;
  nutPitchMm: number;
}

export const BOLT_EXAMPLE: BoltExample = {
  description:
    'Switch an ideal single-start bolt from 1.25 mm to 1.00 mm pitch. Four turns move it 5 mm or 4 mm, and the unchanged 1.25 mm nut no longer matches.',
  starts: 1,
  pitchMmOptions: [1.25, 1.0],
  turns: 4,
  nutPitchMm: 1.25,
};

/** Compute illustrative linear travel for an ideal single-start thread. */
export function idealTravel(
  pitchMm: number,
  starts: number,
  turns: number,
): number {
  return pitchMm * starts * turns;
}
