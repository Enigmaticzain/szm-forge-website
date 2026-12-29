import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';

interface Migration {
  name: string;
  sql: string;
}

/**
 * Ordered, idempotent schema migrations. Each migration is applied once and
 * recorded in `schema_migrations`. Adding a new migration at the end of the
 * list applies it to existing databases on next boot.
 */
const MIGRATIONS: Migration[] = [
  {
    name: '0001_users',
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT,
        name TEXT,
        email_verified INTEGER NOT NULL DEFAULT 0,
        role TEXT NOT NULL DEFAULT 'user',
        stripe_customer_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    name: '0002_tokens',
    sql: `
      CREATE TABLE IF NOT EXISTS email_tokens (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        purpose TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_email_tokens_user ON email_tokens(user_id);
    `,
  },
  {
    name: '0003_subscriptions',
    sql: `
      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'none',
        plan_id TEXT,
        stripe_subscription_id TEXT,
        current_period_end TEXT,
        cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
    `,
  },
  {
    name: '0004_invoices',
    sql: `
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        provider_invoice_id TEXT,
        number TEXT NOT NULL,
        amount_cents INTEGER NOT NULL,
        currency TEXT NOT NULL,
        tax_cents INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL,
        url TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_invoices_user ON invoices(user_id);
    `,
  },
  {
    name: '0005_payment_methods',
    sql: `
      CREATE TABLE IF NOT EXISTS payment_methods (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        brand TEXT,
        last4 TEXT,
        exp_month INTEGER,
        exp_year INTEGER,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `,
  },
  {
    name: '0006_early_access',
    sql: `
      CREATE TABLE IF NOT EXISTS early_access (
        email TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        consented INTEGER NOT NULL DEFAULT 0,
        unsubscribed INTEGER NOT NULL DEFAULT 0,
        token TEXT NOT NULL
      );
    `,
  },
  {
    name: '0007_support',
    sql: `
      CREATE TABLE IF NOT EXISTS support_tickets (
        id TEXT PRIMARY KEY,
        number TEXT NOT NULL UNIQUE,
        user_id TEXT,
        email TEXT NOT NULL,
        category TEXT NOT NULL,
        subject TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        is_guest INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
      CREATE TABLE IF NOT EXISTS ticket_messages (
        id TEXT PRIMARY KEY,
        ticket_id TEXT NOT NULL,
        author_role TEXT NOT NULL,
        body TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_tickets_user ON support_tickets(user_id);
    `,
  },
  {
    name: '0008_webhook_events',
    sql: `
      CREATE TABLE IF NOT EXISTS webhook_events (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        processed_at TEXT NOT NULL
      );
    `,
  },
  {
    name: '0009_sessions',
    sql: `
      CREATE TABLE IF NOT EXISTS sessions (
        sid TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expired INTEGER
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_expired ON sessions(expired);
    `,
  },
  {
    name: '0010_schema_migrations',
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `,
  },
];

let dbInstance: DatabaseSync | null = null;
let overrideUrl: string | null = null;

/** Test/runtime helper: point the DB at a specific file (or ':memory:'). */
export function configureDb(url: string): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      /* ignore */
    }
    dbInstance = null;
  }
  overrideUrl = url;
}

function openDatabase(): DatabaseSync {
  const url = overrideUrl ?? config.databaseUrl;
  if (url !== ':memory:') {
    fs.mkdirSync(path.dirname(url), { recursive: true });
  }
  const db = new DatabaseSync(url);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

export function runMigrations(db: DatabaseSync): void {
  db.exec(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL);',
  );
  const applied = new Set(
    (db.prepare('SELECT name FROM schema_migrations').all() as { name: string }[]).map(
      (r) => r.name,
    ),
  );
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.name)) continue;
    try {
      db.exec('BEGIN');
      db.exec(migration.sql);
      db.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(
        migration.name,
        new Date().toISOString(),
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw new Error(`Migration ${migration.name} failed: ${(err as Error).message}`);
    }
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const db = openDatabase();
  runMigrations(db);
  dbInstance = db;
  return db;
}

/** Test helper: drop the singleton so a fresh in-memory DB can be created. */
export function _resetDbForTests(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      /* ignore */
    }
    dbInstance = null;
  }
}
