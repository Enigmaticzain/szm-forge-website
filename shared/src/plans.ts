/**
 * Plan fixtures.
 *
 * IMPORTANT: The prices and plan names below are DEVELOPMENT FIXTURES ONLY.
 * They are samples used to design the pricing UI and checkout flow. They must
 * never be presented as real prices. When subscriptions are enabled in
 * production, prices are resolved from the payment provider's server-side
 * configuration (Stripe price IDs) — never from this file. See SZM-Forge-
 * Website-Prompt.md ("Choose a plan").
 */

export type BillingPeriod = 'monthly' | 'annual';

export type PlanStatus = 'available' | 'experimental' | 'planned';

export interface PlanFixture {
  /** Stable slug used by the UI and in URLs. */
  id: string;
  name: string;
  /** Short positioning line. */
  summary: string;
  /** Whether this tier is available today, experimental, or planned. */
  status: PlanStatus;
  /** Sample monthly price in the smallest minor unit (e.g. cents). Dev only. */
  sampleMonthlyCents: number;
  /** Sample annual price (total for the year) in minor units. Dev only. */
  sampleAnnualCents: number;
  /** ISO 4217 currency for the sample prices. Dev only. */
  sampleCurrency: string;
  /** Concrete, approved capabilities for this tier. */
  features: string[];
  /** Explicitly NOT included, so visitors are not misled. */
  limits: string[];
}

export const SAMPLE_PLANS: PlanFixture[] = [
  {
    id: 'hobby',
    name: 'Hobby',
    summary: 'For makers exploring one-off machine designs.',
    status: 'available',
    sampleMonthlyCents: 0,
    sampleAnnualCents: 0,
    sampleCurrency: 'USD',
    features: [
      'Local design workspace',
      'Single active project',
      'Community guides and templates',
      'Export to common interchange formats',
    ],
    limits: ['No team collaboration', 'No priority support'],
  },
  {
    id: 'studio',
    name: 'Studio',
    summary: 'For engineers shipping real machines.',
    status: 'experimental',
    sampleMonthlyCents: 2900,
    sampleAnnualCents: 29000,
    sampleCurrency: 'USD',
    features: [
      'Everything in Hobby',
      'Unlimited projects',
      'Parametric part libraries',
      'Priority support queue',
      'Early access to new solvers',
    ],
    limits: ['Seats sold separately'],
  },
  {
    id: 'team',
    name: 'Team',
    summary: 'For groups designing together.',
    status: 'planned',
    sampleMonthlyCents: 9900,
    sampleAnnualCents: 99000,
    sampleCurrency: 'USD',
    features: [
      'Everything in Studio',
      'Shared workspaces and review',
      'Role-based access',
      'Audit trail',
    ],
    limits: ['Planned — not yet available'],
  },
];

export function getPlanFixture(id: string): PlanFixture | undefined {
  return SAMPLE_PLANS.find((p) => p.id === id);
}
