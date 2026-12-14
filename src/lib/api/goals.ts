import { authGet, authPost } from './client';

export type GoalMetric =
  | 'customers'
  | 'sales'
  | 'revenue_ngn'
  | 'leads'
  | 'whatsapp_enquiries'
  | 'posts_published'
  | 'ad_inquiries'
  | 'ad_sales'
  | 'custom';
export type BusinessGoal = {
  id: string;
  title: string;
  description: string;
  metric: GoalMetric;
  status: 'active' | 'paused' | 'completed' | 'archived';
  featured: boolean;
  start_at: string;
  due_at: string;
  current_value: number;
  target_value: number;
  remaining_value: number;
  progress_percent: number;
  days_remaining: number;
  pace: string;
};
export type GoalSuggestion = {
  code: string;
  goal_id: string;
  goal_title: string;
  title: string;
  description: string;
  reason: string;
  href: string;
};

const base = (businessId: string) =>
  `/api/v1/businesses/${encodeURIComponent(businessId)}/goals`;

export const goalsApi = {
  list: (businessId: string, archived = false) =>
    authGet<{ goals: BusinessGoal[]; total: number; needs_goal: boolean }>(
      `${base(businessId)}${archived ? '?include_archived=true' : ''}`,
    ),
  create: (
    businessId: string,
    data: {
      title: string;
      description: string;
      metric: GoalMetric;
      target_value: number;
      due_at: string;
      featured: boolean;
      tracking_mode?: 'manual' | 'inbox';
    },
  ) => authPost<BusinessGoal>(base(businessId), data),
  recommendations: (businessId: string, surface = 'dashboard') =>
    authGet<{ items: GoalSuggestion[] }>(
      `${base(businessId)}/recommendations?surface=${encodeURIComponent(
        surface,
      )}`,
    ),
  snooze: (businessId: string, item: GoalSuggestion, days = 7) =>
    authPost<{ snoozed_until: string }>(
      `${base(businessId)}/${encodeURIComponent(
        item.goal_id,
      )}/recommendations/${encodeURIComponent(item.code)}/snooze`,
      { days },
    ),
};
