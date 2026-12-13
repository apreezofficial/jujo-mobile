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
  location?: string | null;
  is_lead?: boolean;
  tags?: string[];
  channel?: string | null;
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
};
