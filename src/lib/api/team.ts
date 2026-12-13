import { authGet, authPost } from './client';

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

export type TeamRole = { id: string; name: string };
export const inviteMember = async (
  businessId: string,
  input: { full_name: string; email: string; role: string },
) => {
  const base = `/api/v1/businesses/${encodeURIComponent(businessId)}`;
  const roles = await authGet<TeamRole[]>(`${base}/team/roles`);
  const role = roles.find(
    r => r.name.toLowerCase() === input.role.toLowerCase(),
  );
  if (!role)
    throw new Error(`The role "${input.role}" is not available on your plan.`);
  const op = await authPost<{ request_id: string }>(`${base}/operations`, {
    action: 'team_invitation',
  });
  return authPost<{ id: string; status: string }>('/api/v1/team/invitations', {
    full_name: input.full_name,
    email: input.email,
    businesses: [{ business_id: businessId, role_ids: [role.id] }],
    request_id: op.request_id,
  });
};
