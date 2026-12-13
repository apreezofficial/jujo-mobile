import { authGet } from './client';

export type TeamMember = {
  user_id: string;
  name: string;
  roles: (string | { id: string; name: string })[];
  status: string;
  is_owner: boolean;
};
export type TeamInvitation = {
  id: string;
  full_name: string;
  email: string;
  status: string;
};

export const teamApi = {
  get: (businessId: string) =>
    authGet<{
      members: TeamMember[];
      invitations: TeamInvitation[];
      quota?: unknown;
    }>(`/api/v1/businesses/${encodeURIComponent(businessId)}/team`),
};
