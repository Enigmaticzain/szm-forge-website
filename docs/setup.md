# Local setup & sandbox flows

## Prerequisites

- Node.js ≥ 22.5 (uses the built-in `node:sqlite`; no native compilation)
- npm (workspaces)

## 1. Install & configure

```bash
npm install
cp .env.example .env
```

Important variables (see `.env.example` for the full list):

| Variable | Default | Purpose |
|---|---|---|
| `SZM_PUBLIC_URL` / `SZM_APP_BASE_URL` | `http://localhost:5173` | Site origin used in email links and checkout redirects |
| `SZM_API_HOST` / `SZM_API_PORT` | `127.0.0.1` / `8787` | API bind (Vite proxies `/api` here in dev) |
| `SZM_SESSION_SECRET` | dev placeholder | **Change for anything real**: `openssl rand -hex 32` |
| `SZM_DATABASE_URL` | `./data/szm-forge.db` | SQLite file; directories are created automatically |
| `SZM_EMAIL_SANDBOX_PATH` | `./data/outbox.jsonl` | Where sandbox mail is captured |
| `SZM_PAYMENTS_ENABLED` / `SZM_SUBSCRIPTIONS_ENABLED` | `false` | Feature gates (see below) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*` | empty | Sandbox Stripe keys (optional locally) |
| `SZM_RELEASE_MANIFEST_PATH` | unset | Path to the approved release manifest JSON |

## 2. Migrate & run

```bash
npm run migrate   # creates the SQLite DB + tables; safe to re-run
npm run dev       # API :8787, web :5173
```

Visit <http://localhost:5173>. The API health check is
`curl http://127.0.0.1:8787/api/health`.

## 3. Email sandbox

No real mail is sent in development or tests. Every message is appended as one JSON object per
line to `SZM_EMAIL_SANDBOX_PATH` (default `data/outbox.jsonl`):

```bash
tail -f data/outbox.jsonl
```

Verification and password-reset links in those messages work against the local site (the app
base URL comes from `SZM_APP_BASE_URL`). The owner wires a real transactional provider for
production — see `docs/deployment.md`.

## 4. Try the full account flow

1. `/signup` → check `data/outbox.jsonl` for the verification link → verify.
2. `/account` → edit name/email (email change sends a fresh verification).
3. `/support` → open a ticket (guest or signed in) → confirmation lands in the outbox.
4. `/account` → your ticket is listed; open it to reply.
5. Staff handling: promote a user in SQLite (`UPDATE users SET role='staff' WHERE email='…';`),
   then use `GET /api/support/admin/tickets`, `POST …/:id/reply`, `PATCH …/:id/status`.

## 5. Sandbox payments

Payments are **off** by default. Two layers gate them:

- `SZM_SUBSCRIPTIONS_ENABLED=false` → pricing shows “coming soon”, checkout returns 403.
- `SZM_PAYMENTS_ENABLED=false` or missing Stripe keys → the payment service is disabled.

For a local end-to-end rehearsal **without real Stripe**, the API test-suite injects an
in-memory fake (`FakeStripeService`) and asserts the golden rule: creating a checkout (i.e. the
redirect) grants nothing; only the verified webhook changes entitlement. Run it:

```bash
npm run test --workspace @szm-forge/server
```

To rehearse with real Stripe *test mode*: create test products/prices, put the test keys and
price IDs in `.env`, set both gates to `true`, point a webhook endpoint at
`https://<your-tunnel>/api/webhooks/stripe` for events
`checkout.session.completed`, `customer.subscription.created|updated|deleted`, `invoice.paid`,
then subscribe from `/pricing`. The account page will sit in “Confirming your payment…”
until the webhook lands — exactly as in production.

## 6. Release manifest

`GET /api/releases` serves `SZM_RELEASE_MANIFEST_PATH` (JSON). With no manifest or an empty
one, `/download` honestly shows “No approved build is published yet” plus the early-access
form. Use `docs/release-manifest.example.json` as the shape; assets must be owner-approved
public URLs with real SHA-256 checksums.

## 7. Tests & checks

```bash
npm test            # server API (13 tests) + web unit tests (9 tests)
npm run typecheck   # all workspaces
npm run lint        # eslint, server + web
npm run build       # typecheck + production web build
```

Server tests spin up isolated temp databases per test and a fresh app instance — no leftover
state between runs.
