import { authGet } from './client';

export type Entitlements = {
  plan_id?: string;
  plan_family?: string;
  public_plan_id?: string;
  business_limit?: number;
  member_limit?: number;
  [key: string]: unknown;
};
export type Workspace = {
  id: string;
  name: string | null;
  status: string;
  completion_status: string;
  registration_status?: string | null;
  verification_status?: string;
  is_owner: boolean;
  available: boolean;
  permissions: string[];
  entitlements?: Entitlements;
  unavailable_reason?: string | null;
};
export type PlanInfo = { id: string; name: string; businesses: number } | null;

const PLAN_NAMES: Record<string, string> = {
  free: 'Free',
  starter: 'Starter',
  growth: 'Growth',
  pro: 'Pro',
  scale: 'Pro',
};

/* Same rule as the web: a plan is only known when the server states how many businesses it includes. */
export function planFrom(entitlements?: Entitlements): PlanInfo {
  if (!entitlements || !Number.isInteger(entitlements.business_limit))
    return null;
  const key = entitlements.public_plan_id || entitlements.plan_family || '';
  return {
    id: key,
    name: PLAN_NAMES[key] ?? 'Current plan',
    businesses: entitlements.business_limit as number,
  };
}

export const workspacesApi = {
  /** Every business this account can open, with its owner flag and plan allowance. */
  list: () => authGet<{ businesses: Workspace[] }>('/api/v1/workspaces'),
  /** The account's own plan, used for how many businesses it may add. */
  subscription: () =>
    authGet<{ entitlements?: Entitlements }>('/api/v1/billing/subscription'),
};
