import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import type { AppConfig } from '../config';
import { getDb } from '../db';
import { hashPassword, verifyPassword } from '../lib/crypto';
import type { Mailer } from '../lib/email';
import { issueToken, consumeToken } from '../lib/tokens';
import { findUserByEmail, findUserById, rowToPublic } from '../lib/users';
import { currentUser } from '../middleware/auth';
import {
  signupSchema,
  signinSchema,
  recoverRequestSchema,
  recoverResetSchema,
} from '../lib/validation';
import { rateLimiter } from '../lib/rateLimit';
import type { AuthState } from '@shared';

function authState(req: Request): AuthState {
  const user = currentUser(req);
  if (!user) return { authenticated: false };
  return { authenticated: true, user: rowToPublic(user) };
}

export function authRouter(cfg: AppConfig, mailer: Mailer): Router {
  const r = Router();
  const authLimiter = rateLimiter({ scope: 'auth', windowMs: cfg.rateLimit.windowMs, max: cfg.rateLimit.max });
  const signupLimiter = rateLimiter({ scope: 'signup', windowMs: 60_000, max: 10 });

  r.get('/me', (req, res) => {
    res.json(authState(req));
  });

  r.post('/signup', signupLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = signupSchema.parse(req.body);
      const existing = findUserByEmail(input.email);
      if (existing) {
        res.status(409).json({
          error: 'account_exists',
          message: 'An account with this email already exists. Please sign in instead.',
        });
        return;
      }
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const passwordHash = await hashPassword(input.password);
      getDb()
        .prepare(
          'INSERT INTO users (id, email, password_hash, name, email_verified, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?)',
        )
        .run(id, input.email, passwordHash, input.name ?? null, now, now);
      req.session.userId = id;
      await issueToken(mailer, cfg.appBaseUrl, id, input.email, 'verify');
      const user = findUserById(id);
      res.status(201).json({ authenticated: true, user: user ? rowToPublic(user) : undefined } satisfies AuthState);
    } catch (err) {
      next(err);
    }
  });

  r.post('/signin', authLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = signinSchema.parse(req.body);
      const user = findUserByEmail(input.email);
      // Generic message either way — do not reveal which part was wrong.
      if (!user || !user.password_hash || !(await verifyPassword(input.password, user.password_hash))) {
        res.status(401).json({ error: 'invalid_credentials', message: 'Email or password is incorrect.' });
        return;
      }
      req.session.userId = user.id;
      res.json({ authenticated: true, user: rowToPublic(user) } satisfies AuthState);
    } catch (err) {
      next(err);
    }
  });

  r.post('/signout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('szm.sid', { path: '/' });
      res.json({ authenticated: false });
    });
  });

  r.post('/resend-verification', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = currentUser(req);
      if (!user) {
        res.status(401).json({ error: 'unauthorized', message: 'Please sign in.' });
        return;
      }
      await issueToken(mailer, cfg.appBaseUrl, user.id, user.email, 'verify');
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  r.post('/verify-email', (req: Request, res: Response) => {
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    const userId = token ? consumeToken(token, 'verify') : null;
    if (!userId) {
      res.status(400).json({ error: 'invalid_token', message: 'This verification link is invalid or has expired. Sign in to request a new one.' });
      return;
    }
    getDb().prepare('UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?').run(new Date().toISOString(), userId);
    req.session.userId = userId;
    const user = findUserById(userId);
    res.json({ authenticated: true, user: user ? rowToPublic(user) : undefined } satisfies AuthState);
  });

  r.post('/recover/request', authLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = recoverRequestSchema.parse(req.body);
      const user = findUserByEmail(input.email);
      if (user) {
        await issueToken(mailer, cfg.appBaseUrl, user.id, user.email, 'recover');
      }
      // Always the same response — no account enumeration.
      res.json({ ok: true, message: 'If an account exists for that email, a reset link is on its way.' });
    } catch (err) {
      next(err);
    }
  });

  r.post('/recover/reset', authLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = recoverResetSchema.parse(req.body);
      const userId = consumeToken(input.token, 'recover');
      if (!userId) {
        res.status(400).json({ error: 'invalid_token', message: 'This reset link is invalid or has expired. Request a new one.' });
        return;
      }
      const passwordHash = await hashPassword(input.password);
      getDb().prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(passwordHash, new Date().toISOString(), userId);
      // Invalidate other sessions for this user.
      getDb()
        .prepare("DELETE FROM sessions WHERE sess LIKE ? AND sid != ?")
        .run(`%"userId":"${userId}"%`, req.sessionID);
      req.session.userId = userId;
      const user = findUserById(userId);
      res.json({ authenticated: true, user: user ? rowToPublic(user) : undefined } satisfies AuthState);
    } catch (err) {
      next(err);
    }
  });

  return r;
}
