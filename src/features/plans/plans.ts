export type BillingCycle = 'monthly' | 'yearly';
export type PlanId = 'free' | 'starter' | 'growth' | 'pro';
export type Plan = {
  id: PlanId;
  name: string;
  description?: string;
  monthly: number;
  yearly: number;
  features: string[];
  featured?: boolean;
};
// UI catalogue: monthly content follows the supplied references; annual prices
// match the web's PLAN_CARDS. These are not live checkout product IDs.
export const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    description: 'Start free',
    monthly: 0,
    yearly: 0,
    features: [
      '1 business workspace',
      'Business advice',
      'Research and resources tools',
      'Facebook only account connection',
      '50mb storage space',
      '1 member',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    description: 'Build a consistent foundation for your business.',
    monthly: 10000,
    yearly: 96000,
    features: [
      '150 AI credits per month',
      '2 business workspace',
      'Unlimited posts',
      'Unlimited campaign',
      'Research and resources tools',
      'Wallet access',
      'Facebook and Tiktok account connection',
      'Limited branding templates',
      'General analytics',
      '2gb storage space',
      '5 members',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    monthly: 20000,
    yearly: 192000,
    featured: true,
    features: [
      '350 AI credits',
      '5 business workspaces',
      'Business advice and content workspace',
      'Unlimited posts',
      'Post scheduling tool',
      'Unlimited campaign',
      'Wallet access',
      'Research and resources tools',
      'Facebook, Instagram, Tiktok, X connection (All)',
      'Limited branding templates',
      'Advanced analytics',
      '5gb storage space',
      '10 members',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'For busy, established businesses',
    monthly: 40000,
    yearly: 384000,
    features: [
      '600 AI credits per month',
      '10 business workspace',
      'Business advice and content workspace',
      'Unlimited posts',
      'Unlimited campaign',
      'Post scheduling tool',
      'Research and resources tools',
      'All social connections',
      'Unlimited branding templates',
      'Advanced analytics',
      '10gb storage space',
      '20 members',
    ],
  },
];
export function formatPlanPrice(plan: Plan, cycle: BillingCycle) {
  return `₦${plan[cycle].toLocaleString('en-NG')}`;
}

/* Business workspaces each plan includes (the same limits as the web app). */
export const businessLimit: Record<PlanId, number> = {
  free: 1,
  starter: 2,
  growth: 5,
  pro: 10,
};
