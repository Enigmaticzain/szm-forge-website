import { getDb } from './db';
import { log } from './lib/log';

/** Apply all pending migrations and exit. Safe to run repeatedly. */
const db = getDb();
const rows = db.prepare('SELECT name FROM schema_migrations ORDER BY name').all() as { name: string }[];
log.info('migrations applied', { migrations: rows.map((r) => r.name) });
process.exit(0);
