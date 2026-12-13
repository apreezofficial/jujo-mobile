import { authPost } from './client';

type ChatSession = { id: string };
type ChatReply = {
  id: string;
  role: string;
  content: Record<string, unknown> | string;
};

const root = (id: string) =>
  `/api/v1/businesses/${encodeURIComponent(id)}/ai/chats`;

export const aiChatApi = {
  create: (businessId: string, title?: string) =>
    authPost<ChatSession>(root(businessId), title ? { title } : {}),
  send: (businessId: string, chatId: string, message: string) =>
    authPost<ChatReply>(
      `${root(businessId)}/${encodeURIComponent(chatId)}/messages`,
      { message },
    ),
};

/** Pulls the readable text out of the assistant's reply, whatever shape it comes in. */
export function replyText(reply: ChatReply): string {
  const c = reply.content;
  if (typeof c === 'string') return c;
  for (const key of ['text', 'message', 'content', 'reply']) {
    const v = c[key];
    if (typeof v === 'string' && v.trim()) return v;
  }
  return 'Done.';
}
