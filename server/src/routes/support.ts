import { Router, type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db';
import { ticketNumber } from '../lib/crypto';
import type { Mailer } from '../lib/email';
import { currentUser, requireAuth, requireStaff } from '../middleware/auth';
import { createTicketSchema, staffReplySchema } from '../lib/validation';
import { rateLimiter } from '../lib/rateLimit';
import type { SupportTicket, TicketMessage } from '@shared';

interface TicketRow {
  id: string;
  number: string;
  user_id: string | null;
  email: string;
  category: string;
  subject: string;
  status: string;
  is_guest: number;
  created_at: string;
}

function toMessage(row: { id: string; author_role: string; body: string; created_at: string }): TicketMessage {
  return { id: row.id, authorRole: row.author_role as TicketMessage['authorRole'], body: row.body, createdAt: row.created_at };
}

function getTicket(id: string): TicketRow | undefined {
  return getDb().prepare('SELECT * FROM support_tickets WHERE id = ?').get(id) as TicketRow | undefined;
}

function ticketDetail(row: TicketRow): SupportTicket {
  const msgs = getDb()
    .prepare('SELECT id, author_role, body, created_at FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at ASC')
    .all(row.id) as { id: string; author_role: string; body: string; created_at: string }[];
  return {
    id: row.id,
    number: row.number,
    subject: row.subject,
    category: row.category,
    status: row.status as SupportTicket['status'],
    createdAt: row.created_at,
    isGuest: row.is_guest === 1,
    messages: msgs.map(toMessage),
  };
}

function canAccess(req: Request, ticket: TicketRow): boolean {
  const user = currentUser(req);
  if (!user) return false;
  if (user.role === 'admin' || user.role === 'staff') return true;
  return ticket.user_id === user.id;
}

export function supportRouter(mailer: Mailer): Router {
  const r = Router();
  const limiter = rateLimiter({ scope: 'support', windowMs: 60_000, max: 20 });

  // Create a ticket (guest or signed-in). Signed-in requests are linked.
  r.post('/tickets', limiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = createTicketSchema.parse(req.body);
      const user = currentUser(req);
      const id = crypto.randomUUID();
      const number = ticketNumber();
      const now = new Date().toISOString();
      const meta: string[] = [];
      if (input.os) meta.push(`Operating system: ${input.os}`);
      if (input.appVersion) meta.push(`App version: ${input.appVersion}`);
      const body = meta.length > 0 ? `${input.description}\n\n—\n${meta.join('\n')}` : input.description;
      getDb()
        .prepare(
          'INSERT INTO support_tickets (id, number, user_id, email, category, subject, status, is_guest, created_at) VALUES (?, ?, ?, ?, ?, ?, \'open\', ?, ?)',
        )
        .run(id, number, user?.id ?? null, input.email, input.category, input.subject, user ? 0 : 1, now);
      getDb()
        .prepare('INSERT INTO ticket_messages (id, ticket_id, author_role, body, created_at) VALUES (?, ?, \'customer\', ?, ?)')
        .run(crypto.randomUUID(), id, body, now);
      await mailer.send({
        to: input.email,
        subject: `We received your message (${number})`,
        text: `Thanks for contacting SZM Forge support.\n\nYour ticket reference is ${number}.\nSubject: ${input.subject}\n\nWe will reply by email. If you signed in, you can also follow this ticket in your account.`,
      });
      res.status(201).json(ticketDetail(getDb().prepare('SELECT * FROM support_tickets WHERE id = ?').get(id) as unknown as TicketRow));
    } catch (err) {
      next(err);
    }
  });

  // Own tickets (signed-in) / everything (staff handled by admin routes below).
  r.get('/tickets', requireAuth, (req: Request, res: Response) => {
    const user = currentUser(req);
    const rows = getDb()
      .prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC')
      .all(user?.id ?? '') as unknown as TicketRow[];
    res.json({ tickets: rows.map(ticketDetail) });
  });

  r.get('/tickets/:id', (req: Request, res: Response) => {
    const ticket = getTicket(req.params.id);
    if (!ticket || !canAccess(req, ticket)) {
      res.status(404).json({ error: 'not_found', message: 'Ticket not found.' });
      return;
    }
    res.json(ticketDetail(ticket));
  });

  r.post('/tickets/:id/messages', requireAuth, (req: Request, res: Response, next: NextFunction) => {
    try {
      const ticket = getTicket(req.params.id);
      if (!ticket || !canAccess(req, ticket)) {
        res.status(404).json({ error: 'not_found', message: 'Ticket not found.' });
        return;
      }
      const input = staffReplySchema.parse(req.body);
      const user = currentUser(req);
      const role = user && (user.role === 'admin' || user.role === 'staff') ? 'staff' : 'customer';
      const now = new Date().toISOString();
      getDb()
        .prepare('INSERT INTO ticket_messages (id, ticket_id, author_role, body, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), ticket.id, role, input.body, now);
      if (ticket.status === 'open' || ticket.status === 'resolved') {
        getDb().prepare("UPDATE support_tickets SET status = 'pending' WHERE id = ?").run(ticket.id);
      }
      const updated = getTicket(ticket.id);
      res.json(updated ? ticketDetail(updated) : null);
    } catch (err) {
      next(err);
    }
  });

  // --- Staff admin -------------------------------------------------------
  const admin = Router();
  admin.use(requireStaff);

  admin.get('/tickets', (_req, res) => {
    const rows = getDb().prepare('SELECT * FROM support_tickets ORDER BY created_at DESC').all() as unknown as TicketRow[];
    res.json({ tickets: rows.map(ticketDetail) });
  });

  admin.post('/tickets/:id/reply', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ticket = getTicket(req.params.id);
      if (!ticket) {
        res.status(404).json({ error: 'not_found', message: 'Ticket not found.' });
        return;
      }
      const input = staffReplySchema.parse(req.body);
      const now = new Date().toISOString();
      getDb()
        .prepare('INSERT INTO ticket_messages (id, ticket_id, author_role, body, created_at) VALUES (?, ?, \'staff\', ?, ?)')
        .run(crypto.randomUUID(), ticket.id, input.body, now);
      await mailer.send({
        to: ticket.email,
        subject: `Re: ${ticket.subject} (${ticket.number})`,
        text: `Hello,\n\n${input.body}\n\n— SZM Forge support (${ticket.number})`,
      });
      const updated = getTicket(ticket.id);
      res.json(updated ? ticketDetail(updated) : null);
    } catch (err) {
      next(err);
    }
  });

  admin.patch('/tickets/:id/status', (req: Request, res: Response) => {
    const ticket = getTicket(req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'not_found', message: 'Ticket not found.' });
      return;
    }
    const status = req.body?.status;
    if (!['open', 'pending', 'resolved', 'closed'].includes(status)) {
      res.status(400).json({ error: 'validation_error', message: 'Invalid status.' });
      return;
    }
    getDb().prepare('UPDATE support_tickets SET status = ? WHERE id = ?').run(status, ticket.id);
    const updated = getTicket(ticket.id);
    res.json(updated ? ticketDetail(updated) : null);
  });

  r.use('/admin', admin);
  return r;
}
