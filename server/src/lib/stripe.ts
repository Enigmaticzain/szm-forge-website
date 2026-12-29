import type { AppConfig } from '../config';

export interface CheckoutInput {
  planId: string;
  period: 'monthly' | 'annual';
  customerId?: string;
  userId?: string;
  email?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  url: string;
  sessionId: string;
}

export interface PortalResult {
  url: string;
}

export interface VerifiedEvent {
  id: string;
  type: string;
  data: unknown;
}

export interface StripeService {
  enabled(): boolean;
  createCustomer(email: string, userId: string): Promise<string>;
  resolvePriceId(planId: string, period: string): string | null;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  createPortal(customerId: string, returnUrl: string): Promise<PortalResult>;
  constructEvent(payload: Buffer | string, signature: string): Promise<VerifiedEvent>;
}

/** Disabled service used when no Stripe credentials are configured. */
class DisabledStripeService implements StripeService {
  enabled() {
    return false;
  }
  resolvePriceId() {
    return null;
  }
  async createCustomer(): Promise<string> {
    throw new Error('payments are disabled');
  }
  async createCheckout(): Promise<CheckoutResult> {
    throw new Error('payments are disabled');
  }
  async createPortal(): Promise<PortalResult> {
    throw new Error('payments are disabled');
  }
  async constructEvent(): Promise<VerifiedEvent> {
    throw new Error('payments are disabled');
  }
}

/** Stripe-backed service. Only constructed when a secret key is present. */
class RealStripeService implements StripeService {
  private client: import('stripe').default | null = null;
  constructor(private readonly cfg: AppConfig) {}

  private async getClient(): Promise<import('stripe').default> {
    if (!this.client) {
      const Stripe = (await import('stripe')).default;
      this.client = new Stripe(this.cfg.stripe.secretKey as string, {
        apiVersion: '2025-02-24.acacia',
      });
    }
    return this.client;
  }

  enabled() {
    return true;
  }

  async createCustomer(email: string, userId: string): Promise<string> {
    const stripe = await this.getClient();
    const customer = await stripe.customers.create({
      email,
      metadata: { userId },
    });
    return customer.id;
  }

  resolvePriceId(planId: string, period: string): string | null {
    const id = this.cfg.stripe.priceIds[`${planId}:${period}`];
    return id && id.length > 0 ? id : null;
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const priceId = this.resolvePriceId(input.planId, input.period);
    if (!priceId) throw new Error('no price configured for plan/period');
    const stripe = await this.getClient();
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: input.customerId,
      customer_email: input.customerId ? undefined : input.email,
      client_reference_id: `${input.planId}:${input.period}`,
      metadata: {
        planId: input.planId,
        period: input.period,
        userId: input.userId ?? '',
      },
      subscription_data: {
        metadata: { planId: input.planId, period: input.period },
      },
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      allow_promotion_codes: true,
    });
    return { url: session.url ?? '', sessionId: session.id };
  }

  async createPortal(customerId: string, returnUrl: string): Promise<PortalResult> {
    const stripe = await this.getClient();
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return { url: session.url };
  }

  async constructEvent(payload: Buffer | string, signature: string): Promise<VerifiedEvent> {
    const stripe = await this.getClient();
    const event = await stripe.webhooks.constructEventAsync(
      payload as string,
      signature,
      this.cfg.stripe.webhookSecret as string,
    );
    return {
      id: event.id,
      type: event.type,
      data: (event as unknown as { data?: unknown }).data,
    };
  }
}

/** In-memory service used by tests to exercise the checkout/webhook flow. */
export class FakeStripeService implements StripeService {
  public customers: string[] = [];
  public checkouts: CheckoutInput[] = [];
  public portals: { customerId: string }[] = [];
  public nextEvent: VerifiedEvent | null = null;

  enabled() {
    return true;
  }
  async createCustomer(email: string, userId: string): Promise<string> {
    void email;
    void userId;
    this.customers.push(email);
    return `cus_test_${this.customers.length}`;
  }
  resolvePriceId(planId: string, period: string): string | null {
    return `price_${planId}_${period}`;
  }
  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    this.checkouts.push(input);
    return {
      url: `https://checkout.example/session/${this.checkouts.length}`,
      sessionId: `cs_test_${this.checkouts.length}`,
    };
  }
  async createPortal(customerId: string): Promise<PortalResult> {
    this.portals.push({ customerId });
    return { url: `https://billing.example/portal/${customerId}` };
  }
  async constructEvent(payload: Buffer | string): Promise<VerifiedEvent> {
    if (this.nextEvent) return this.nextEvent;
    const parsed = JSON.parse(payload.toString());
    return { id: parsed.id, type: parsed.type, data: parsed.data };
  }
}

export function createStripeService(
  cfg: AppConfig,
  override?: StripeService,
): StripeService {
  if (override) return override;
  if (cfg.stripe.secretKey && cfg.stripe.webhookSecret) {
    return new RealStripeService(cfg);
  }
  return new DisabledStripeService();
}
