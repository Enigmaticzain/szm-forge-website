import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** URL-safe random token used for email verification and password recovery. */
export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

/** Stable hash of a token for storage (we never persist the raw token). */
export function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/** Human-friendly support ticket number, e.g. SZMF-1A2B3C4D. */
export function ticketNumber(): string {
  return 'SZMF-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}
