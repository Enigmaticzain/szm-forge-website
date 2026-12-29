import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { AccountView } from '@szm-forge/shared';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../hooks/AuthContext';
import { formatDate, formatMoney } from '../lib/format';
import { Alert, Field, PageHeader, Spinner } from '../components/ui';

const INVOICE_STATUS: Record<string, string> = {
  paid: 'Paid',
  open: 'Open',
  void: 'Void',
  uncollectible: 'Uncollectible',
  refunded: 'Refunded',
};

const SUB_STATUS: Record<string, string> = {
  none: 'No subscription',
  active: 'Active',
  trialing: 'Trial',
  past_due: 'Payment past due',
  canceled: 'Canceled',
  incomplete: 'Pending confirmation',
};

export function AccountPage() {
  const [account, setAccount] = useState<AccountView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [params] = useSearchParams();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const pollRef = useRef<number | null>(null);

  const checkoutSuccess = params.get('checkout') === 'success';
  const welcome = params.get('welcome') === '1' || params.get('password-reset') === '1';

  const load = useCallback(async () => {
    try {
      const data = await api.account();
      setAccount(data);
      setName(data.user.name ?? '');
      setEmail(data.user.email);
      return data;
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load your account.');
      return null;
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // After a successful checkout redirect we show a pending state and poll
  // until the webhook-confirmed entitlement appears. The redirect alone is
  // never treated as proof of payment.
  useEffect(() => {
    if (!checkoutSuccess || !account) return;
    if (account.entitlement.planId && account.entitlement.status === 'active') return;
    let attempts = 0;
    pollRef.current = window.setInterval(() => {
      attempts += 1;
      if (attempts > 12) {
        if (pollRef.current) window.clearInterval(pollRef.current);
        return;
      }
      void load();
    }, 3000);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, [checkoutSuccess, account, load]);

  const onSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    setSaveError(null);
    try {
      const updated = await api.updateAccount({
        name: name.trim() || undefined,
        email: email.trim() || undefined,
      });
      setAccount(updated);
      setSaveMsg('Profile saved.');
    } catch (err) {
      setSaveError(err instanceof ApiClientError ? err.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const onResendVerification = async () => {
    setResending(true);
    try {
      await api.resendVerification();
      setResent(true);
    } catch {
      setResent(false);
    } finally {
      setResending(false);
    }
  };

  const onManageBilling = async () => {
    setBillingBusy(true);
    setBillingError(null);
    try {
      const { url } = await api.billingPortal();
      window.location.href = url;
    } catch (err) {
      setBillingError(err instanceof ApiClientError ? err.message : 'Could not open billing management.');
      setBillingBusy(false);
    }
  };

  const onSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (error && !account) {
    return (
      <div className="container narrow">
        <PageHeader eyebrow="Account" title="Your account" />
        <Alert tone="error">{error}</Alert>
      </div>
    );
  }
  if (!account) {
    return (
      <div className="container narrow">
        <Spinner label="Loading your account…" />
      </div>
    );
  }

  const ent = account.entitlement;
  const confirmed = ent.planId !== null && ent.status === 'active';

  return (
    <div className="container">
      <PageHeader
        eyebrow="Account"
        title={`Hello${account.user.name ? `, ${account.user.name.split(' ')[0]}` : ''}`}
        intro={account.user.email}
      />

      {welcome ? (
        <Alert tone="success" title="Welcome to SZM Forge">
          Your account is ready. Confirm your email below so we can send receipts and security
          messages.
        </Alert>
      ) : null}

      {checkoutSuccess && !confirmed ? (
        <Alert tone="info" title="Confirming your payment…">
          <p>
            We&apos;re waiting for the payment provider to confirm. Your plan activates here
            automatically — keep this page open or refresh in a moment. Access is never granted
            from the redirect alone.
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}>
            Check again now
          </button>
        </Alert>
      ) : null}

      {checkoutSuccess && confirmed ? (
        <Alert tone="success" title="Subscription confirmed">
          Your {ent.planId} plan is active. Thank you — your desktop app picks this up on next
          sign-in.
        </Alert>
      ) : null}

      {!account.user.emailVerified ? (
        <Alert tone="warning" title="Email not verified yet">
          <p>
            We sent a verification link to {account.user.email}.{' '}
            {resent ? 'A new link is on its way (check the sandbox outbox in local development).' : ''}
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={resending}
            onClick={() => void onResendVerification()}
          >
            {resending ? 'Sending…' : 'Resend verification email'}
          </button>
        </Alert>
      ) : null}

      <div className="account-grid">
        <section className="card" aria-labelledby="plan-title">
          <h2 id="plan-title">Plan &amp; billing</h2>
          <dl className="detail-list">
            <div>
              <dt>Current plan</dt>
              <dd>
                {ent.planId ? `${ent.planId[0].toUpperCase()}${ent.planId.slice(1)}` : 'Free / Hobby'}
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{SUB_STATUS[ent.status] ?? ent.status}</dd>
            </div>
            <div>
              <dt>Access ends</dt>
              <dd>{ent.accessEndsAt ? formatDate(ent.accessEndsAt) : '—'}</dd>
            </div>
            <div>
              <dt>Next charge</dt>
              <dd>{ent.nextChargeAt ? formatDate(ent.nextChargeAt) : 'No charge scheduled'}</dd>
            </div>
            <div>
              <dt>Payment method</dt>
              <dd>
                {account.paymentMethod
                  ? `${account.paymentMethod.brand ?? 'Card'} •••• ${account.paymentMethod.last4 ?? '————'}${
                      account.paymentMethod.expMonth
                        ? ` (expires ${String(account.paymentMethod.expMonth).padStart(2, '0')}/${account.paymentMethod.expYear})`
                        : ''
                    }`
                  : 'None on file'}
              </dd>
            </div>
          </dl>

          {ent.features.length > 0 ? (
            <>
              <h3 className="list-title">Included in your plan</h3>
              <ul className="feature-list">
                {ent.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </>
          ) : null}

          {billingError ? <Alert tone="error">{billingError}</Alert> : null}
          <div className="inline-actions">
            {account.canManageBilling ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={billingBusy}
                onClick={() => void onManageBilling()}
              >
                {billingBusy ? 'Opening…' : 'Manage billing'}
              </button>
            ) : (
              <Link to="/pricing" className="btn btn-primary">
                Change plan
              </Link>
            )}
            <Link to="/download" className="btn btn-secondary">
              Downloads
            </Link>
          </div>
          {account.canManageBilling ? (
            <p className="fine-print">
              You&apos;ll be taken to the payment provider&apos;s secure portal to update your
              card, change plans or cancel.
            </p>
          ) : (
            <p className="fine-print">
              Paid subscriptions aren&apos;t open yet, so there&apos;s nothing to charge. When
              sales open, plan changes and cancellation happen here.
            </p>
          )}
        </section>

        <section className="card" aria-labelledby="profile-title">
          <h2 id="profile-title">Profile</h2>
          <form className="stack" onSubmit={onSaveProfile} noValidate>
            {saveError ? <Alert tone="error">{saveError}</Alert> : null}
            {saveMsg ? <Alert tone="success">{saveMsg}</Alert> : null}
            <Field label="Name" htmlFor="profile-name">
              <input id="profile-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Email address" htmlFor="profile-email" hint="Changing your email requires re-verification.">
              <input id="profile-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </form>
          <hr className="divider" />
          <button type="button" className="btn btn-ghost" onClick={() => void onSignOut()}>
            Sign out
          </button>
        </section>
      </div>

      <section className="section" aria-labelledby="invoices-title">
        <h2 id="invoices-title">Invoices</h2>
        {account.invoices.length === 0 ? (
          <p className="empty-note">No invoices yet. Paid invoices from the payment provider will appear here.</p>
        ) : (
          <div className="table-wrap card">
            <table className="data-table">
              <caption className="sr-only">Your invoices</caption>
              <thead>
                <tr>
                  <th scope="col">Invoice</th>
                  <th scope="col">Date</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Tax</th>
                  <th scope="col">Status</th>
                  <th scope="col">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {account.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <th scope="row">{inv.number}</th>
                    <td>{formatDate(inv.date)}</td>
                    <td>{formatMoney(inv.amountCents, inv.currency)}</td>
                    <td>{inv.taxCents ? formatMoney(inv.taxCents, inv.currency) : '—'}</td>
                    <td>{INVOICE_STATUS[inv.status] ?? inv.status}</td>
                    <td>
                      {inv.url ? (
                        <a href={inv.url} target="_blank" rel="noreferrer">
                          View
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="tickets-title">
        <h2 id="tickets-title">Your support tickets</h2>
        {account.tickets.length === 0 ? (
          <p className="empty-note">
            No tickets yet. <Link to="/support">Open a support request →</Link>
          </p>
        ) : (
          <div className="table-wrap card">
            <table className="data-table">
              <caption className="sr-only">Your support tickets</caption>
              <thead>
                <tr>
                  <th scope="col">Reference</th>
                  <th scope="col">Subject</th>
                  <th scope="col">Status</th>
                  <th scope="col">Opened</th>
                </tr>
              </thead>
              <tbody>
                {account.tickets.map((t) => (
                  <tr key={t.id}>
                    <th scope="row">
                      <Link to={`/account/tickets/${t.id}`}>{t.number}</Link>
                    </th>
                    <td>{t.subject}</td>
                    <td>
                      <span className="chip chip--neutral">{t.status}</span>
                    </td>
                    <td>{formatDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
