import { authGet, authPost, authRequest } from './client';

export type Platform = {
  id: string;
  name?: string;
  label?: string;
  connected: boolean;
};
export type MetaConnection = {
  id: string;
  page_name: string;
  instagram_connected: boolean;
  instagram_username: string | null;
};
export type XConnection = {
  id: string;
  username?: string;
  display_name?: string;
};

const root = (id: string) =>
  `/api/v1/businesses/${encodeURIComponent(id)}/connections`;

export const connectionsApi = {
  catalog: (businessId: string) =>
    authGet<{ platforms: Platform[] }>(root(businessId)),
  meta: (businessId: string) =>
    authGet<{ connections: MetaConnection[] }>(`${root(businessId)}/meta`),
  x: (businessId: string) =>
    authGet<{ connections: XConnection[] }>(`${root(businessId)}/x`),
  authorize: (businessId: string, provider: 'meta' | 'x' | 'tiktok') =>
    authPost<{ authorization_url: string }>(
      `${root(businessId)}/${provider}/authorize`,
    ),
  disconnectMeta: (businessId: string, id: string) =>
    authRequest<null>(`${root(businessId)}/meta/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  disconnectX: (businessId: string, id: string) =>
    authRequest<null>(`${root(businessId)}/x/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  disconnectTiktok: (businessId: string) =>
    authRequest<null>(`${root(businessId)}/tiktok`, { method: 'DELETE' }),
};
