import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SUPPORT_CATEGORIES, type SupportCategory } from '@szm-forge/shared';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { Alert, Field, PageHeader } from '../components/ui';

const CATEGORY_LABELS: Record<SupportCategory, string> = {
  installation: 'Installation',
  'first-project': 'First project',
  updates: 'Updates',
  troubleshooting: 'Troubleshooting',
  activation: 'Activation',
  billing: 'Billing',
  other: 'Something else',
};

export function SupportPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<SupportCategory>('installation');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [os, setOs] = useState('');
  const [appVersion, setAppVersion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [doneNumber, setDoneNumber] = useState<string | null>(null);

  useEffect(() => {
    if (user) setEmail((cur) => cur || user.email);
  }, [user]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      const ticket = await api.createTicket({
        email: email.trim(),
        category,
        subject: subject.trim(),
        description: description.trim(),
        os: os.trim() || undefined,
        appVersion: appVersion.trim() || undefined,
      });
      setDoneNumber(ticket.number);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <PageHeader
        eyebrow="Support"
        title="Contact support"
        intro="Tell us what happened and we'll reply by email. Never send passwords, licence keys or confidential designs — redacted details are enough."
      />

      {doneNumber ? (
        <Alert tone="success" title={`Request received (${doneNumber})`}>
          <p>
            We emailed your confirmation to <strong>{email}</strong>. Keep your ticket reference{' '}
            <strong>{doneNumber}</strong> for your messages with us.
          </p>
          {user ? (
            <p>
              <Link to="/account">Follow it in your account →</Link>
            </p>
          ) : (
            <p>
              Tip: <Link to="/signup">create an account</Link> with the same email and this ticket
              will link to you for easier follow-up.
            </p>
          )}
        </Alert>
      ) : (
        <form className="card stack" onSubmit={onSubmit} noValidate>
          {error ? (
            <Alert tone="error" title="Please check the form">
              {error}
            </Alert>
          ) : null}

          <Field label="Your email" htmlFor="ticket-email" hint="We reply here." error={fields.email}>
            <input
              id="ticket-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={fields.email ? true : undefined}
              aria-describedby={fields.email ? 'ticket-email-error' : undefined}
            />
          </Field>

          <Field label="Category" htmlFor="ticket-category" error={fields.category}>
            <select
              id="ticket-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportCategory)}
            >
              {SUPPORT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Subject" htmlFor="ticket-subject" error={fields.subject}>
            <input
              id="ticket-subject"
              type="text"
              required
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Installer closes immediately on Windows 11"
              aria-invalid={fields.subject ? true : undefined}
              aria-describedby={fields.subject ? 'ticket-subject-error' : undefined}
            />
          </Field>

          <Field
            label="How can we help?"
            htmlFor="ticket-description"
            hint="What you expected, what happened, and any error messages (without secrets)."
            error={fields.description}
          >
            <textarea
              id="ticket-description"
              required
              rows={6}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={fields.description ? true : undefined}
              aria-describedby={fields.description ? 'ticket-description-error' : undefined}
            />
          </Field>

          <div className="form-row">
            <Field label="Operating system (optional)" htmlFor="ticket-os">
              <input
                id="ticket-os"
                type="text"
                value={os}
                onChange={(e) => setOs(e.target.value)}
                placeholder="Windows 11 / macOS 15 / Ubuntu 24.04"
              />
            </Field>
            <Field label="App version (optional)" htmlFor="ticket-version">
              <input
                id="ticket-version"
                type="text"
                value={appVersion}
                onChange={(e) => setAppVersion(e.target.value)}
                placeholder="Shown in the app menu"
              />
            </Field>
          </div>

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Sending…' : 'Send support request'}
          </button>
          <p className="fine-print">
            {user
              ? 'Signed in — this request will appear in your account.'
              : 'You can continue as a guest; we reply to the email above.'}
          </p>
        </form>
      )}
    </div>
  );
}
