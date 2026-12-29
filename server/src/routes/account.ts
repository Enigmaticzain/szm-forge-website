import { Router, type Request, type Response, type NextFunction } from 'express';
import type { AppConfig } from '../config';
import { getDb } from '../db';
import { getAccountView } from '../lib/account';
import type { Mailer } from '../lib/email';
import { issueToken } from '../lib/tokens';
import { findUserByEmail, findUserById } from '../lib/users';
import { requireAuth, currentUser } from '../middleware/auth';
import { updateProfileSchema } from '../lib/validation';

export function accountRouter(cfg: AppConfig, mailer: Mailer): Router {
  const r = Router();
  r.use(requireAuth);

  r.get('/', (req: Request, res: Response) => {
    const user = currentUser(req);
    if (!user) {
      res.status(401).json({ error: 'unauthorized', message: 'Please sign in.' });
      return;
    }
    res.json(getAccountView(user, cfg));
  });

  r.patch('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = currentUser(req);
      if (!user) {
        res.status(401).json({ error: 'unauthorized', message: 'Please sign in.' });
        return;
      }
      const input = updateProfileSchema.parse(req.body);
      const now = new Date().toISOString();
      let emailChanged = false;
      if (input.email && input.email !== user.email) {
        const clash = findUserByEmail(input.email);
        if (clash && clash.id !== user.id) {
          res.status(409).json({ error: 'email_taken', message: 'That email is already in use by another account.' });
          return;
        }
        emailChanged = true;
      }
      getDb()
        .prepare(
          'UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email), email_verified = CASE WHEN ? = 1 THEN 0 ELSE email_verified END, updated_at = ? WHERE id = ?',
        )
        .run(input.name ?? null, input.email ?? null, emailChanged ? 1 : 0, now, user.id);
      const updated = findUserById(user.id);
      if (updated && emailChanged) {
        await issueToken(mailer, cfg.appBaseUrl, updated.id, updated.email, 'verify');
      }
      res.json(updated ? getAccountView(updated, cfg) : null);
    } catch (err) {
      next(err);
    }
  });

  return r;
}
