/**
 * API contract types shared between the SZM Forge server and web client.
 * These describe the JSON shapes exchanged over the REST API so both sides
 * stay in sync without leaking internal storage details.
 */

export type IsoDate = string;

export interface PublicUser {
  id: string;
  email: string;
  name: string | null;
  emailVerified: boolean;
  createdAt: IsoDate;
}

export interface AuthState {
  authenticated: boolean;
  user?: PublicUser;
}

export type SubscriptionStatus =
  | 'none'
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete';

export interface Entitlement {
  planId: string | null;
  status: SubscriptionStatus;
  /** Features the account is entitled to right now. */
  features: string[];
  /** ISO date the current access ends, if known. */
  accessEndsAt: IsoDate | null;
  /** ISO date the next charge is due, if any. */
  nextChargeAt: IsoDate | null;
}

export interface InvoiceSummary {
  id: string;
  number: string;
  date: IsoDate;
  amountCents: number;
  currency: string;
  status: 'paid' | 'open' | 'void' | 'uncollectible' | 'refunded';
  /** Link to the provider-issued invoice (real invoices only). */
  url: string | null;
  taxCents?: number;
}

export interface PaymentMethodSummary {
  brand: string | null;
  last4: string | null;
  expMonth: number | null;
  expYear: number | null;
}

export interface SupportTicketSummary {
  id: string;
  number: string;
  subject: string;
  category: string;
  status: 'open' | 'pending' | 'resolved' | 'closed';
  createdAt: IsoDate;
  isGuest: boolean;
}

export interface TicketMessage {
  id: string;
  authorRole: 'customer' | 'staff' | 'system';
  body: string;
  createdAt: IsoDate;
}

export interface SupportTicket extends SupportTicketSummary {
  messages: TicketMessage[];
}

export interface AccountView {
  user: PublicUser;
  entitlement: Entitlement;
  invoices: InvoiceSummary[];
  paymentMethod: PaymentMethodSummary | null;
  tickets: SupportTicketSummary[];
  /** Whether the account may manage a live subscription (feature gated). */
  canManageBilling: boolean;
}

export interface PricingPlanView {
  id: string;
  name: string;
  summary: string;
  status: 'available' | 'experimental' | 'planned';
  /** Sample prices are dev-only and must be flagged as such in the UI. */
  sample: boolean;
  sampleMonthlyCents: number;
  sampleAnnualCents: number;
  sampleCurrency: string;
  features: string[];
  limits: string[];
}

export interface PricingView {
  subscriptionsEnabled: boolean;
  comingSoon: boolean;
  currency: string;
  plans: PricingPlanView[];
}

export interface EarlyAccessRecord {
  email: string;
  createdAt: IsoDate;
  consented: boolean;
  unsubscribed: boolean;
}

export type SupportCategory =
  | 'installation'
  | 'first-project'
  | 'updates'
  | 'troubleshooting'
  | 'activation'
  | 'billing'
  | 'other';

export interface CreateTicketInput {
  email: string;
  category: SupportCategory;
  subject: string;
  description: string;
  os?: string;
  appVersion?: string;
  /** Set when the request comes from a signed-in account. */
  accountId?: string;
}

export interface HelpGuide {
  slug: string;
  title: string;
  category: SupportCategory | 'getting-started';
  summary: string;
  body: string;
  updatedAt: IsoDate;
}

export interface ApiError {
  error: string;
  message: string;
  /** Optional field-level errors for forms. */
  fields?: Record<string, string>;
}

export const SUPPORT_CATEGORIES: SupportCategory[] = [
  'installation',
  'first-project',
  'updates',
  'troubleshooting',
  'activation',
  'billing',
  'other',
];
