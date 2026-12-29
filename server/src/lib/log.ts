/**
 * Minimal structured logger with redaction.
 *
 * Logs may include request metadata. We redact anything that looks like a
 * secret, token or password before writing so sensitive values never land in
 * log files. See the security guidance in SZM-Forge-Website-Prompt.md.
 */

const REDACT_KEYS = new Set([
  'password',
  'token',
  'secret',
  'authorization',
  'cookie',
  'set-cookie',
  'stripe',
  'apikey',
  'api_key',
  'session',
]);

function redact(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[…]';
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((v) => redact(v, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = typeof v === 'string' && v.length > 0 ? '[redacted]' : v;
    } else {
      out[k] = redact(v, depth + 1);
    }
  }
  return out;
}

type Level = 'info' | 'warn' | 'error';

function emit(level: Level, message: string, meta?: unknown): void {
  const entry = {
    t: new Date().toISOString(),
    level,
    msg: message,
    ...(meta !== undefined ? { meta: redact(meta) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    process.stderr.write(line + '\n');
  } else {
    process.stdout.write(line + '\n');
  }
}

export const log = {
  info: (msg: string, meta?: unknown) => emit('info', msg, meta),
  warn: (msg: string, meta?: unknown) => emit('warn', msg, meta),
  error: (msg: string, meta?: unknown) => emit('error', msg, meta),
};
