import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { Alert, Field, PageHeader } from '../components/ui';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldError(undefined);
    setBusy(true);
    try {
      await api.recoverRequest(email.trim());
      setSent(true);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFieldError(err.fields?.email);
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
        eyebrow="Account"
        title="Reset your password"
        intro="Enter your account email and we'll send a secure reset link (valid for one hour)."
      />
      {sent ? (
        <Alert tone="success" title="Check your inbox">
          If an account exists for <strong>{email}</strong>, a reset link is on its way. In local
          development, look in the email sandbox outbox.
        </Alert>
      ) : (
        <form className="card stack" onSubmit={onSubmit} noValidate>
          {error ? <Alert tone="error">{error}</Alert> : null}
          <Field label="Email address" htmlFor="recover-email" error={fieldError}>
            <input
              id="recover-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'recover-email-error' : undefined}
            />
          </Field>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
          <p className="fine-print">
            Remembered it? <Link to="/signin">Back to sign in</Link>
          </p>
        </form>
      )}
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const navigate = useNavigate();
  const { refresh } = useAuth();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldError(undefined);
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api.recoverReset(token, password);
      await refresh();
      navigate('/account?password-reset=1', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFieldError(err.fields?.password);
      } else {
        setError('Something went wrong. Please try again.');
      }
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <PageHeader eyebrow="Account" title="Choose a new password" />
      {!token ? (
        <Alert tone="error" title="Missing reset link">
          <p>This page needs the reset link from your email (valid for one hour).</p>
          <p>
            <Link to="/forgot-password" className="btn btn-primary">
              Request a new reset link
            </Link>
          </p>
        </Alert>
      ) : (
        <form className="card stack" onSubmit={onSubmit} noValidate>
          {error ? <Alert tone="error">{error}</Alert> : null}
          <Field label="New password" htmlFor="reset-password" hint="At least 10 characters." error={fieldError}>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'reset-password-error' : undefined}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="reset-confirm">
            <input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              required
              minLength={10}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Set new password'}
          </button>
        </form>
      )}
    </div>
  );
}
