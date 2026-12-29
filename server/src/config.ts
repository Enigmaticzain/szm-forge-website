import path from 'node:path';

export interface StripeConfig {
  secretKey?: string;
  webhookSecret?: string;
  /** Server-side only. Never exposed to the client. */
  priceIds: Record<string, string>;
}

export interface AppConfig {
  publicUrl: string;
  apiHost: string;
  apiPort: number;
  apiBaseUrl: string;
  sessionSecret: string;
  databaseUrl: string;
  emailSandboxPath: string;
  paymentsEnabled: boolean;
  subscriptionsEnabled: boolean;
  stripe: StripeConfig;
  rateLimit: { max: number; windowMs: number };
  appBaseUrl: string;
}

function str(name: string, fallback: string): string {
  const v = process.env[name];
  return v && v.length > 0 ? v : fallback;
}

function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (!v) return fallback;
  return v.toLowerCase() === 'true' || v === '1';
}

function int(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function loadConfig(): AppConfig {
  const databaseUrl = str('SZM_DATABASE_URL', './data/szm-forge.db');
  const emailSandboxPath = str('SZM_EMAIL_SANDBOX_PATH', './data/outbox.jsonl');

  return {
    publicUrl: str('SZM_PUBLIC_URL', 'http://localhost:5173'),
    apiHost: str('SZM_API_HOST', '127.0.0.1'),
    apiPort: int('SZM_API_PORT', 8787),
    apiBaseUrl: str('SZM_API_BASE_URL', 'http://localhost:8787'),
    // A session secret is mandatory in production; dev default keeps local
    // runs working without a .env. Tests always override this.
    sessionSecret: str(
      'SZM_SESSION_SECRET',
      'dev-only-insecure-secret-change-me',
    ),
    databaseUrl: path.isAbsolute(databaseUrl)
      ? databaseUrl
      : path.resolve(process.cwd(), databaseUrl),
    emailSandboxPath: path.isAbsolute(emailSandboxPath)
      ? emailSandboxPath
      : path.resolve(process.cwd(), emailSandboxPath),
    paymentsEnabled: bool('SZM_PAYMENTS_ENABLED', false),
    subscriptionsEnabled: bool('SZM_SUBSCRIPTIONS_ENABLED', false),
    stripe: {
      secretKey: process.env.STRIPE_SECRET_KEY || undefined,
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || undefined,
      priceIds: {
        'hobby:monthly': process.env.STRIPE_PRICE_HOBBY_MONTHLY || '',
        'hobby:annual': process.env.STRIPE_PRICE_HOBBY_ANNUAL || '',
        'studio:monthly': process.env.STRIPE_PRICE_STUDIO_MONTHLY || '',
        'studio:annual': process.env.STRIPE_PRICE_STUDIO_ANNUAL || '',
      },
    },
    rateLimit: {
      max: int('SZM_RATE_LIMIT_MAX', 120),
      windowMs: int('SZM_RATE_LIMIT_WINDOW_MS', 60_000),
    },
    appBaseUrl: str('SZM_APP_BASE_URL', 'http://localhost:5173'),
  };
}

export const config = loadConfig();
