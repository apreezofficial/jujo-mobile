import { authGet, authPost } from './client';
import { idempotencyKey } from './support';

export type InboxContact = {
  id: string;
  display_name: string | null;
  phone: string | null;
  first_message_at: string | null;
  last_message_at: string | null;
};
export type InboxConversation = {
  id: string;
  channel: string;
  contact_id: string;
  contact: InboxContact;
  latest_message_preview: string | null;
  unread_count: number;
  first_message_at: string;
  last_message_at: string;
  campaign: { id: string; name: string } | null;
};
export type InboxMessage = {
  id: string;
  kind: string;
  text: string | null;
  attachments: unknown[];
  direction: string;
  status: string;
  sent_at: string | null;
  created_at: string;
};

const root = (id: string) =>
  `/api/v1/businesses/${encodeURIComponent(id)}/inbox/threads`;

function normalizeMessage(raw: Partial<InboxMessage>): InboxMessage {
  return {
    id: raw.id || `m-${Date.now()}`,
    kind: raw.kind || 'text',
    text: raw.text ?? null,
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    direction: raw.direction || 'outbound',
    status: raw.status || 'sent',
    sent_at: raw.sent_at ?? null,
    created_at: raw.created_at || new Date().toISOString(),
  };
}

export const inboxApi = {
  conversations: (businessId: string) =>
    authGet<{ conversations: InboxConversation[] }>(
      `${root(businessId)}?filter=all&limit=50`,
    ),
  thread: async (businessId: string, id: string) => {
    const res = await authGet<{
      conversation: InboxConversation;
      messages?: InboxMessage[];
    }>(`${root(businessId)}/${encodeURIComponent(id)}/messages?limit=100`);
    return {
      conversation: res.conversation,
      messages: Array.isArray(res.messages)
        ? res.messages.map(normalizeMessage)
        : [],
    };
  },
  markRead: (businessId: string, id: string) =>
    authPost<unknown>(`${root(businessId)}/${encodeURIComponent(id)}/read`, {}),
  send: async (businessId: string, id: string, text: string) => {
    const res = await authPost<
      InboxMessage | { message?: InboxMessage; replayed?: boolean }
    >(`${root(businessId)}/${encodeURIComponent(id)}/messages`, {
      client_request_id: idempotencyKey(),
      text,
    });
    const unwrapped =
      res && typeof res === 'object' && 'message' in res && res.message
        ? res.message
        : (res as Partial<InboxMessage>);
    return normalizeMessage({
      ...unwrapped,
      text: unwrapped?.text ?? text,
      direction: unwrapped?.direction ?? 'outbound',
    });
  },
  suggest: (businessId: string, id: string) =>
    authPost<{ reply: string | null; status: string }>(
      `${root(businessId)}/${encodeURIComponent(id)}/suggested-replies`,
      { instruction: '' },
    ),
};
