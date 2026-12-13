import { authGet, authPost, authRequest } from './client';
import { idempotencyKey } from './support';

export type Offering = {
  id: string;
  name: string;
  reference: string | null;
  kind: 'product' | 'service';
  description: string | null;
  category: string | null;
  price: string | number | null;
  currency: string;
  available: boolean;
  active: boolean;
  updated_at: string;
};
export type OfferingInput = {
  name: string;
  kind: 'product' | 'service';
  description: string | null;
  category: string | null;
  available: boolean;
  active: boolean;
  reference: string | null;
  price: number | null;
};

const root = (id: string) =>
  `/api/v1/businesses/${encodeURIComponent(id)}/catalogue`;

export const catalogueApi = {
  list: (businessId: string) =>
    authGet<{ items: Offering[]; total: number }>(
      `${root(businessId)}?limit=100&offset=0`,
    ),
  create: (businessId: string, item: OfferingInput) =>
    authPost<Offering>(root(businessId), {
      request_id: idempotencyKey(),
      ...item,
    }),
  patch: (businessId: string, id: string, changes: Partial<OfferingInput>) =>
    authRequest<Offering>(`${root(businessId)}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(changes),
    }),
  remove: (businessId: string, id: string) =>
    authRequest<null>(`${root(businessId)}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
