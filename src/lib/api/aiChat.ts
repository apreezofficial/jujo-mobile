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

export type StudioQuestion = {
  text: string;
  options?: string[];
};

export type StudioRecommendation = {
  title?: string;
  description?: string;
};

export type StudioPostDraft = {
  title?: string;
  caption?: string;
  platform?: string;
};

export type StudioReply = {
  text: string;
  questions?: StudioQuestion[];
  recommendations?: StudioRecommendation[];
  posts?: StudioPostDraft[];
  campaignPlan?: boolean;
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
    questions?: Array<
      | string
      | {
          question?: string;
          text?: string;
          prompt?: string;
          options?: string[];
          choices?: string[];
        }
    >;
    recommendations?: Array<{ title?: string; description?: string } | string>;
    posts?: Array<{ title?: string; caption?: string; platform?: string }>;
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

/** Pulls structured reply content out of a Studio run response. */
export function parseStudioReply(run: StudioRun): StudioReply {
  if (run.status === 'failed') {
    throw new Error(run.error || 'JUJO Studio could not finish that request.');
  }
  const plan = run.plan;
  if (!plan) {
    if (run.status === 'awaiting_credit_approval') {
      const credits = run.quote?.total_credits ?? 0;
      return {
        text: `This request needs **${credits} AI credit${
          credits === 1 ? '' : 's'
        }** to generate media. Open JUJO Studio on web to approve media generation, or ask me for text and strategy ideas here.`,
      };
    }
    if (PENDING_STATUSES.has(run.status)) {
      return {
        text: 'JUJO is still working on this in the background. Send a quick follow-up in a moment to check the result.',
      };
    }
    return { text: 'Done.' };
  }

  const text =
    (typeof plan.text === 'string' && plan.text.trim()) ||
    (typeof plan.summary === 'string' && plan.summary.trim()) ||
    '';

  const questions: StudioQuestion[] = [];
  if (typeof plan.question === 'string' && plan.question.trim()) {
    questions.push({ text: plan.question.trim() });
  }
  if (Array.isArray(plan.questions)) {
    for (const q of plan.questions) {
      if (typeof q === 'string' && q.trim()) {
        questions.push({ text: q.trim() });
      } else if (q && typeof q === 'object') {
        const qText = (q.question || q.text || q.prompt || '').trim();
        const opts = (q.options || q.choices || [])
          .map(o => String(o).trim())
          .filter(Boolean);
        if (qText) {
          questions.push({
            text: qText,
            ...(opts.length ? { options: opts } : {}),
          });
        }
      }
    }
  }

  const recommendations: StudioRecommendation[] = [];
  if (Array.isArray(plan.recommendations)) {
    for (const rec of plan.recommendations) {
      if (typeof rec === 'string' && rec.trim()) {
        recommendations.push({ description: rec.trim() });
      } else if (rec && typeof rec === 'object') {
        const title = rec.title?.trim();
        const description = rec.description?.trim();
        if (title || description) {
          recommendations.push({ title, description });
        }
      }
    }
  }

  const posts: StudioPostDraft[] = [];
  if (Array.isArray(plan.posts)) {
    for (const p of plan.posts) {
      if (!p) continue;
      const title = p.title?.trim();
      const caption = p.caption?.trim();
      const platform = p.platform?.trim();
      if (title || caption) {
        posts.push({ title, caption, platform });
      }
    }
  }

  const campaignPlan = Boolean(plan.campaign_proposal);
  const fallbackText =
    text ||
    (questions.length || recommendations.length || posts.length || campaignPlan
      ? ''
      : 'Done.');

  return {
    text: fallbackText,
    ...(questions.length ? { questions } : {}),
    ...(recommendations.length ? { recommendations } : {}),
    ...(posts.length ? { posts } : {}),
    ...(campaignPlan ? { campaignPlan } : {}),
  };
}

/** Pulls readable text out of a Studio run response. */
export function replyText(run: StudioRun): string {
  const parsed = parseStudioReply(run);
  const parts: string[] = [];
  if (parsed.text) parts.push(parsed.text);
  if (parsed.questions?.length) {
    parts.push(parsed.questions.map(q => q.text).join('\n'));
  }
  if (parsed.recommendations?.length) {
    parts.push(
      parsed.recommendations
        .map(r => `• ${[r.title, r.description].filter(Boolean).join(' — ')}`)
        .join('\n'),
    );
  }
  if (parsed.posts?.length) {
    parts.push(
      parsed.posts
        .map(p => [p.title, p.caption].filter(Boolean).join('\n'))
        .join('\n\n'),
    );
  }
  return parts.join('\n\n') || 'Done.';
}
