import session from 'express-session';
import { getDb } from '../db';

/**
 * SQLite-backed express-session store (sessions table from migration 0009).
 * Keeps logins persistent across restarts on a single instance.
 */
export class SqliteSessionStore extends session.Store {
  get(sid: string, callback: (err: unknown, session?: session.SessionData | null) => void): void {
    try {
      const row = getDb().prepare('SELECT sess FROM sessions WHERE sid = ?').get(sid) as
        | { sess: string }
        | undefined;
      if (!row) return callback(null, null);
      callback(null, JSON.parse(row.sess) as session.SessionData);
    } catch (err) {
      callback(err);
    }
  }

  set(sid: string, sess: session.SessionData, callback?: (err?: unknown) => void): void {
    try {
      const json = JSON.stringify(sess);
      const expires = (sess as { cookie?: { expires?: Date | string | null } }).cookie?.expires;
      const expMs = expires ? new Date(expires as string).getTime() : null;
      getDb()
        .prepare(
          'INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, ?) ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = excluded.expired',
        )
        .run(sid, json, expMs);
      callback?.(null);
    } catch (err) {
      callback?.(err);
    }
  }

  destroy(sid: string, callback?: (err?: unknown) => void): void {
    try {
      getDb().prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      callback?.(null);
    } catch (err) {
      callback?.(err);
    }
  }

  touch(sid: string, sess: session.SessionData, callback?: (err?: unknown) => void): void {
    this.set(sid, sess, callback);
  }
}
