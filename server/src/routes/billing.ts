import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import type { AppConfig } from '../config';
import { getDb } from '../db';
import { log } from '../lib/log';
import type { StripeService } from '../lib/stripe';
import { requireAuth, currentUser } from '../middleware/auth';
import { planChangeSchema } from '../lib/validation';
import { getPlanFixture, type SubscriptionStatus } from '@shared';

function billingEnabled(cfg: AppConfig): boolean {
  return cfg.paymentsEnabled && cfg.subscriptionsEnabled;
}

function notEnabled(res: Response): void {
  res.status(403).json({
    error: 'payments_not_enabled',
    message: 'Subscriptions are coming soon. Checkout is not open yet — join early access to be notified.',
  });
}

function findUserByCustomerId(customerId: string) {
  return getDb().prepare('SELECT * FROM users WHERE stripe_customer_id = ?').get(customerId) as
    | { id: string }
    | undefined;
}

function unixToIso(v: unknown): string | null {
  if (typeof v === 'number') return new Date(v * 1000).toISOString();
  if (typeof v === 'string' && /^\d+$/.test(v)) return new Date(Number(v) * 1000).toISOString();
  return null;
}

function mapStatus(raw: string): SubscriptionStatus {
  switch (raw) {
    case 'active':
      return 'active';
    case 'trialing':
      return 'trialing';
    case 'past_due':
      return 'past_due';
    case 'canceled':
      return 'canceled';
    default:
      return 'incomplete';
  }
}

interface SubFields {
  status: SubscriptionStatus;
  planId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

function upsertSubscription(userId: string, stripeSubId: string | null, f: SubFields): void {
  const now = new Date().toISOString();
  const existing = stripeSubId
    ? (getDb().prepare('SELECT id FROM subscriptions WHERE stripe_subscription_id = ?').get(stripeSubId) as
        | { id: string }
        | undefined)
    : undefined;
  if (existing) {
    getDb()
      .prepare(
        'UPDATE subscriptions SET status = ?, plan_id = COALESCE(?, plan_id), current_period_end = COALESCE(?, current_period_end), cancel_at_period_end = ? WHERE id = ?',
      )
      .run(f.status, f.planId, f.currentPeriodEnd, f.cancelAtPeriodEnd ? 1 : 0, existing.id);
    return;
  }
  const byUser = getDb().prepare('SELECT id FROM subscriptions WHERE user_id = ?').get(userId) as
    | { id: string }
    | undefined;
  if (byUser) {
    getDb()
      .prepare(
        'UPDATE subscriptions SET status = ?, plan_id = COALESCE(?, plan_id), stripe_subscription_id = COALESCE(?, stripe_subscription_id), current_period_end = ?, cancel_at_period_end = ?, updated_at = ? WHERE id = ?',
      )
      .run(f.status, f.planId, stripeSubId, f.currentPeriodEnd, f.cancelAtPeriodEnd ? 1 : 0, now, byUser.id);
    return;
  }
  getDb()
    .prepare(
      'INSERT INTO subscriptions (id, user_id, status, plan_id, stripe_subscription_id, current_period_end, cancel_at_period_end, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(crypto.randomUUID(), userId, f.status, f.planId, stripeSubId, f.currentPeriodEnd, f.cancelAtPeriodEnd ? 1 : 0, now, now);
}

type AnyObj = Record<string, unknown>;

function idOf(v: unknown): string | null {
  if (typeof v === 'string') return v;
  if (v && typeof v === 'object' && typeof (v as AnyObj).id === 'string') return (v as AnyObj).id as string;
  return null;
}

function planFromPriceId(cfg: AppConfig, priceId: string | null): string | null {
  if (!priceId) return null;
  for (const [key, value] of Object.entries(cfg.stripe.priceIds)) {
    if (value && value === priceId) return key.split(':')[0];
  }
  // Fake/test price ids look like price_studio_monthly.
  const m = /^price_(hobby|studio|team)_(monthly|annual)$/.exec(priceId);
  return m ? m[1] : null;
}

export function billingRouter(cfg: AppConfig, stripe: StripeService): Router {
  const r = Router();

  r.post('/billing/checkout', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = currentUser(req);
      if (!user) {
        res.status(401).json({ error: 'unauthorized', message: 'Please sign in.' });
        return;
      }
      const input = planChangeSchema.parse(req.body);
      const plan = getPlanFixture(input.planId);
      if (!plan) {
        res.status(400).json({ error: 'unknown_plan', message: 'Unknown plan.' });
        return;
      }
      if (plan.status === 'planned') {
        res.status(400).json({ error: 'plan_not_available', message: `${plan.name} is planned and cannot be purchased yet.` });
        return;
      }
      if (!billingEnabled(cfg)) {
        notEnabled(res);
        return;
      }
      const priceId = stripe.resolvePriceId(input.planId, input.period);
      if (!priceId) {
        res.status(503).json({ error: 'pricing_not_configured', message: 'Paid plans are not configured yet. Please check back soon.' });
        return;
      }
      let customerId = user.stripe_customer_id ?? undefined;
      if (!customerId) {
        customerId = await stripe.createCustomer(user.email, user.id);
        getDb().prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?').run(customerId, user.id);
      }
      const result = await stripe.createCheckout({
        planId: input.planId,
        period: input.period,
        customerId,
        userId: user.id,
        email: user.email,
        successUrl: `${cfg.appBaseUrl}/account?checkout=success`,
        cancelUrl: `${cfg.appBaseUrl}/pricing?checkout=cancelled`,
      });
      // NOTE: no entitlement is granted here. Access changes only when the
      // payment provider confirms via webhook (see /webhooks/stripe).
      res.json({ url: result.url, sessionId: result.sessionId });
    } catch (err) {
      next(err);
    }
  });

  r.post('/billing/portal', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = currentUser(req);
      if (!user) {
        res.status(401).json({ error: 'unauthorized', message: 'Please sign in.' });
        return;
      }
      if (!billingEnabled(cfg)) {
        notEnabled(res);
        return;
      }
      if (!user.stripe_customer_id) {
        res.status(400).json({ error: 'no_billing_profile', message: 'No billing profile yet. Start a subscription first.' });
        return;
      }
      const portal = await stripe.createPortal(user.stripe_customer_id, `${cfg.appBaseUrl}/account`);
      res.json({ url: portal.url });
    } catch (err) {
      next(err);
    }
  });

  r.post('/webhooks/stripe', async (req: Request, res: Response) => {
    const signature = req.header('stripe-signature') ?? '';
    let event;
    try {
      event = await stripe.constructEvent(req.body as Buffer, signature);
    } catch (err) {
      log.warn('stripe webhook signature verification failed', { error: (err as Error).message });
      res.status(400).json({ error: 'invalid_signature', message: 'Webhook signature verification failed.' });
      return;
    }
    const already = getDb().prepare('SELECT id FROM webhook_events WHERE id = ?').get(event.id);
    if (already) {
      res.json({ received: true, duplicate: true });
      return;
    }
    try {
      const obj = ((event.data as AnyObj)?.object ?? {}) as AnyObj;
      const metadata = (obj.metadata ?? {}) as AnyObj;

      if (event.type === 'checkout.session.completed') {
        const userId = typeof metadata.userId === 'string' ? metadata.userId : null;
        const planId = typeof metadata.planId === 'string' ? metadata.planId : null;
        const subId = idOf(obj.subscription);
        const customerId = idOf(obj.customer);
        const user =
          (userId ? getDb().prepare('SELECT id FROM users WHERE id = ?').get(userId) as { id: string } | undefined : undefined) ??
          (customerId ? findUserByCustomerId(customerId) : undefined);
        if (user) {
          if (customerId) {
            getDb().prepare('UPDATE users SET stripe_customer_id = COALESCE(stripe_customer_id, ?) WHERE id = ?').run(customerId, user.id);
          }
          const subObj = obj.subscription && typeof obj.subscription === 'object' ? (obj.subscription as AnyObj) : null;
          upsertSubscription(user.id, subId, {
            status: 'active',
            planId,
            currentPeriodEnd: subObj ? unixToIso(subObj.current_period_end) : null,
            cancelAtPeriodEnd: false,
          });
        }
      } else if (
        event.type === 'customer.subscription.created' ||
        event.type === 'customer.subscription.updated' ||
        event.type === 'customer.subscription.deleted'
      ) {
        const customerId = idOf(obj.customer);
        const user = customerId ? findUserByCustomerId(customerId) : undefined;
        if (user) {
          const items = ((obj.items as AnyObj)?.data as AnyObj[] | undefined) ?? [];
          const priceId = idOf((items[0]?.price as AnyObj | undefined)?.id ?? items[0]?.price);
          const planId =
            (typeof metadata.planId === 'string' ? metadata.planId : null) ??
            planFromPriceId(cfg, priceId);
          upsertSubscription(user.id, idOf(obj.id), {
            status: event.type === 'customer.subscription.deleted' ? 'canceled' : mapStatus(String(obj.status ?? 'incomplete')),
            planId,
            currentPeriodEnd:
              unixToIso(obj.current_period_end) ?? unixToIso(items[0]?.current_period_end),
            cancelAtPeriodEnd: obj.cancel_at_period_end === true,
          });
        }
      } else if (event.type === 'invoice.paid') {
        const customerId = idOf(obj.customer);
        const user = customerId ? findUserByCustomerId(customerId) : undefined;
        if (user) {
          const providerId = idOf(obj.id);
          const dup = providerId
            ? getDb().prepare('SELECT id FROM invoices WHERE provider_invoice_id = ?').get(providerId)
            : undefined;
          if (!dup) {
            const taxAmounts = (obj.total_tax_amounts as AnyObj[] | undefined) ?? [];
            const tax = taxAmounts.reduce((s, t) => s + (typeof t.amount === 'number' ? t.amount : 0), 0);
            getDb()
              .prepare(
                'INSERT INTO invoices (id, user_id, provider_invoice_id, number, amount_cents, currency, tax_cents, status, url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, \'paid\', ?, ?)',
              )
              .run(
                crypto.randomUUID(),
                user.id,
                providerId,
                typeof obj.number === 'string' ? obj.number : providerId ?? 'INV',
                typeof obj.amount_paid === 'number' ? obj.amount_paid : typeof obj.total === 'number' ? obj.total : 0,
                typeof obj.currency === 'string' ? obj.currency.toUpperCase() : 'USD',
                tax,
                typeof obj.hosted_invoice_url === 'string' ? obj.hosted_invoice_url : null,
                new Date().toISOString(),
              );
          }
          const card = ((obj.payment_method_details as AnyObj | undefined)?.card ?? undefined) as AnyObj | undefined;
          if (card) {
            getDb()
              .prepare('INSERT INTO payment_methods (id, user_id, brand, last4, exp_month, exp_year, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
              .run(
                crypto.randomUUID(),
                user.id,
                typeof card.brand === 'string' ? card.brand : null,
                typeof card.last4 === 'string' ? card.last4 : null,
                typeof card.exp_month === 'number' ? card.exp_month : null,
                typeof card.exp_year === 'number' ? card.exp_year : null,
                new Date().toISOString(),
              );
          }
        }
      }
      getDb().prepare('INSERT INTO webhook_events (id, type, processed_at) VALUES (?, ?, ?)').run(event.id, event.type, new Date().toISOString());
      res.json({ received: true });
    } catch (err) {
      log.error('stripe webhook processing failed', { error: (err as Error).message, type: event.type });
      res.status(500).json({ error: 'processing_failed', message: 'Webhook processing failed.' });
    }
  });

  return r;
}
