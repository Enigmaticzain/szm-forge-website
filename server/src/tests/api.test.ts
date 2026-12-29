import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import { createApp } from '../app';
import { configureDb, getDb } from '../db';
import { config as baseConfig, type AppConfig } from '../config';
import { SandboxMailer } from '../lib/email';
import { FakeStripeService } from '../lib/stripe';

interface Harness {
  app: Express;
  cfg: AppConfig;
  mailer: SandboxMailer;
  stripe: FakeStripeService;
  dir: string;
  agent: () => ReturnType<typeof request.agent>;
}

function makeHarness(overrides: Partial<AppConfig> = {}): Harness {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'szm-test-'));
  configureDb(path.join(dir, 'test.db'));
  const cfg: AppConfig = {
    ...baseConfig,
    sessionSecret: 'test-session-secret',
    appBaseUrl: 'http://localhost:5173',
    publicUrl: 'http://localhost:5173',
    emailSandboxPath: path.join(dir, 'outbox.jsonl'),
    databaseUrl: path.join(dir, 'test.db'),
    ...overrides,
  };
  const mailer = new SandboxMailer(cfg.emailSandboxPath);
  const stripe = new FakeStripeService();
  const app = createApp({ cfg, mailer, stripe });
  return { app, cfg, mailer, stripe, dir, agent: () => request.agent(app) };
}

async function signupVerified(h: Harness, email = 'maker@example.com', password = 'correct horse battery') {
  const agent = h.agent();
  const res = await agent.post('/api/auth/signup').send({ email, password, name: 'Maker' });
  expect(res.status).toBe(201);
  const mail = h.mailer.inbox().find((m) => m.to === email && m.subject.includes('Verify'));
  expect(mail).toBeTruthy();
  const token = /token=([A-Za-z0-9_-]+)/.exec(mail?.text ?? '')?.[1];
  expect(token).toBeTruthy();
  const verify = await agent.post('/api/auth/verify-email').send({ token });
  expect(verify.status).toBe(200);
  expect(verify.body.user.emailVerified).toBe(true);
  return { agent, id: verify.body.user.id as string };
}

let h: Harness;
beforeEach(() => {
  h = makeHarness();
});

describe('public endpoints', () => {
  it('reports health with feature gates', async () => {
    const res = await request(h.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, paymentsEnabled: false, subscriptionsEnabled: false });
  });

  it('returns honest empty releases with early access open', async () => {
    const res = await request(h.app).get('/api/releases');
    expect(res.status).toBe(200);
    expect(res.body.available).toBe(false);
    expect(res.body.sourceError).toBe(false);
    expect(res.body.earlyAccessOpen).toBe(true);
  });

  it('flags sample pricing and coming-soon by default', async () => {
    const res = await request(h.app).get('/api/pricing');
    expect(res.status).toBe(200);
    expect(res.body.comingSoon).toBe(true);
    expect(res.body.plans).toHaveLength(3);
    expect(res.body.plans.every((p: { sample: boolean }) => p.sample)).toBe(true);
  });
});

describe('auth', () => {
  it('rejects weak passwords with validation errors', async () => {
    const res = await h.agent().post('/api/auth/signup').send({ email: 'a@b.com', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('validation_error');
  });

  it('signs up, emails a verification link and verifies', async () => {
    const { agent } = await signupVerified(h);
    const me = await agent.get('/api/auth/me');
    expect(me.body.authenticated).toBe(true);
    expect(me.body.user.emailVerified).toBe(true);
  });

  it('rejects duplicate signup and bad sign-in generically', async () => {
    await signupVerified(h);
    const dup = await h.agent().post('/api/auth/signup').send({ email: 'maker@example.com', password: 'correct horse battery' });
    expect(dup.status).toBe(409);
    const bad = await h.agent().post('/api/auth/signin').send({ email: 'maker@example.com', password: 'wrong password here' });
    expect(bad.status).toBe(401);
    expect(bad.body.message).toMatch(/incorrect/i);
  });

  it('runs the recovery flow without enumerating accounts', async () => {
    await signupVerified(h);
    const unknown = await h.agent().post('/api/auth/recover/request').send({ email: 'nobody@example.com' });
    expect(unknown.status).toBe(200);
    const known = await h.agent().post('/api/auth/recover/request').send({ email: 'maker@example.com' });
    expect(known.status).toBe(200);
    const mail = h.mailer.inbox().filter((m) => m.subject.includes('Reset')).at(-1);
    const token = /token=([A-Za-z0-9_-]+)/.exec(mail?.text ?? '')?.[1];
    expect(token).toBeTruthy();
    const reset = await h.agent().post('/api/auth/recover/reset').send({ token, password: 'a brand new password' });
    expect(reset.status).toBe(200);
    const oldSignin = await h.agent().post('/api/auth/signin').send({ email: 'maker@example.com', password: 'correct horse battery' });
    expect(oldSignin.status).toBe(401);
    const newSignin = await h.agent().post('/api/auth/signin').send({ email: 'maker@example.com', password: 'a brand new password' });
    expect(newSignin.status).toBe(200);
  });

  it('protects account endpoints', async () => {
    const res = await request(h.app).get('/api/account');
    expect(res.status).toBe(401);
  });
});

describe('early access', () => {
  it('subscribes idempotently and unsubscribes by token', async () => {
    const first = await h.agent().post('/api/early-access').send({ email: 'Fan@Example.com', consented: true });
    expect(first.status).toBe(201);
    const second = await h.agent().post('/api/early-access').send({ email: 'fan@example.com', consented: true });
    expect(second.status).toBe(200);
    const row = getDb().prepare('SELECT token FROM early_access WHERE email = ?').get('fan@example.com') as unknown as { token: string };
    const unsub = await h.agent().post('/api/early-access/unsubscribe').send({ token: row.token });
    expect(unsub.status).toBe(200);
    const after = getDb().prepare('SELECT unsubscribed FROM early_access WHERE email = ?').get('fan@example.com') as unknown as { unsubscribed: number };
    expect(after.unsubscribed).toBe(1);
  });
});

describe('support', () => {
  it('creates a guest ticket and emails a reference', async () => {
    const res = await h.agent().post('/api/support/tickets').send({
      email: 'guest@example.com',
      category: 'installation',
      subject: 'Installer will not open',
      description: 'The installer closes immediately after launch.',
      os: 'Windows 11',
    });
    expect(res.status).toBe(201);
    expect(res.body.number).toMatch(/^SZMF-[0-9A-F]{8}$/);
    expect(res.body.isGuest).toBe(true);
    const mail = h.mailer.inbox().find((m) => m.subject.includes('received'));
    expect(mail?.to).toBe('guest@example.com');
  });

  it('links signed-in tickets, supports replies and staff handling', async () => {
    const { agent } = await signupVerified(h);
    const created = await agent.post('/api/support/tickets').send({
      email: 'maker@example.com',
      category: 'activation',
      subject: 'How does activation work?',
      description: 'Where do I activate my plan in the desktop app?',
    });
    expect(created.status).toBe(201);
    const ticketId = created.body.id as string;
    expect(created.body.isGuest).toBe(false);

    const reply = await agent.post(`/api/support/tickets/${ticketId}/messages`).send({ body: 'Adding details: using the latest preview build.' });
    expect(reply.status).toBe(200);
    expect(reply.body.messages).toHaveLength(2);

    // Promote a second account to staff directly in the DB (test-only shortcut).
    const staffSignup = await h.agent().post('/api/auth/signup').send({ email: 'staff@example.com', password: 'correct horse battery' });
    const staffId = staffSignup.body.user.id as string;
    getDb().prepare("UPDATE users SET role = 'staff' WHERE id = ?").run(staffId);
    const staff = h.agent();
    await staff.post('/api/auth/signin').send({ email: 'staff@example.com', password: 'correct horse battery' });

    const list = await staff.get('/api/support/admin/tickets');
    expect(list.status).toBe(200);
    expect(list.body.tickets.some((t: { id: string }) => t.id === ticketId)).toBe(true);

    const staffReply = await staff.post(`/api/support/admin/tickets/${ticketId}/reply`).send({ body: 'Activation happens automatically after payment confirmation.' });
    expect(staffReply.status).toBe(200);
    const status = await staff.patch(`/api/support/admin/tickets/${ticketId}/status`).send({ status: 'resolved' });
    expect(status.body.status).toBe('resolved');

    const seen = await agent.get(`/api/support/tickets/${ticketId}`);
    expect(seen.body.messages.some((m: { body: string }) => m.body.includes('Activation happens'))).toBe(true);
  });
});

describe('billing gates + sandbox checkout/webhooks', () => {
  it('blocks checkout while payments are disabled', async () => {
    const { agent } = await signupVerified(h);
    const res = await agent.post('/api/billing/checkout').send({ planId: 'studio', period: 'monthly' });
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('payments_not_enabled');
  });

  it('never grants access from checkout creation or redirect — only the webhook does', async () => {
    h = makeHarness({ paymentsEnabled: true, subscriptionsEnabled: true });
    const { agent, id } = await signupVerified(h);

    const planned = await agent.post('/api/billing/checkout').send({ planId: 'team', period: 'monthly' });
    expect(planned.status).toBe(400);

    const checkout = await agent.post('/api/billing/checkout').send({ planId: 'studio', period: 'monthly' });
    expect(checkout.status).toBe(200);
    expect(checkout.body.url).toContain('checkout.example');
    expect(h.stripe.checkouts).toHaveLength(1);

    // Redirect back would land on ?checkout=success — entitlement must still be none.
    let account = await agent.get('/api/account');
    expect(account.body.entitlement.planId).toBeNull();

    const event = {
      id: 'evt_test_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_1',
          object: 'checkout.session',
          customer: 'cus_test_1',
          subscription: { id: 'sub_test_1', current_period_end: 1893456000 },
          metadata: { userId: id, planId: 'studio', period: 'monthly' },
        },
      },
    };
    const hook = await h.agent().post('/api/webhooks/stripe').set('Content-Type', 'application/json').send(JSON.stringify(event));
    expect(hook.status).toBe(200);
    expect(hook.body.received).toBe(true);

    account = await agent.get('/api/account');
    expect(account.body.entitlement.planId).toBe('studio');
    expect(account.body.entitlement.status).toBe('active');
    expect(account.body.canManageBilling).toBe(true);

    // Duplicate delivery is idempotent.
    const dup = await h.agent().post('/api/webhooks/stripe').set('Content-Type', 'application/json').send(JSON.stringify(event));
    expect(dup.body.duplicate).toBe(true);

    // Invoice payment creates the invoice + payment method summary.
    const invoiceEvent = {
      id: 'evt_test_2',
      type: 'invoice.paid',
      data: {
        object: {
          id: 'in_test_1',
          customer: 'cus_test_1',
          number: 'SZMF-1001',
          amount_paid: 2900,
          currency: 'usd',
          total_tax_amounts: [{ amount: 0 }],
          hosted_invoice_url: 'https://billing.example/invoice/in_test_1',
          payment_method_details: { card: { brand: 'visa', last4: '4242', exp_month: 12, exp_year: 2030 } },
        },
      },
    };
    await h.agent().post('/api/webhooks/stripe').set('Content-Type', 'application/json').send(JSON.stringify(invoiceEvent));
    account = await agent.get('/api/account');
    expect(account.body.invoices).toHaveLength(1);
    expect(account.body.invoices[0]).toMatchObject({ number: 'SZMF-1001', amountCents: 2900, status: 'paid' });
    expect(account.body.paymentMethod).toMatchObject({ brand: 'visa', last4: '4242' });

    // Subscription update to past_due is reflected honestly.
    const subEvent = {
      id: 'evt_test_3',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_test_1',
          customer: 'cus_test_1',
          status: 'past_due',
          cancel_at_period_end: false,
          current_period_end: 1893456000,
          metadata: { planId: 'studio' },
          items: { data: [{ price: { id: 'price_studio_monthly' } }] },
        },
      },
    };
    await h.agent().post('/api/webhooks/stripe').set('Content-Type', 'application/json').send(JSON.stringify(subEvent));
    account = await agent.get('/api/account');
    expect(account.body.entitlement.status).toBe('past_due');

    // Billing portal works for a paying customer.
    const portal = await agent.post('/api/billing/portal').send({});
    expect(portal.status).toBe(200);
    expect(portal.body.url).toContain('billing.example');
  });
});
