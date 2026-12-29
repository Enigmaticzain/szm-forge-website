# Deployment & owner checklist

This document lists what the **owner** still needs to do. The codebase deliberately stops at
sandbox-safe defaults: domain registration, production deployment, real email delivery and live
charges are owner actions, gated behind the checks below.

## Before anything public

- [ ] Register the domain (`szmforge.com` planned; `SZM_PUBLIC_URL` must match the real origin).
- [ ] Decide hosting: serve the built web app (`web/dist`) statically and run the API
      (`npm start --workspace @szm-forge/server`, Node ≥ 22.5) behind the same origin so
      `/api` is same-origin (cookies/sessions were designed for this). A reverse proxy should
      terminate TLS and forward `/api` to `SZM_API_HOST:SZM_API_PORT`.
- [ ] Set production env: strong `SZM_SESSION_SECRET`, absolute `SZM_DATABASE_URL` on backed-up
      storage, `SZM_APP_BASE_URL`/`SZM_PUBLIC_URL` to the real origin, `NODE_ENV=production`
      (enables `Secure` session cookies).
- [ ] Run `npm run migrate` once against the production DB and on every schema update.
- [ ] Back up the SQLite file (users, sessions, subscriptions, invoices, tickets live there);
      WAL files (`-wal`, `-shm`) belong with it. Consider scheduled backups + restore drills.

## Email (owner wiring)

The server ships a sandbox mailer only. To send real mail, implement the `Mailer` interface
(`server/src/lib/email.ts`) against your provider (SES, Postmark, Resend, …) and inject it in
`server/src/app.ts`. Required sender setup: verified domain (SPF/DKIM/DMARC), matching
`From` identity. Templates currently in scope: verification, password reset, support
confirmation, staff reply notifications.

## Payments & legal gates (must ALL be confirmed before enabling)

Feature flags stay `false` until a qualified adviser confirms:

- [ ] Legal seller identity and imprint published (footer legal block is a placeholder today).
- [ ] Supported markets/countries and any restrictions.
- [ ] Tax treatment (VAT/GST/sales tax), invoicing requirements, refund policy published.
- [ ] Privacy policy + terms published; consent text for early-access email reviewed.

Then, and only then:

- [ ] Create **live** Stripe products/prices; set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
      `STRIPE_PRICE_HOBBY_MONTHLY|ANNUAL`, `STRIPE_PRICE_STUDIO_MONTHLY|ANNUAL` server-side.
- [ ] Register the production webhook at `https://<domain>/api/webhooks/stripe` for
      `checkout.session.completed`, `customer.subscription.created|updated|deleted`,
      `invoice.paid`.
- [ ] Set `SZM_PAYMENTS_ENABLED=true` and `SZM_SUBSCRIPTIONS_ENABLED=true`.
- [ ] Replace sample plan figures: prices shown to customers come from the provider at
      checkout; remove/adjust the `sample` labelling in `shared/src/plans.ts` only with real,
      adviser-approved figures.
- [ ] Smoke-test one real low-value purchase, cancellation at period end, a failed payment
      (`past_due`), and the billing portal round-trip.

The flow is webhook-driven by design: the account page shows a pending state after checkout and
access changes only when Stripe confirms. Never “fix” this by trusting the redirect.

## Publishing a build

1. Build the desktop app through your normal release process and upload assets to a public,
   approved location (e.g. GitHub Releases on the product repo).
2. Compute SHA-256 for each asset.
3. Write the manifest (shape: `docs/release-manifest.example.json`) and point
   `SZM_RELEASE_MANIFEST_PATH` at it; restart/reload the API.
4. Verify `/download`: stable and preview stay separate, checksums match, install/uninstall
   steps and known issues are accurate. Never link private CI artifacts.

## Support operations

- Staff accounts: `UPDATE users SET role='staff' WHERE email='…';` (or `'admin'`).
- Use `GET /api/support/admin/tickets`, `POST /api/support/admin/tickets/:id/reply`,
  `PATCH /api/support/admin/tickets/:id/status` (`open|pending|resolved|closed`).
- Staff replies are emailed (sandbox until a real mailer is wired).

## Hardening reminders

- Keep the API bound appropriately (`SZM_API_HOST`); only the website API is public — never
  expose the workstation/solver service through this app.
- Rate limits are in-memory per instance (`SZM_RATE_LIMIT_MAX` / `SZM_RATE_LIMIT_WINDOW_MS`);
  put a shared store or edge limits in front if you scale beyond one instance.
- Rotate `SZM_SESSION_SECRET` if leaked (invalidates sessions). Logs already redact
  secret-looking keys; keep it that way.
- Monitor: webhook failures return 500 (Stripe retries), signature failures 400 — alert on
  spikes. Invoice/subscription truth lives in Stripe; this DB mirrors it for the portal UI.
