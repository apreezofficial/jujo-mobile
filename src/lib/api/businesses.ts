import { authGet, authRequest } from './client';

export type BusinessSummary = {
  id: string;
  name: string;
  completion_status?: string;
  [key: string]: unknown;
};
export const businessesApi = {
  list: () =>
    authGet<{ businesses: BusinessSummary[]; total: number }>(
      '/api/v1/businesses',
    ),
};

export type BusinessDetail = BusinessSummary & {
  profile: Record<string, unknown>;
};
export const businessDetail = (id: string) =>
  authGet<BusinessDetail>(`/api/v1/businesses/${encodeURIComponent(id)}`);

/** Maps the server profile snapshot onto the labels the profile pages show. */
export function profileValues(detail: BusinessDetail): Record<string, string> {
  const raw = detail.profile ?? {};
  const b = ((raw.business as Record<string, unknown> | undefined) ??
    raw) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  const sector = text(b.sector).replace(/_/g, ' ');
  const out: Record<string, string> = {
    'Business name': detail.name || text(b.name),
    'Business category': sector
      ? sector.charAt(0).toUpperCase() + sector.slice(1)
      : '',
    'Business email': text(b.email),
    Phone: text(b.contact_phone),
    'Business address': text(b.location),
    'About your business': text(b.description),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}

export const renameBusiness = (id: string, name: string) =>
  authRequest<BusinessDetail>(`/api/v1/businesses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
