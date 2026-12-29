import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email().max(254).toLowerCase(),
  password: z.string().min(10, 'Use at least 10 characters').max(200),
  name: z.string().max(120).optional(),
});

export const signinSchema = z.object({
  email: z.string().email().max(254).toLowerCase(),
  password: z.string().min(1).max(200),
});

export const recoverRequestSchema = z.object({
  email: z.string().email().max(254).toLowerCase(),
});

export const recoverResetSchema = z.object({
  token: z.string().min(10).max(200),
  password: z.string().min(10, 'Use at least 10 characters').max(200),
});

export const updateProfileSchema = z.object({
  name: z.string().max(120).optional(),
  email: z.string().email().max(254).toLowerCase().optional(),
});

export const earlyAccessSchema = z.object({
  email: z.string().email().max(254).toLowerCase(),
  consented: z.literal(true, {
    errorMap: () => ({ message: 'You must agree to be contacted.' }),
  }),
});

export const unsubscribeSchema = z.object({
  token: z.string().min(10).max(200),
});

export const createTicketSchema = z.object({
  email: z.string().email().max(254).toLowerCase(),
  category: z.enum([
    'installation',
    'first-project',
    'updates',
    'troubleshooting',
    'activation',
    'billing',
    'other',
  ]),
  subject: z.string().min(2).max(160),
  description: z.string().min(5).max(5000),
  os: z.string().max(80).optional(),
  appVersion: z.string().max(40).optional(),
});

export const staffReplySchema = z.object({
  body: z.string().min(1).max(5000),
});

export const planChangeSchema = z.object({
  planId: z.enum(['hobby', 'studio', 'team']),
  period: z.enum(['monthly', 'annual']),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type SigninInput = z.infer<typeof signinSchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
