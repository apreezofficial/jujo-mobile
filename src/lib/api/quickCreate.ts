import { authGet, authPost } from './client';
import { idempotencyKey } from './support';

export type OrganicPlatform = 'facebook' | 'instagram' | 'tiktok' | 'x';
export type QuickPost = {
  id: string;
  title: string;
  caption: string;
  asset_ids: string[];
  is_aigc: boolean;
  status: string;
};
export type QuickRun = {
  run_id: string;
  status: string;
  error?: string | null;
  posts: QuickPost[];
};
export type QuickContext = {
  targets: Partial<
    Record<OrganicPlatform, { connection_id: string; name: string }[]>
  >;
};

const base = (id: string) => `/api/v1/businesses/${encodeURIComponent(id)}`;

export const quickCreateApi = {
  context: (businessId: string) =>
    authGet<QuickContext>(`${base(businessId)}/quick-create/context`),
  createPost: (
    businessId: string,
    input: {
      concept: string;
      platforms: OrganicPlatform[];
      format: 'post' | 'story' | 'reel';
      asset_ids: string[];
    },
  ) =>
    authPost<{ run_id: string; status: string }>(
      `${base(businessId)}/quick-create/posts`,
      {
        request_id: idempotencyKey(),
        use_brand_identity: true,
        draft_count: 1,
        ...input,
      },
    ),
  run: (businessId: string, runId: string) =>
    authGet<QuickRun>(
      `${base(businessId)}/quick-create/runs/${encodeURIComponent(runId)}`,
    ),
  dispatch: (
    businessId: string,
    postId: string,
    targets: {
      platform: 'facebook' | 'instagram' | 'x';
      connection_id: string;
      format: 'auto';
    }[],
    scheduledAt?: string,
  ) =>
    authPost<QuickPost>(
      `${base(businessId)}/posts/${encodeURIComponent(postId)}/dispatch`,
      {
        request_id: idempotencyKey(),
        confirm: true,
        brand_claims_confirmed: true,
        targets,
        scheduled_at: scheduledAt ?? null,
      },
    ),
};

export type CampaignGoal =
  | 'website_views'
  | 'messages'
  | 'signups'
  | 'sales'
  | 'awareness';
export type CampaignInput = {
  name: string;
  concept: string;
  goal: CampaignGoal;
  budget_amount_minor: number;
  days_running: number;
  placements: ('facebook' | 'instagram')[];
  destination_url?: string;
  whatsapp_phone?: string;
  offering_id?: string;
  asset_ids: string[];
  audience: {
    countries: string[];
    location_scope: 'local' | 'country';
    location_query: string;
    age_min: number;
    age_max: number;
    audience_notes: string;
  };
  starts_at?: string;
};
export const createCampaign = (businessId: string, input: CampaignInput) =>
  authPost<{ run_id: string; status: string }>(
    `${base(businessId)}/quick-create/campaigns`,
    {
      request_id: idempotencyKey(),
      budget_mode: 'lifetime',
      currency: 'NGN',
      source_post_ids: [],
      use_ai_recommendation: false,
      use_brand_identity: true,
      ...input,
    },
  );

/** Polls a run until it finishes (about 2 minutes at most). */
export async function waitForRun(
  businessId: string,
  runId: string,
): Promise<QuickRun> {
  for (let i = 0; i < 60; i++) {
    const run = await quickCreateApi.run(businessId, runId);
    if (run.status === 'failed') {
      throw new Error(run.error || 'Could not finish creating the campaign.');
    }
    if (run.status === 'completed' || run.status === 'succeeded') return run;
    await new Promise<void>(resolve => setTimeout(resolve, 2000));
  }
  throw new Error(
    'This is taking longer than expected. Check back in a moment.',
  );
}
