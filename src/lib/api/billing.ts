import { authGet, authPost } from './client';
import { idempotencyKey } from './support';

export type BillingWallet = {
  balance_minor: number;
  reserved_minor: number;
  available_minor: number;
  currency: string;
  frozen: boolean;
};
export type BillingEntry = {
  id: string;
  reference: string;
  kind: string;
  delta_minor: number;
  balance_after_minor: number;
  created_at: string;
};
export type Credits = {
  available: number;
  subscription: number;
  purchased: number;
};

export const billingApi = {
  wallet: () => authGet<BillingWallet>('/api/v1/billing/wallet'),
  transactions: (offset = 0) =>
    authGet<{ items: BillingEntry[] }>(
      `/api/v1/billing/wallet/transactions?limit=100&offset=${offset}`,
    ),
  credits: () => authGet<Credits>('/api/v1/billing/credits'),
};

export type BillingOrder = {
  id: string;
  status: string;
  amount_minor: number;
  checkout_url: string | null;
  failure_code?: string | null;
  checkout_error?: string;
};
export const ordersApi = {
  fundWallet: (amountNgn: string) =>
    authPost<BillingOrder>('/api/v1/billing/orders', {
      purpose: 'wallet_funding',
      request_id: idempotencyKey(),
      amount_ngn: amountNgn,
    }),
  buyCredits: (credits: number) =>
    authPost<BillingOrder>('/api/v1/billing/orders', {
      purpose: 'credits_wallet',
      request_id: idempotencyKey(),
      expected_credits: credits,
    }),
  subscribe: (
    planId: string,
    cycle: 'monthly' | 'yearly',
    businessIds: string[],
  ) =>
    authPost<BillingOrder>('/api/v1/billing/orders', {
      purpose: 'subscription',
      request_id: idempotencyKey(),
      plan_id: planId,
      cycle,
      business_ids: businessIds,
    }),
  cancelPlan: () =>
    authPost<{ message: string; period_end: string | null }>(
      '/api/v1/billing/subscription/cancel',
    ),
  verify: (id: string) =>
    authPost<BillingOrder>(
      `/api/v1/billing/orders/${encodeURIComponent(id)}/verify`,
    ),
};
