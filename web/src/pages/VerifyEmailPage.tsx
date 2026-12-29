import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { Alert, PageHeader, Spinner } from '../components/ui';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');
  const [message, setMessage] = useState<string | null>(null);
  const { refresh, user } = useAuth();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) {
      setState('error');
      setMessage('This page needs a verification link from your email. Sign in and use “Resend verification email” on your account page.');
      return;
    }
    api
      .verifyEmail(token)
      .then(async () => {
        await refresh();
        setState('done');
      })
      .catch((err: unknown) => {
        setState('error');
        setMessage(
          err instanceof ApiClientError
            ? err.message
            : 'This verification link could not be used. It may have expired.',
        );
      });
  }, [token, refresh]);

  return (
    <div className="container narrow">
      <PageHeader eyebrow="Account" title="Verify your email" />
      {state === 'working' ? <Spinner label="Confirming your email address…" /> : null}
      {state === 'done' ? (
        <Alert tone="success" title="Email verified">
          <p>Thanks — your email address is confirmed.</p>
          <p>
            <Link to="/account" className="btn btn-primary">
              Go to your account
            </Link>
          </p>
        </Alert>
      ) : null}
      {state === 'error' ? (
        <Alert tone="error" title="Verification link problem">
          <p>{message}</p>
          <p>
            {user ? (
              <Link to="/account" className="btn btn-primary">
                Open your account to resend
              </Link>
            ) : (
              <Link to="/signin" className="btn btn-primary">
                Sign in to request a new link
              </Link>
            )}
          </p>
        </Alert>
      ) : null}
    </div>
  );
}
