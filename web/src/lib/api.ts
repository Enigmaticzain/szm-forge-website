import type {
  AccountView,
  AuthState,
  CreateTicketInput,
  EarlyAccessRecord,
  PricingView,
  ReleaseCatalogResponse,
  SupportTicket,
  SupportTicketSummary,
} from '@szm-forge/shared';

export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
  } catch {
    throw new ApiClientError(0, 'network_error', 'Could not reach the server. Check your connection and try again.');
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const fields =
      data.details && typeof data.details === 'object'
        ? flattenZodErrors(data.details as Record<string, unknown>)
        : (data.fields as Record<string, string> | undefined);
    throw new ApiClientError(
      res.status,
      typeof data.error === 'string' ? data.error : 'request_failed',
      typeof data.message === 'string' ? data.message : 'Something went wrong. Please try again.',
      fields,
    );
  }
  return data as T;
}

function flattenZodErrors(details: Record<string, unknown>): Record<string, string> | undefined {
  const fieldErrors = details.fieldErrors as Record<string, string[]> | undefined;
  if (!fieldErrors) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fieldErrors)) {
    if (Array.isArray(v) && v.length > 0) out[k] = v[0];
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

const json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

export const api = {
  // Public
  health: () => request<{ ok: boolean }>('/api/health'),
  releases: () => request<ReleaseCatalogResponse>('/api/releases'),
  pricing: () => request<PricingView>('/api/pricing'),

  // Auth
  me: () => request<AuthState>('/api/auth/me'),
  signup: (input: { email: string; password: string; name?: string }) =>
    request<AuthState>('/api/auth/signup', json(input)),
  signin: (input: { email: string; password: string }) =>
    request<AuthState>('/api/auth/signin', json(input)),
  signout: () => request<AuthState>('/api/auth/signout', json({})),
  verifyEmail: (token: string) => request<AuthState>('/api/auth/verify-email', json({ token })),
  resendVerification: () => request<{ ok: boolean }>('/api/auth/resend-verification', json({})),
  recoverRequest: (email: string) =>
    request<{ ok: boolean; message: string }>('/api/auth/recover/request', json({ email })),
  recoverReset: (token: string, password: string) =>
    request<AuthState>('/api/auth/recover/reset', json({ token, password })),

  // Account
  account: () => request<AccountView>('/api/account'),
  updateAccount: (input: { name?: string; email?: string }) =>
    request<AccountView>('/api/account', { method: 'PATCH', body: JSON.stringify(input) }),

  // Early access
  earlyAccess: (email: string) =>
    request<EarlyAccessRecord>('/api/early-access', json({ email, consented: true })),

  // Support
  createTicket: (input: CreateTicketInput) =>
    request<SupportTicket>('/api/support/tickets', json(input)),
  myTickets: () => request<{ tickets: SupportTicket[] }>('/api/support/tickets'),
  ticket: (id: string) => request<SupportTicket>(`/api/support/tickets/${id}`),
  replyTicket: (id: string, body: string) =>
    request<SupportTicket>(`/api/support/tickets/${id}/messages`, json({ body })),

  // Billing
  checkout: (planId: string, period: 'monthly' | 'annual') =>
    request<{ url: string; sessionId: string }>('/api/billing/checkout', json({ planId, period })),
  billingPortal: () => request<{ url: string }>('/api/billing/portal', json({})),
};

export type { SupportTicketSummary };
