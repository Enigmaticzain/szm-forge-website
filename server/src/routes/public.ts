import { Router } from 'express';
import type { AppConfig } from '../config';
import { getReleaseCatalog } from '../lib/releases';
import { SAMPLE_PLANS, type PricingView, HELP_GUIDES } from '@shared';

export function publicRouter(cfg: AppConfig): Router {
  const r = Router();

  r.get('/health', (_req, res) => {
    res.json({ ok: true, paymentsEnabled: cfg.paymentsEnabled, subscriptionsEnabled: cfg.subscriptionsEnabled });
  });

  r.get('/releases', (_req, res) => {
    res.json(getReleaseCatalog());
  });

  r.get('/pricing', (_req, res) => {
    const enabled = cfg.subscriptionsEnabled;
    const view: PricingView = {
      subscriptionsEnabled: enabled,
      comingSoon: !enabled,
      currency: 'USD',
      // Sample fixtures only — flagged `sample: true` so the UI must label
      // them. Real prices come from the payment provider at checkout.
      plans: SAMPLE_PLANS.map((p) => ({
        id: p.id,
        name: p.name,
        summary: p.summary,
        status: p.status,
        sample: true,
        sampleMonthlyCents: p.sampleMonthlyCents,
        sampleAnnualCents: p.sampleAnnualCents,
        sampleCurrency: p.sampleCurrency,
        features: p.features,
        limits: p.limits,
      })),
    };
    res.json(view);
  });

  r.get('/guides', (_req, res) => {
    res.json({ guides: HELP_GUIDES });
  });

  return r;
}
