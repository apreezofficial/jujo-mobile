import { authPost, authRequest } from './client';
import { businessesApi } from './businesses';
import type { SetupDraft } from '../../features/onboarding/model';

const SECTORS: Record<string, string> = {
  'Agriculture and food': 'agriculture_food',
  'Retail and consumer': 'retail_consumer',
  'Fashion and beauty': 'fashion_beauty',
  'Health and wellness': 'health_wellness',
  'Technology and digital': 'technology_digital',
  'Professional and business services': 'professional_business_services',
  'Education and training': 'education_training',
  'Property and construction': 'property_construction_infrastructure',
  'Transport, finance and utilities': 'transport_finance_utilities',
  'Media, entertainment and creative': 'media_entertainment_creative',
  'Manufacturing and industrial': 'manufacturing_industrial',
  Other: 'other_not_listed',
};
const SEGMENTS: Record<string, string> = {
  Women: 'women',
  Men: 'men',
  Businesses: 'businesses',
  Families: 'families',
  'Young adults': 'young_adults',
};
const GOALS: Record<string, string> = {
  'More customers': 'more_customers',
  'Promote a product': 'promote_product',
  'More visibility': 'more_visibility',
  'Sell products': 'sell_product',
  'Improve sales': 'more_deals',
};
const REGISTRATION: Record<string, string> = {
  registered: 'registered',
  not_registered: 'not_registered',
};

type Detail = { id: string };

/** Creates (or reuses an unfinished) business and sends the whole setup draft to the server. */
export async function submitSetup(
  draft: SetupDraft,
  contact: { phone: string; email: string },
): Promise<string> {
  const existing = await businessesApi.list();
  const open = existing.businesses.find(
    b => b.completion_status !== 'completed',
  );
  const id =
    open?.id ??
    (
      await authPost<Detail>('/api/v1/businesses', {
        name: draft.businessName.trim(),
      })
    ).id;
  const payload = {
    completion_status: 'completed',
    current_step: 4,
    business: {
      name: draft.businessName.trim(),
      sector: SECTORS[draft.category] ?? 'other_not_listed',
      tagline: draft.tagline.trim() || undefined,
      brand_tone: draft.voice || undefined,
      brand_colors: draft.brandColors.length ? draft.brandColors : undefined,
      contact_phone: contact.phone || undefined,
      email: contact.email || undefined,
    },
    registration: { status: REGISTRATION[draft.registration] ?? 'not_sure' },
    customers: {
      segments: draft.customers.map(c => SEGMENTS[c]).filter(Boolean),
      other_description: draft.otherCustomers.trim() || undefined,
    },
    goals: { primary: GOALS[draft.goals[0]] },
    catalogue: draft.products.map(p => ({
      name: p.name,
      kind: 'product',
      category: p.category,
      price: p.priceMinor / 100,
      available: p.stock > 0,
      active: true,
    })),
  };
  const body = new FormData();
  body.append('payload', JSON.stringify(payload));
  await authRequest<unknown>(
    `/api/v1/businesses/${encodeURIComponent(id)}/onboarding`,
    {
      method: 'POST',
      body,
    },
  );
  return id;
}

const SETTINGS_SECTORS: Record<string, string> = {
  'Fashion and beauty': 'fashion_beauty',
  'Food and drinks': 'agriculture_food',
  'Home and living': 'retail_consumer',
  Technology: 'technology_digital',
  'Professional services': 'professional_business_services',
  Other: 'other_not_listed',
};

/** Saves the editable business profile fields through the same endpoint the web business profile uses. */
export async function saveBusinessProfile(
  businessId: string,
  v: Record<string, string>,
) {
  const clean = (s?: string) => (s && s.trim() ? s.trim() : undefined);
  const payload = {
    completion_status: 'completed',
    current_step: 4,
    business: {
      name: clean(v['Business name']),
      sector: SETTINGS_SECTORS[v['Business category']] ?? undefined,
      email: clean(v['Business email']),
      contact_phone: clean(v.Phone),
      location: clean(v['Business address']),
      description: clean(v['About your business']),
    },
  };
  const body = new FormData();
  body.append('payload', JSON.stringify(payload));
  return authRequest<unknown>(
    `/api/v1/businesses/${encodeURIComponent(businessId)}/onboarding`,
    {
      method: 'POST',
      body,
    },
  );
}
