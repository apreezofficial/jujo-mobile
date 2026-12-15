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
export type SubscriptionSummary = {
  status?: string;
  plan_id?: string | null;
  effective_plan_id?: string;
  effective_plan_name?: string;
  current_period_end?: string | null;
  period_end?: string | null;
  cancel_at_period_end?: boolean;
  entitlements?: {
    plan_id?: string;
    plan_family?: string;
    public_plan_id?: string;
    business_limit?: number;
    member_limit?: number;
    storage_limit_bytes?: number;
  };
};
export type CreditPackage = {
  id: string;
  credits: number;
  amount_minor: number;
  label?: string;
};

export const billingApi = {
  wallet: () => authGet<BillingWallet>('/api/v1/billing/wallet'),
  transactions: (offset = 0) =>
    authGet<{ items: BillingEntry[] }>(
      `/api/v1/billing/wallet/transactions?limit=100&offset=${offset}`,
    ),
  credits: () => authGet<Credits>('/api/v1/billing/credits'),
  subscription: () => authGet<SubscriptionSummary>('/api/v1/billing/subscription'),
  creditPackages: () =>
    authGet<{ packages?: CreditPackage[]; items?: CreditPackage[] }>(
      '/api/v1/billing/credits/packages',
    ),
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
  fundWallet: (amountNgn: string, billingEmail?: string) =>
    authPost<BillingOrder>('/api/v1/billing/orders', {
      purpose: 'wallet_funding',
      request_id: idempotencyKey(),
      amount_ngn: amountNgn,
      ...(billingEmail ? { billing_email: billingEmail } : {}),
    }),
  buyCredits: (
    credits: number,
    options?: { packageId?: string; expectedAmountMinor?: number },
  ) =>
    authPost<BillingOrder>('/api/v1/billing/orders', {
      purpose: 'credits_wallet',
      request_id: idempotencyKey(),
      ...(options?.packageId ? { package_id: options.packageId } : {}),
      ...(options?.expectedAmountMinor !== undefined
        ? {
            expected_credits: credits,
            expected_amount_minor: options.expectedAmountMinor,
          }
        : {}),
    }),
  subscribe: (
    planId: string,
    cycle: 'monthly' | 'yearly',
    businessIds: string[],
    billingEmail?: string,
  ) =>
    authPost<BillingOrder>('/api/v1/billing/orders', {
      purpose: 'subscription',
      request_id: idempotencyKey(),
      plan_id: planId,
      cycle,
      business_ids: businessIds,
      ...(billingEmail ? { billing_email: billingEmail } : {}),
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
