import { getDb } from '../db';
import type { PublicUser } from '@shared';

export interface UserRow {
  id: string;
  email: string;
  password_hash: string | null;
  name: string | null;
  email_verified: number;
  role: string;
  stripe_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export function rowToPublic(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    emailVerified: row.email_verified === 1,
    createdAt: row.created_at,
  };
}

export function findUserByEmail(email: string): UserRow | undefined {
  return getDb()
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email) as UserRow | undefined;
}

export function findUserById(id: string): UserRow | undefined {
  return getDb()
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(id) as UserRow | undefined;
}
