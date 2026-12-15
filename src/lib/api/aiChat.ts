import { authGet, authPost } from './client';
import { idempotencyKey } from './support';

export type StudioChatSession = {
  id: string;
  business_id?: string;
  title?: string;
};

type StudioTurnAccepted = {
  run_id: string;
  status: string;
  chat_id: string;
};

export type StudioRun = {
  run_id: string;
  chat_id: string;
  status: string;
  error?: string | null;
  plan?: {
    kind?: string;
    text?: string;
    summary?: string;
    question?: string;
    questions?: string[];
    recommendations?: Array<{ title?: string; description?: string } | string>;
    posts?: Array<{ title?: string; caption?: string }>;
    campaign_proposal?: Record<string, unknown> | null;
  } | null;
  quote?: { total_credits?: number } | null;
};

const studioRoot = (id: string) =>
  `/api/v1/businesses/${encodeURIComponent(id)}/studio`;

const PENDING_STATUSES = new Set(['queued', 'planning', 'generating']);
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sleep(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms));
}

export const aiChatApi = {
  create: (businessId: string, title = 'JUJO business conversation') =>
    authPost<StudioChatSession>(`${studioRoot(businessId)}/chats`, {
      title: title.slice(0, 255),
    }),

  send: async (
    businessId: string,
    chatId: string,
    message: string,
    options?: {
      offeringIds?: string[];
      assetIds?: string[];
      maxCredits?: number;
    },
  ): Promise<StudioRun> => {
    const cleanText = message.trim().slice(0, 6000) || 'Help me with this.';
    const offering_ids = (options?.offeringIds ?? []).filter(id =>
      UUID_RE.test(id),
    );
    const asset_ids = (options?.assetIds ?? []).filter(id => UUID_RE.test(id));
    const accepted = await authPost<StudioTurnAccepted>(
      `${studioRoot(businessId)}/chats/${encodeURIComponent(chatId)}/turns`,
      {
        request_id: idempotencyKey(),
        message: cleanText,
        ...(offering_ids.length ? { offering_ids } : {}),
        ...(asset_ids.length ? { asset_ids } : {}),
        max_credits: options?.maxCredits ?? 0,
      },
    );

    const runUrl = `${studioRoot(businessId)}/runs/${encodeURIComponent(
      accepted.run_id,
    )}`;
    let run = await authGet<StudioRun>(runUrl);
    for (let attempt = 0; attempt < 45; attempt += 1) {
      if (!PENDING_STATUSES.has(run.status)) break;
      await sleep(attempt < 8 ? 1000 : 1800);
      run = await authGet<StudioRun>(runUrl);
    }
    return run;
  },
};

/** Pulls readable text out of a Studio run response. */
export function replyText(run: StudioRun): string {
  if (run.status === 'failed') {
    throw new Error(run.error || 'JUJO Studio could not finish that request.');
  }
  const plan = run.plan;
  if (!plan) {
    if (run.status === 'awaiting_credit_approval') {
      const credits = run.quote?.total_credits ?? 0;
      return `This request needs ${credits} AI credit${credits === 1 ? '' : 's'} to generate media. Open JUJO Studio on web to approve media generation, or ask me for text/strategy ideas here.`;
    }
    if (PENDING_STATUSES.has(run.status)) {
      return 'JUJO is still working on this in the background. Send a quick follow-up in a moment to check the result.';
    }
    return 'Done.';
  }
  const parts: string[] = [];
  if (typeof plan.text === 'string' && plan.text.trim()) {
    parts.push(plan.text.trim());
  } else if (typeof plan.summary === 'string' && plan.summary.trim()) {
    parts.push(plan.summary.trim());
  }
  if (typeof plan.question === 'string' && plan.question.trim()) {
    parts.push(plan.question.trim());
  }
  if (Array.isArray(plan.questions) && plan.questions.length) {
    parts.push(plan.questions.filter(Boolean).join('\n'));
  }
  if (Array.isArray(plan.recommendations) && plan.recommendations.length) {
    const lines = plan.recommendations
      .map(rec =>
        typeof rec === 'string'
          ? `• ${rec}`
          : `• ${[rec.title, rec.description].filter(Boolean).join(' — ')}`,
      )
      .filter(Boolean);
    if (lines.length) parts.push(lines.join('\n'));
  }
  if (Array.isArray(plan.posts) && plan.posts.length) {
    const lines = plan.posts
      .map(p => [p.title, p.caption].filter(Boolean).join('\n'))
      .filter(Boolean);
    if (lines.length) parts.push(lines.join('\n\n'));
  }
  return parts.join('\n\n') || 'Done.';
}
