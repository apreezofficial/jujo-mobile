import { authGet } from './client';

export type BusinessSummary = {
  id: string;
  name: string;
  completion_status?: string;
  [key: string]: unknown;
};
export const businessesApi = {
  list: () => authGet<{ businesses: BusinessSummary[]; total: number }>('/api/v1/businesses'),
};
