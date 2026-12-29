import { Router, type Request, type Response, type NextFunction } from 'express';
import { getDb } from '../db';
import { randomToken } from '../lib/crypto';
import { earlyAccessSchema, unsubscribeSchema } from '../lib/validation';
import { rateLimiter } from '../lib/rateLimit';
import type { EarlyAccessRecord } from '@shared';

interface Row {
  email: string;
  created_at: string;
  consented: number;
  unsubscribed: number;
}

function toRecord(row: Row): EarlyAccessRecord {
  return {
    email: row.email,
    createdAt: row.created_at,
    consented: row.consented === 1,
    unsubscribed: row.unsubscribed === 1,
  };
}

export function earlyAccessRouter(): Router {
  const r = Router();
  const limiter = rateLimiter({ scope: 'early-access', windowMs: 60_000, max: 10 });

  r.post('/', limiter, (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = earlyAccessSchema.parse(req.body);
      const existing = getDb().prepare('SELECT * FROM early_access WHERE email = ?').get(input.email) as Row | undefined;
      if (existing) {
        // Idempotent: re-subscribing (even after unsubscribing) re-consents.
        getDb().prepare('UPDATE early_access SET consented = 1, unsubscribed = 0 WHERE email = ?').run(input.email);
        const row = getDb().prepare('SELECT * FROM early_access WHERE email = ?').get(input.email) as unknown as Row;
        res.json(toRecord(row));
        return;
      }
      const now = new Date().toISOString();
      getDb()
        .prepare('INSERT INTO early_access (email, created_at, consented, unsubscribed, token) VALUES (?, ?, 1, 0, ?)')
        .run(input.email, now, randomToken());
      res.status(201).json({ email: input.email, createdAt: now, consented: true, unsubscribed: false } satisfies EarlyAccessRecord);
    } catch (err) {
      next(err);
    }
  });

  r.post('/unsubscribe', limiter, (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = unsubscribeSchema.parse(req.body);
      const row = getDb().prepare('SELECT * FROM early_access WHERE token = ?').get(input.token) as Row | undefined;
      if (!row) {
        res.status(404).json({ error: 'not_found', message: 'No matching early-access record.' });
        return;
      }
      getDb().prepare('UPDATE early_access SET unsubscribed = 1 WHERE token = ?').run(input.token);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return r;
}
