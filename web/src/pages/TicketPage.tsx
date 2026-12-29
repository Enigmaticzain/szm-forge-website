import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { SupportTicket } from '@szm-forge/shared';
import { api, ApiClientError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { Alert, Field, PageHeader, Spinner } from '../components/ui';

export function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setTicket(await api.ticket(id));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load this ticket.');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const onReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setBusy(true);
    setReplyError(null);
    try {
      const updated = await api.replyTicket(id, reply.trim());
      setTicket(updated);
      setReply('');
    } catch (err) {
      setReplyError(err instanceof ApiClientError ? err.message : 'Could not send your reply.');
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="container narrow">
        <PageHeader eyebrow="Support" title="Ticket" />
        <Alert tone="error">{error}</Alert>
        <p>
          <Link to="/account">← Back to your account</Link>
        </p>
      </div>
    );
  }
  if (!ticket) {
    return (
      <div className="container narrow">
        <Spinner label="Loading ticket…" />
      </div>
    );
  }

  return (
    <div className="container narrow">
      <PageHeader
        eyebrow={`Ticket ${ticket.number}`}
        title={ticket.subject}
        intro={`Status: ${ticket.status} · Opened ${formatDateTime(ticket.createdAt)}`}
      />

      <section className="card ticket-thread" aria-label="Ticket conversation">
        {ticket.messages.map((m) => (
          <article key={m.id} className={`message message--${m.authorRole}`}>
            <p className="message-meta">
              <strong>{m.authorRole === 'staff' ? 'SZM Forge support' : m.authorRole === 'customer' ? 'You' : 'System'}</strong>{' '}
              · {formatDateTime(m.createdAt)}
            </p>
            <p className="message-body">{m.body}</p>
          </article>
        ))}
      </section>

      <form className="card stack" onSubmit={onReply} noValidate>
        <h2 className="form-title">Reply to this ticket</h2>
        {replyError ? <Alert tone="error">{replyError}</Alert> : null}
        <Field label="Your message" htmlFor="ticket-reply">
          <textarea
            id="ticket-reply"
            rows={4}
            required
            maxLength={5000}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
        </Field>
        <div className="inline-actions between">
          <button type="submit" className="btn btn-primary" disabled={busy || !reply.trim()}>
            {busy ? 'Sending…' : 'Send reply'}
          </button>
          <Link to="/account">← Back to your account</Link>
        </div>
      </form>
    </div>
  );
}
