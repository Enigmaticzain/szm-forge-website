import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { log } from '../lib/log';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'validation_error',
      message: 'Please check the highlighted fields.',
      details: err.flatten(),
    });
    return;
  }
  const message = err instanceof Error ? err.message : 'Unexpected error';
  log.error('unhandled error', { path: req.path, message });
  if (!res.headersSent) {
    res.status(500).json({ error: 'internal_error', message: 'Something went wrong. Please try again.' });
  }
}

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'not_found', message: 'Not found.' });
}
