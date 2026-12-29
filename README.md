# SZM Forge public information website and customer portal

**Canonical repository** — [Enigmaticzain/szm-forge-website](https://github.com/Enigmaticzain/szm-forge-website) on `main`. Start every website change from current `main` here. Read [the handoff](CONTINUATION.md) before working. The website describes the product. A website update alone does not publish a build or authorize a download.

The international website and customer portal for [SZM Forge](https://github.com/Enigmaticzain/szm_forge).
Planned production domain: `szmforge.com` (configurable via `SZM_PUBLIC_URL`).

Built to the brief in [`SZM-Forge-Website-Prompt.md`](SZM-Forge-Website-Prompt.md): an honest
prototype site — no invented customers, benchmarks, certifications, prices or release dates.
Capabilities are labelled **available / experimental / planned**, sample prices are flagged as
samples, and paid sales stay feature-gated until the legal seller, tax treatment and supported
markets are confirmed.

## Stack

npm-workspaces monorepo, Node ≥ 22.5:

| Workspace | What it is |
|---|---|
| `shared/` (`@szm-forge/shared`) | Product constants, plan fixtures, release types, API contract types, help guides — shared by server and web so both sides agree. |
| `server/` (`@szm-forge/server`) | Express + TypeScript API. SQLite via the built-in `node:sqlite` (no native builds), ordered migrations, bcryptjs password hashing, server-side sessions, rate limiting, email sandbox, Stripe (sandbox) behind an interface. |
| `web/` (`@szm-forge/web`) | React + TypeScript + Vite SPA (react-router). Public site **and** customer portal. Vite proxies `/api` to the server in dev. |

## Quick start

```bash
npm install
cp .env.example .env          # defaults run fully offline/sandboxed
npm run migrate               # apply DB migrations (idempotent)
npm run dev                   # API on :8787 + web on :5173 (concurrently)
```

Open <http://localhost:5173>. In local dev, transactional emails (verification, password reset,
support confirmations) are **captured, not sent**: they are appended to `data/outbox.jsonl`
(`SZM_EMAIL_SANDBOX_PATH`) and also kept in memory for tests. To verify an account locally, open
the link from that file.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Server (tsx watch) + web (Vite) together |
| `npm run migrate` | Apply pending DB migrations and exit |
| `npm run build` | Typecheck + build all workspaces |
| `npm test` | Server API tests (supertest + fake Stripe) and web unit tests |
| `npm run typecheck` / `npm run lint` | Across all workspaces |
| `npm start` | Run the API only (production-style, reads `.env`) |

## Feature gates (never bypassed by the UI)

- `SZM_SUBSCRIPTIONS_ENABLED=false` → `/pricing` shows “Subscriptions coming soon”; checkout
  endpoints return `403 payments_not_enabled`.
- `SZM_PAYMENTS_ENABLED=false` → no Stripe calls at all; with no Stripe keys the service is a
  disabled stub. Even when enabled, entitlement is granted **only** by the verified webhook —
  never from a checkout redirect (the account page polls and shows a pending state until the
  webhook confirms).
- Prices are resolved server-side from Stripe price IDs (`STRIPE_PRICE_*`). The prices in
  `shared/src/plans.ts` are development fixtures, always sent to the client with `sample: true`.

## Journeys implemented

1. **Download** — `/download` renders the owner-approved release manifest (stable + preview,
   per-OS/arch assets, SHA-256, requirements, install/uninstall, notes, known issues) with
   best-effort platform highlighting. No manifest → honest empty state + early-access form.
2. **Pricing** — `/pricing` with monthly/annual toggle, sample badges while gated, and a
   subscribe flow that requires sign-in.
3. **Pay & activate (sandbox)** — `/api/billing/checkout` → Stripe-hosted checkout → return to
   `/account?checkout=success` shows “Confirming your payment…” and polls until the
   `checkout.session.completed` / subscription / invoice webhooks update entitlement, invoices
   and payment-method summary. Billing portal via `/api/billing/portal`.
4. **Account** — profile edit (email change re-verifies), session security (password reset
   invalidates other sessions), invoices, tickets, sign-out everywhere via session destroy.
5. **Help & support** — searchable guides (`/help`, `/help/:slug`), guest or signed-in support
   tickets with email references, customer replies, and a staff admin API
   (`/api/support/admin/*`, requires `role = staff|admin`).
6. **Trust** — skip link, landmarks, labelled forms with inline errors, `aria-live` regions,
   visible focus, `prefers-reduced-motion` support, honest status chips everywhere.

## Docs

- [`docs/setup.md`](docs/setup.md) — detailed local setup, env vars, sandbox email, testing the
  full purchase flow with the fake Stripe service, running tests.
- [`docs/deployment.md`](docs/deployment.md) — owner checklist: domain/TLS, production wiring
  (real email provider, Stripe live keys), publishing a release manifest, and the legal gates
  that must be confirmed before enabling payments. Domain registration, production deployment,
  real emails and live charges are intentionally left to the owner.
- [`docs/release-manifest.example.json`](docs/release-manifest.example.json) — shape of the
  approved-build manifest served at `/api/releases` (example only; not a real build).

## Security notes

- Secrets live only in the server environment; nothing secret is exposed to Vite (`VITE_*` is
  unused for secrets — the client only calls same-origin `/api`).
- Passwords: bcryptjs (cost 10). Email/reset tokens: only SHA-256 hashes stored, single-use,
  expiring (24 h verify / 1 h reset). Recovery responses never reveal whether an account exists.
- Sessions: `httpOnly`, `sameSite=lax`, `Secure` in production, SQLite-backed store.
- Webhooks: signature-verified, idempotent by event id.
- Logs redact secret-looking keys. Rate limiting per route scope + IP.
- The workstation/solver service is never exposed by this site; the API binds to
  `SZM_API_HOST` (default loopback) and only the website API is public.

Keep secrets and customer records out of version control (`.env`, `data/` are git-ignored).
