import { useState, type FormEvent } from 'react';
import { api, ApiClientError } from '../lib/api';
import { Alert, Field } from './ui';

export function EarlyAccessForm() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldError(undefined);
    if (!consent) {
      setError('Please tick the box so we know we may email you about availability.');
      return;
    }
    setStatus('submitting');
    try {
      await api.earlyAccess(email.trim());
      setStatus('done');
    } catch (err) {
      setStatus('idle');
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFieldError(err.fields?.email);
      } else {
        setError('Something went wrong. Please try again.');
      }
    }
  };

  if (status === 'done') {
    return (
      <Alert tone="success" title="You're on the list">
        Thanks — we&apos;ll email <strong>{email}</strong> when an approved build or open enrolment is
        available. Every message includes an unsubscribe link.
      </Alert>
    );
  }

  return (
    <form className="stack" onSubmit={onSubmit} noValidate>
      {error ? (
        <Alert tone="error" title="Please check the form">
          {error}
        </Alert>
      ) : null}
      <Field label="Email address" htmlFor="early-email" error={fieldError}>
        <input
          id="early-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby={fieldError ? 'early-email-error' : undefined}
          aria-invalid={fieldError ? true : undefined}
        />
      </Field>
      <div className="checkbox-row">
        <input
          id="early-consent"
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <label htmlFor="early-consent">
          Email me when SZM Forge builds I can download become available. No spam, unsubscribe anytime.
        </label>
      </div>
      <button type="submit" className="btn btn-primary" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Joining…' : 'Join early access'}
      </button>
    </form>
  );
}
