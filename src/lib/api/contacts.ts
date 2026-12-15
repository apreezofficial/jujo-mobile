import { authGet, authPost, authRequest } from './client';

export type ApiContact = {
  id: string;
  full_name: string;
  handle: string | null;
  phone: string | null;
  channel: string | null;
  location: string | null;
  is_lead: boolean;
  tags: string[];
  source: string | null;
  first_message_at: string | null;
  last_message_at: string | null;
  created_at: string;
};
export type ContactInput = {
  full_name: string;
  handle?: string | null;
  phone?: string | null;
  phone_country?: string;
  location?: string | null;
  is_lead?: boolean;
  tags?: string[];
  channel?: string | null;
};

export type ContactImportResponse = {
  dry_run: boolean;
  total: number;
  counts: {
    created: number;
    updated: number;
    skipped: number;
    invalid: number;
  };
};

const root = (id: string) =>
  `/api/v1/businesses/${encodeURIComponent(id)}/contacts`;

export const contactsApi = {
  list: (businessId: string, q = '') =>
    authGet<{ contacts: ApiContact[]; total: number }>(
      `${root(businessId)}?q=${encodeURIComponent(
        q,
      )}&saved_only=true&limit=100&offset=0`,
    ),
  create: (businessId: string, data: ContactInput) =>
    authPost<ApiContact>(root(businessId), data),
  patch: (businessId: string, id: string, data: Partial<ContactInput>) =>
    authRequest<ApiContact>(`${root(businessId)}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  remove: (businessId: string, id: string) =>
    authRequest<unknown>(`${root(businessId)}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  importCsv: (
    businessId: string,
    payload: {
      csv_text: string;
      dry_run?: boolean;
      duplicate_policy?: 'skip' | 'update';
      phone_country?: string;
    },
  ) =>
    authPost<ContactImportResponse>(`${root(businessId)}/import`, {
      csv_text: payload.csv_text,
      dry_run: payload.dry_run ?? false,
      duplicate_policy: payload.duplicate_policy ?? 'skip',
      phone_country: payload.phone_country ?? 'NG',
    }),
};
