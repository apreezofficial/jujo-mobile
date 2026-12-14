import { authGet } from './client';
import { goalsApi, type BusinessGoal, type GoalSuggestion } from './goals';

export type Range = '7' | '30' | '90';
export type Platform = 'all' | 'instagram' | 'tiktok' | 'facebook' | 'x';

type Group = {
  platform: string;
  format: string | null;
  published_deliveries: number;
  totals: Record<string, number | null>;
  known_interactions_min: number | null;
  known_interactions_coverage: number;
};
export type Snapshot = {
  since: string;
  until: string;
  total_posts_created: number;
  total_published_posts: number;
  reported_views_total: number | null;
  reported_views_coverage: number;
  known_interactions_min: number | null;
  known_interactions_coverage: number;
  latest_observed_at: string | null;
  views_by_platform: {
    platform: string;
    views_count: number;
    coverage: number;
  }[];
  performance_by_platform_and_format: Group[];
  engagement_trends?: {
    date: string;
    platform: string;
    observed_lifetime_engagements: number | null;
  }[];
};
export type PostRow = {
  id: string;
  title: string;
  channels: string[];
  format: string;
  views: number | null;
  interactions: number | null;
};
export type Bundle = {
  now: Snapshot;
  before: Snapshot | null;
  posts: PostRow[];
  goals: BusinessGoal[];
  ideas: GoalSuggestion[];
  days: number;
};

type RawPost = {
  id: string;
  title: string;
  deliveries?: {
    platform: string;
    status: string;
    format?: string | null;
    post_format?: string | null;
  }[];
  engagement_summary?: Record<string, number | null | undefined>;
};

const root = (id: string) => `/api/v1/businesses/${encodeURIComponent(id)}`;
const known = (...v: (number | null | undefined)[]) => {
  const k = v.filter((x): x is number => typeof x === 'number');
  return k.length ? k.reduce((a, b) => a + b, 0) : null;
};

function summary(id: string, days: number, platform: Platform, end: Date) {
  const since = new Date(end.getTime() - days * 86_400_000).toISOString();
  const q = new URLSearchParams({ since, until: end.toISOString() });
  if (platform !== 'all') q.set('platform', platform);
  return authGet<Snapshot>(`${root(id)}/posts/analytics/summary?${q}`);
}

export async function loadPerformance(
  businessId: string,
  range: Range,
  platform: Platform,
): Promise<Bundle> {
  const days = Number(range);
  const now = new Date();
  const [cur, prev, posts, goals, ideas] = await Promise.all([
    summary(businessId, days, platform, now),
    summary(
      businessId,
      days,
      platform,
      new Date(now.getTime() - days * 86_400_000),
    ).catch(() => null),
    authGet<{ posts: RawPost[] }>(
      `${root(businessId)}/posts?limit=100&offset=0`,
    ).catch(() => ({ posts: [] as RawPost[] })),
    goalsApi
      .list(businessId, true)
      .catch(() => ({ goals: [] as BusinessGoal[] })),
    goalsApi
      .recommendations(businessId)
      .catch(() => ({ items: [] as GoalSuggestion[] })),
  ]);
  return {
    now: cur,
    before: prev,
    days,
    goals: goals.goals,
    ideas: ideas.items,
    posts: posts.posts.map(p => {
      const live = (p.deliveries ?? []).filter(d => d.status === 'published');
      const e = p.engagement_summary ?? {};
      return {
        id: p.id,
        title: p.title || 'Untitled post',
        channels: [...new Set(live.map(d => d.platform))],
        format: live[0]?.post_format || live[0]?.format || 'post',
        views: (e.views_count as number | null | undefined) ?? null,
        interactions:
          (e.engagement_count as number | null | undefined) ??
          known(e.likes_count, e.comments_count, e.shares_count, e.saves_count),
      };
    }),
  };
}

/* ----------------------------------------------------------------- derived */
export const ORDER = ['instagram', 'tiktok', 'facebook', 'x'];
export const COLOR: Record<string, string> = {
  instagram: '#2F6A34',
  tiktok: '#3B72B8',
  facebook: '#D98D3A',
  x: '#BDC4BE',
};
export const nameOf = (p: string, twitter = true) =>
  ((
    {
      instagram: 'Instagram',
      tiktok: 'TikTok',
      facebook: 'Facebook',
      x: twitter ? 'Twitter' : 'X',
    } as Record<string, string>
  )[p] ?? p);
export const cap = (f: string) =>
  f.charAt(0).toUpperCase() + f.slice(1).replace(/_/g, ' ');
export const fmt = (v: number | null | undefined) =>
  typeof v === 'number' ? v.toLocaleString('en-NG') : 'Not measured';

export function change(
  now: number | null,
  before: number | null,
  days: number,
) {
  if (now === null || before === null) return 'No earlier period to compare';
  if (before === 0)
    return now > 0
      ? `Up from 0 on the ${days} days before`
      : `Same as the ${days} days before`;
  const pct = Math.round(((now - before) / before) * 100);
  if (!pct) return `Same as the ${days} days before`;
  return `${pct > 0 ? 'Up' : 'Down'} ${Math.abs(
    pct,
  )}% on the ${days} days before`;
}
export const rate = (s: Snapshot) =>
  s.reported_views_total && s.known_interactions_min !== null
    ? (s.known_interactions_min / s.reported_views_total) * 100
    : null;

export type FormatRow = {
  format: string;
  deliveries: number;
  interactions: number | null;
  measured: number;
};
export function byFormat(s: Snapshot): FormatRow[] {
  const m = new Map<string, FormatRow>();
  for (const g of s.performance_by_platform_and_format) {
    const k = (g.format || 'post').toLowerCase();
    const r = m.get(k) ?? {
      format: k,
      deliveries: 0,
      interactions: null,
      measured: 0,
    };
    r.deliveries += g.published_deliveries;
    if (g.known_interactions_min !== null) {
      r.interactions = (r.interactions ?? 0) + g.known_interactions_min;
      r.measured += g.known_interactions_coverage;
    }
    m.set(k, r);
  }
  return [...m.values()].sort((a, b) => b.deliveries - a.deliveries);
}
export const average = (r: { interactions: number | null; measured: number }) =>
  r.interactions !== null && r.measured ? r.interactions / r.measured : null;

export type PlatRow = {
  platform: string;
  deliveries: number;
  views: number | null;
  interactions: number | null;
  measured: number;
};
export function byPlatform(s: Snapshot): PlatRow[] {
  const m = new Map<string, PlatRow>();
  for (const g of s.performance_by_platform_and_format) {
    const r = m.get(g.platform) ?? {
      platform: g.platform,
      deliveries: 0,
      views: null,
      interactions: null,
      measured: 0,
    };
    r.deliveries += g.published_deliveries;
    const v = g.totals?.views_count;
    if (typeof v === 'number') r.views = (r.views ?? 0) + v;
    if (g.known_interactions_min !== null) {
      r.interactions = (r.interactions ?? 0) + g.known_interactions_min;
      r.measured += g.known_interactions_coverage;
    }
    m.set(g.platform, r);
  }
  return [...m.values()].sort(
    (a, b) => ORDER.indexOf(a.platform) - ORDER.indexOf(b.platform),
  );
}

export function weekly(s: Snapshot) {
  const since = Date.parse(s.since);
  const W = 7 * 86_400_000;
  const n = Math.max(1, Math.ceil((Date.parse(s.until) - since) / W));
  const vals = new Map<string, number>();
  for (const p of s.engagement_trends ?? []) {
    if (p.observed_lifetime_engagements === null) continue;
    const i = Math.min(
      n - 1,
      Math.max(0, Math.floor((Date.parse(p.date) - since) / W)),
    );
    const k = `${i}|${p.platform}|${p.date}`;
    vals.set(k, (vals.get(k) ?? 0) + p.observed_lifetime_engagements);
  }
  const grid = Array.from(
    { length: n },
    () => new Map<string, { date: string; value: number }>(),
  );
  for (const [k, value] of vals) {
    const [i, plat, date] = k.split('|');
    const prev = grid[+i].get(plat);
    if (!prev || date > prev.date) grid[+i].set(plat, { date, value });
  }
  return grid.map((g, i) => {
    const parts = ORDER.map(p => ({
      platform: p,
      value: g.get(p)?.value ?? 0,
    }));
    return {
      label: `W${i + 1}`,
      parts,
      total: parts.reduce((a, b) => a + b.value, 0),
    };
  });
}

export function timePassed(g: BusinessGoal, now = Date.now()) {
  const span = Date.parse(g.due_at) - Date.parse(g.start_at);
  return span > 0
    ? Math.min(100, Math.max(0, ((now - Date.parse(g.start_at)) / span) * 100))
    : 100;
}
export function goalState(g: BusinessGoal): 'Behind' | 'On track' | 'Ahead' {
  const reached = Math.min(100, g.progress_percent);
  const passed = timePassed(g);
  if (g.pace === 'behind' || g.pace === 'overdue' || reached + 5 < passed)
    return 'Behind';
  return reached > passed + 15 ? 'Ahead' : 'On track';
}
export const dayMonth = (iso: string) =>
  new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
