import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { Alert, Field, PageHeader } from '../components/ui';

export function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { refresh } = useAuth();
  const next = params.get('next');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      await api.signin({ email: email.trim(), password });
      await refresh();
      navigate(next && next.startsWith('/') ? next : '/account', { replace: true });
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
      <PageHeader eyebrow="Account" title="Sign in" intro="Welcome back to SZM Forge." />
      <form className="card stack" onSubmit={onSubmit} noValidate>
        {error ? (
          <Alert tone="error" title="Sign-in failed">
            {error}
          </Alert>
        ) : null}
        <Field label="Email address" htmlFor="signin-email" error={fields.email}>
          <input
            id="signin-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={fields.email ? true : undefined}
            aria-describedby={fields.email ? 'signin-email-error' : undefined}
          />
        </Field>
        <Field label="Password" htmlFor="signin-password" error={fields.password}>
          <input
            id="signin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={fields.password ? true : undefined}
            aria-describedby={fields.password ? 'signin-password-error' : undefined}
          />
        </Field>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="inline-actions between">
          <Link to="/forgot-password">Forgot your password?</Link>
          <span>
            New here? <Link to="/signup">Create an account</Link>
          </span>
        </div>
      </form>
    </div>
  );
}
