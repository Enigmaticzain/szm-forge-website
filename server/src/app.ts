import express, { type Express } from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { config as defaultConfig, type AppConfig } from './config';
import { getDb } from './db';
import { SqliteSessionStore } from './lib/sessionStore';
import { SandboxMailer, type Mailer } from './lib/email';
import { createStripeService, type StripeService } from './lib/stripe';
import { attachUser } from './middleware/auth';
import { errorHandler, notFound } from './middleware/error';
import { rateLimiter } from './lib/rateLimit';
import { publicRouter } from './routes/public';
import { authRouter } from './routes/auth';
import { accountRouter } from './routes/account';
import { earlyAccessRouter } from './routes/earlyAccess';
import { supportRouter } from './routes/support';
import { billingRouter } from './routes/billing';

export interface AppDeps {
  cfg?: AppConfig;
  stripe?: StripeService;
  mailer?: Mailer;
}

export function createApp(deps: AppDeps = {}): Express {
  const cfg = deps.cfg ?? defaultConfig;
  const mailer = deps.mailer ?? new SandboxMailer(cfg.emailSandboxPath);
  const stripe = deps.stripe ?? createStripeService(cfg);

  // Ensure the database + migrations exist before serving.
  getDb();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Basic security headers for API responses.
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Stripe webhooks need the raw body for signature verification.
  app.use('/api/webhooks', express.raw({ type: 'application/json', limit: '1mb' }));

  const origins = Array.from(new Set([cfg.appBaseUrl, cfg.publicUrl, cfg.apiBaseUrl]));
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || origins.includes(origin)) cb(null, true);
        else cb(null, false);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use(
    session({
      name: 'szm.sid',
      secret: cfg.sessionSecret,
      store: new SqliteSessionStore(),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      },
    }),
  );
  app.use(attachUser);

  const globalLimiter = rateLimiter({ scope: 'global', windowMs: cfg.rateLimit.windowMs, max: cfg.rateLimit.max * 4 });
  app.use('/api', globalLimiter);

  app.use('/api', publicRouter(cfg));
  app.use('/api/auth', authRouter(cfg, mailer));
  app.use('/api/account', accountRouter(cfg, mailer));
  app.use('/api/early-access', earlyAccessRouter());
  app.use('/api/support', supportRouter(mailer));
  app.use('/api', billingRouter(cfg, stripe));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
