import { authGet } from './client';

export type DashboardPeriod = 'last_7d' | 'last_30d' | 'all_time';

export type CountPair = {
  current: number;
  previous: number | null;
};

export type DashboardCounts = {
  business_id: string;
  period: DashboardPeriod;
  period_days: number | null;
  as_of: string;
  current_window: { start: string | null; end: string };
  previous_window: { start: string; end: string } | null;
  available: boolean;
  unavailable_reason: string | null;
  created: CountPair;
  published: CountPair;
  scheduled: CountPair;
  total_posts: number;
  has_published: boolean;
  has_scheduled: boolean;
};

export type DashboardAnalyticsReach = {
  reported_views_total: number | null;
  known_interactions_min: number | null;
};

const root = (id: string) => `/api/v1/businesses/${encodeURIComponent(id)}`;

export const dashboardApi = {
  counts: (businessId: string, period: DashboardPeriod = 'last_7d') =>
    authGet<DashboardCounts>(
      `${root(businessId)}/dashboard/counts?period=${encodeURIComponent(period)}`,
    ),
  reach: (businessId: string, period: DashboardPeriod = 'last_7d') => {
    const days = period === 'last_7d' ? 7 : period === 'last_30d' ? 30 : 90;
    const until = new Date();
    const since = new Date(until.getTime() - days * 86_400_000);
    const q = new URLSearchParams({
      since: since.toISOString(),
      until: until.toISOString(),
    });
    return authGet<DashboardAnalyticsReach>(
      `${root(businessId)}/posts/analytics/summary?${q.toString()}`,
    );
  },
};
