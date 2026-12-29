import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { Alert, Field, PageHeader } from '../components/ui';

export function SignUpPage() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  const { refresh } = useAuth();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      await api.signup({ email: email.trim(), password, name: name.trim() || undefined });
      await refresh();
      navigate('/account?welcome=1', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError('Something went wrong. Please try again.');
      }
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <PageHeader
        eyebrow="Account"
        title="Create your account"
        intro="Free forever tier included. No payment details needed, and no charge will ever be made without your confirmed subscription."
      />
      <form className="card stack" onSubmit={onSubmit} noValidate>
        {error ? (
          <Alert tone="error" title="Could not create account">
            {error}
          </Alert>
        ) : null}
        <Field label="Name (optional)" htmlFor="signup-name">
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Email address" htmlFor="signup-email" error={fields.email}>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={fields.email ? true : undefined}
            aria-describedby={fields.email ? 'signup-email-error' : undefined}
          />
        </Field>
        <Field
          label="Password"
          htmlFor="signup-password"
          hint="At least 10 characters."
          error={fields.password}
        >
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={fields.password ? true : undefined}
            aria-describedby={fields.password ? 'signup-password-error' : undefined}
          />
        </Field>
        <p className="fine-print">
          We&apos;ll email a verification link to confirm this address. In local development that
          email is captured in the sandbox outbox instead of being sent.
        </p>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
        <p>
          Already have an account? <Link to="/signin">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
