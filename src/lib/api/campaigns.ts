import { authGet, authPost } from './client';

export type CampaignPlan = {
  id: string;
  status: string;
  snapshot_sha256: string;
  snapshot: {
    name: string;
    placements?: string[];
    budget_amount_minor: number;
    currency: string;
    starts_at: string;
    ends_at: string;
  };
  metrics_summary?: {
    spend: string | null;
    impressions: number | null;
    reach: number | null;
    clicks: number | null;
  } | null;
};

const base = (id: string) => `/api/v1/businesses/${encodeURIComponent(id)}/ads`;

export const campaignsApi = {
  list: (businessId: string) =>
    authGet<{ campaigns: CampaignPlan[] }>(
      `${base(businessId)}/campaign-plans?limit=50&offset=0`,
    ),
  pause: (businessId: string, plan: CampaignPlan, requestId: string) =>
    authPost<{ status: string }>(
      `${base(businessId)}/campaign-plans/${encodeURIComponent(plan.id)}/pause`,
      {
        request_id: requestId,
        confirm: true,
        snapshot_sha256: plan.snapshot_sha256,
      },
    ),
};
