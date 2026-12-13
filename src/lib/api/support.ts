import { authGet, authPost, authRequest } from './client';

export type TicketStatus =
  | 'open'
  | 'in_progress'
  | 'awaiting_response'
  | 'resolved'
  | 'closed'
  | 'reopened';
export type SupportCategory = {
  slug: string;
  name: string;
  description: string;
  is_active: boolean;
};
export type SupportTicket = {
  id: string;
  reference: string;
  subject: string;
  description: string;
  category_slug: string;
  status: TicketStatus;
  status_label: string;
  version: number;
  created_at: string;
  last_activity_at: string;
};
export type SupportMessage = {
  id: string;
  sequence: number;
  kind: 'customer' | 'support' | 'system' | 'internal';
  body: string;
  created_at: string;
  sender_name?: string | null;
};

const ROOT = '/api/v1/support';
/* Random id the server uses to ignore an accidental double send. */
export const idempotencyKey = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

export const supportApi = {
  categories: () => authGet<{ items: SupportCategory[] }>(`${ROOT}/categories`),
  tickets: () =>
    authGet<{ items: SupportTicket[] }>(`${ROOT}/tickets?page_size=50`),
  create: (body: {
    subject: string;
    description: string;
    category_slug: string;
    business_id?: string | null;
  }) =>
    authPost<SupportTicket>(`${ROOT}/tickets`, {
      ...body,
      idempotency_key: idempotencyKey(),
    }),
  messages: (id: string) =>
    authGet<{ items: SupportMessage[] }>(
      `${ROOT}/tickets/${encodeURIComponent(id)}/messages`,
    ),
  send: (id: string, text: string) =>
    authPost<SupportMessage>(
      `${ROOT}/tickets/${encodeURIComponent(id)}/messages`,
      {
        body: text,
        idempotency_key: idempotencyKey(),
      },
    ),
  confirmResolution: (id: string, version: number) =>
    authPost<SupportTicket>(
      `${ROOT}/tickets/${encodeURIComponent(id)}/confirm-resolution`,
      { version },
    ),
  reopen: (id: string, version: number) =>
    authPost<SupportTicket>(
      `${ROOT}/tickets/${encodeURIComponent(id)}/reopen`,
      { version },
    ),
};
export { authRequest };
