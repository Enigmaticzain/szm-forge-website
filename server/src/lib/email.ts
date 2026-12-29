import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config';
import { log } from './log';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  createdAt: string;
}

export interface Mailer {
  send(msg: Omit<EmailMessage, 'createdAt'>): Promise<EmailMessage>;
  /** Dev/test only: messages captured since the mailer was created. */
  inbox(): EmailMessage[];
}

/**
 * Email sandbox. In local development and tests we never send real mail: every
 * message is written to a JSONL outbox and kept in memory so flows (verification
 * links, support confirmations) can be exercised end to end. The owner wires a
 * real transactional email provider separately.
 */
export class SandboxMailer implements Mailer {
  private memory: EmailMessage[] = [];

  constructor(private readonly outboxPath: string = config.emailSandboxPath) {}

  async send(msg: Omit<EmailMessage, 'createdAt'>): Promise<EmailMessage> {
    const full: EmailMessage = { ...msg, createdAt: new Date().toISOString() };
    this.memory.push(full);
    if (this.outboxPath) {
      try {
        fs.mkdirSync(path.dirname(this.outboxPath), { recursive: true });
        fs.appendFileSync(this.outboxPath, JSON.stringify(full) + '\n');
      } catch (err) {
        log.warn('email sandbox write failed', { error: (err as Error).message });
      }
    }
    log.info('email sent (sandbox)', { to: msg.to, subject: msg.subject });
    return full;
  }

  inbox(): EmailMessage[] {
    return this.memory;
  }
}

export const mailer: Mailer = new SandboxMailer();
