import 'express-session';
import type { Request, Response, NextFunction } from 'express';
import { findUserById } from '../lib/users';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
  }
}

export function getSessionUserId(req: Request): string | undefined {
  return req.session?.userId;
}

/** Load the current user (if any) onto `req.userRow`. Never throws. */
export function attachUser(req: Request, _res: Response, next: NextFunction): void {
  const id = req.session?.userId;
  if (id) {
    const row = findUserById(id);
    if (row) {
      (req as Request & { userRow?: unknown }).userRow = row;
    }
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const id = req.session?.userId;
  if (!id) {
    res.status(401).json({ error: 'unauthorized', message: 'Please sign in.' });
    return;
  }
  next();
}

export function requireStaff(req: Request, res: Response, next: NextFunction): void {
  const id = req.session?.userId;
  if (!id) {
    res.status(401).json({ error: 'unauthorized', message: 'Please sign in.' });
    return;
  }
  const row = findUserById(id);
  if (!row || (row.role !== 'admin' && row.role !== 'staff')) {
    res.status(403).json({ error: 'forbidden', message: 'Staff access required.' });
    return;
  }
  next();
}

/** Helper for routes: current user row or undefined. */
export function currentUser(req: Request) {
  const id = req.session?.userId;
  return id ? findUserById(id) : undefined;
}
