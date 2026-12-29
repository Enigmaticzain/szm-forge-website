import crypto from 'node:crypto';
import { getDb } from '../db';
import { randomToken, sha256Hex } from './crypto';
import type { Mailer } from './email';

export type TokenPurpose = 'verify' | 'recover';

const TTL_MS: Record<TokenPurpose, number> = {
  verify: 24 * 60 * 60 * 1000,
  recover: 60 * 60 * 1000,
};

/** Create a token, store only its hash, and email the raw value (sandbox). */
export async function issueToken(
  mailer: Mailer,
  appBaseUrl: string,
  userId: string,
  email: string,
  purpose: TokenPurpose,
): Promise<string> {
  const raw = randomToken();
  const now = new Date();
  const expires = new Date(now.getTime() + TTL_MS[purpose]);
  getDb()
    .prepare(
      'INSERT INTO email_tokens (id, user_id, purpose, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(crypto.randomUUID(), userId, purpose, sha256Hex(raw), expires.toISOString(), now.toISOString());

  const path = purpose === 'verify' ? '/verify-email' : '/reset-password';
  const link = `${appBaseUrl}${path}?token=${raw}`;
  const subject =
    purpose === 'verify' ? 'Verify your SZM Forge account email' : 'Reset your SZM Forge password';
  const text =
    purpose === 'verify'
      ? `Welcome to SZM Forge.\n\nConfirm your email address within 24 hours:\n${link}\n\nIf you did not create this account, ignore this message.`
      : `Someone requested a password reset for your SZM Forge account.\n\nChoose a new password within 1 hour:\n${link}\n\nIf you did not request this, ignore this message — your password will not change.`;

  await mailer.send({ to: email, subject, text });
  return raw;
}

/** Validate + consume a token. Returns the user id, or null. */
export function consumeToken(raw: string, purpose: TokenPurpose): string | null {
  const hash = sha256Hex(raw);
  const row = getDb()
    .prepare(
      'SELECT id, user_id, expires_at FROM email_tokens WHERE token_hash = ? AND purpose = ? AND used = 0',
    )
    .get(hash, purpose) as { id: string; user_id: string; expires_at: string } | undefined;
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) return null;
  getDb().prepare('UPDATE email_tokens SET used = 1 WHERE id = ?').run(row.id);
  return row.user_id;
}
