import { getDb } from '../db';
import { config } from '../config';
import { getPlanFixture } from '@shared';
import type {
  AccountView,
  Entitlement,
  InvoiceSummary,
  PaymentMethodSummary,
  SupportTicketSummary,
  SubscriptionStatus,
} from '@shared';
import { rowToPublic, type UserRow } from './users';

const INACTIVE: SubscriptionStatus[] = ['none', 'canceled', 'incomplete'];

interface SubscriptionRow {
  plan_id: string | null;
  status: SubscriptionStatus;
  current_period_end: string | null;
  cancel_at_period_end: number;
}

export function getSubscriptionRow(userId: string): SubscriptionRow | undefined {
  return getDb()
    .prepare('SELECT plan_id, status, current_period_end, cancel_at_period_end FROM subscriptions WHERE user_id = ?')
    .get(userId) as SubscriptionRow | undefined;
}

export function getEntitlement(userId: string): Entitlement {
  const sub = getSubscriptionRow(userId);
  if (!sub || INACTIVE.includes(sub.status)) {
    return {
      planId: null,
      status: 'none',
      features: [],
      accessEndsAt: null,
      nextChargeAt: null,
    };
  }
  const plan = sub.plan_id ? getPlanFixture(sub.plan_id) : undefined;
  const features = plan ? plan.features : [];
  const periodEnd = sub.current_period_end ?? null;
  const canceling = sub.cancel_at_period_end === 1;
  return {
    planId: sub.plan_id ?? null,
    status: sub.status,
    features,
    accessEndsAt: periodEnd,
    // A cancelling subscription has no future charge; an active one charges at period end.
    nextChargeAt: canceling ? null : periodEnd,
  };
}

function toInvoiceSummary(row: {
  id: string;
  number: string;
  amount_cents: number;
  currency: string;
  tax_cents: number;
  status: string;
  url: string | null;
  created_at: string;
}): InvoiceSummary {
  return {
    id: row.id,
    number: row.number,
    date: row.created_at,
    amountCents: row.amount_cents,
    currency: row.currency,
    taxCents: row.tax_cents,
    status: row.status as InvoiceSummary['status'],
    url: row.url,
  };
}

export function getInvoices(userId: string): InvoiceSummary[] {
  const rows = getDb()
    .prepare(
      'SELECT id, number, amount_cents, currency, tax_cents, status, url, created_at FROM invoices WHERE user_id = ? ORDER BY created_at DESC',
    )
    .all(userId) as Parameters<typeof toInvoiceSummary>[0][];
  return rows.map(toInvoiceSummary);
}

export function getPaymentMethod(userId: string): PaymentMethodSummary | null {
  const row = getDb()
    .prepare(
      'SELECT brand, last4, exp_month, exp_year FROM payment_methods WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
    )
    .get(userId) as
    | { brand: string | null; last4: string | null; exp_month: number | null; exp_year: number | null }
    | undefined;
  if (!row) return null;
  return {
    brand: row.brand,
    last4: row.last4,
    expMonth: row.exp_month,
    expYear: row.exp_year,
  };
}

export function getTicketSummaries(userId: string): SupportTicketSummary[] {
  const rows = getDb()
    .prepare(
      'SELECT id, number, subject, category, status, created_at, is_guest FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC',
    )
    .all(userId) as {
    id: string;
    number: string;
    subject: string;
    category: string;
    status: string;
    created_at: string;
    is_guest: number;
  }[];
  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    subject: r.subject,
    category: r.category,
    status: r.status as SupportTicketSummary['status'],
    createdAt: r.created_at,
    isGuest: r.is_guest === 1,
  }));
}

export function getAccountView(
  user: UserRow,
  cfg: typeof config = config,
): AccountView {
  return {
    user: rowToPublic(user),
    entitlement: getEntitlement(user.id),
    invoices: getInvoices(user.id),
    paymentMethod: getPaymentMethod(user.id),
    tickets: getTicketSummaries(user.id),
    canManageBilling: cfg.paymentsEnabled && cfg.subscriptionsEnabled,
  };
}
