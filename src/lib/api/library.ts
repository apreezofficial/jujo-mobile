import { authGet, authRequest } from './client';

export type LibraryAsset = {
  id: string;
  mime_type: string;
  source: string;
  byte_size: number;
  created_at: string;
};
export type LibraryPost = {
  id: string;
  title: string;
  caption: string;
  status: string;
  asset_ids: string[];
  created_at?: string;
  deliveries?: { platform: string; status: string }[];
};

const root = (id: string) => `/api/v1/businesses/${encodeURIComponent(id)}`;

export const libraryApi = {
  media: (businessId: string) =>
    authGet<{ assets: LibraryAsset[] }>(
      `${root(businessId)}/media?limit=30&offset=0`,
    ),
  access: (businessId: string, asset: string) =>
    authGet<{ url: string }>(
      `${root(businessId)}/media/${encodeURIComponent(asset)}/access`,
    ),
  upload: (
    businessId: string,
    file: { uri: string; name: string; type: string },
  ) => {
    const data = new FormData();
    data.append('file', file as unknown as Blob);
    return authRequest<LibraryAsset>(`${root(businessId)}/media/uploads`, {
      method: 'POST',
      body: data,
    });
  },
  posts: (businessId: string) =>
    authGet<{ posts: LibraryPost[] }>(
      `${root(businessId)}/posts?limit=50&offset=0`,
    ),
};
