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

export type ApiCollection = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  cover_image_url: string | null;
  product_count?: number;
  created_at: string;
  updated_at: string;
};

export type ApiCategory = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  product_count?: number;
  created_at: string;
  updated_at: string;
};

const biz = (id: string) => `/api/v1/businesses/${encodeURIComponent(id)}`;
const root = (id: string) => `${biz(id)}/catalogue`;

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

export const categoriesApi = {
  list: (businessId: string) =>
    authGet<{ items: ApiCategory[]; total: number }>(
      `${biz(businessId)}/product-categories?limit=100&offset=0&sort_by=created_at&sort_order=desc`,
    ),
  create: (businessId: string, name: string, description?: string | null) =>
    authPost<ApiCategory>(`${biz(businessId)}/product-categories`, {
      name: name.trim(),
      ...(description ? { description } : {}),
    }),
  patch: (businessId: string, id: string, name: string) =>
    authRequest<ApiCategory>(
      `${biz(businessId)}/product-categories/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim() }),
      },
    ),
  remove: (businessId: string, id: string) =>
    authRequest<null>(
      `${biz(businessId)}/product-categories/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    ),
};

export const collectionsApi = {
  list: (businessId: string) =>
    authGet<{ items: ApiCollection[]; total: number }>(
      `${biz(businessId)}/product-collections?limit=100&offset=0&sort_by=created_at&sort_order=desc`,
    ),
  create: (
    businessId: string,
    input: {
      name: string;
      description?: string | null;
      is_active?: boolean;
    },
  ) =>
    authPost<ApiCollection>(`${biz(businessId)}/product-collections`, {
      name: input.name.trim(),
      ...(input.description ? { description: input.description } : {}),
      is_active: input.is_active ?? true,
      display_order: 0,
    }),
  patch: (
    businessId: string,
    id: string,
    patch: { name?: string; description?: string | null; is_active?: boolean },
  ) =>
    authRequest<ApiCollection>(
      `${biz(businessId)}/product-collections/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    ),
  addProducts: (businessId: string, id: string, productIds: string[]) =>
    productIds.length
      ? authPost<ApiCollection>(
          `${biz(businessId)}/product-collections/${encodeURIComponent(id)}/products`,
          { product_ids: productIds.slice(0, 500) },
        )
      : Promise.resolve(null),
  remove: (businessId: string, id: string) =>
    authRequest<null>(
      `${biz(businessId)}/product-collections/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    ),
};
