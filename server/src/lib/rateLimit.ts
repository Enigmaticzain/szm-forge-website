import type { Request, Response, NextFunction } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Tiny in-memory sliding-window rate limiter, keyed by scope + client IP.
 * Enough to blunt brute-force and spam on a single instance. A production
 * deployment behind multiple instances should use a shared store (e.g. Redis).
 */
export function rateLimiter(opts: {
  scope: string;
  windowMs: number;
  max: number;
}) {
  const buckets = new Map<string, Bucket>();
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(key);
    }
  }, opts.windowMs);
  sweep.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${opts.scope}:${req.ip ?? 'anon'}`;
    const now = Date.now();
    let b = buckets.get(key);
    if (!b || b.resetAt <= now) {
      b = { count: 0, resetAt: now + opts.windowMs };
      buckets.set(key, b);
    }
    b.count += 1;
    if (b.count > opts.max) {
      res
        .status(429)
        .json({ error: 'rate_limited', message: 'Too many requests, please slow down.' });
      return;
    }
    next();
  };
}
