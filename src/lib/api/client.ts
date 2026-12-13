import * as Keychain from 'react-native-keychain';
import { API_URL, REQUEST_TIMEOUT_MS } from './config';

export type Tokens = {
  access_token: string;
  refresh_token: string;
  token_type?: string;
  expires_in?: number;
};
export type UserProfile = {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  [key: string]: unknown;
};

export class ApiError extends Error {
  status: number;
  code: string;
  retryAfterSeconds?: number;
  details?: Record<string, unknown>;
  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/* Turns the backend's several error shapes into one friendly ApiError (same rules as the web app). */
function toApiError(status: number, body: unknown): ApiError {
  const b = (body ?? {}) as Record<string, unknown>;
  const detail = b.detail;
  if (typeof b.code === 'string' && typeof b.message === 'string') {
    return new ApiError(status, b.code, b.message, b);
  }
  if (typeof b.code === 'string' && !detail) {
    return new ApiError(
      status,
      b.code,
      'Something went wrong. Please try again.',
    );
  }
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
    const d = detail as Record<string, unknown>;
    return new ApiError(
      status,
      String(d.code ?? 'ERROR'),
      String(d.message ?? 'Request failed.'),
      d,
    );
  }
  if (Array.isArray(detail) && detail.length) {
    const message = String(
      (detail[0] as { msg?: string }).msg ?? 'Invalid input.',
    );
    return new ApiError(
      status,
      'VALIDATION_ERROR',
      message.replace(/^Value error, /, ''),
    );
  }
  if (typeof detail === 'string') return new ApiError(status, 'ERROR', detail);
  if (status === 429) {
    return new ApiError(
      status,
      'RATE_LIMIT_EXCEEDED',
      'Too many attempts. Please wait a minute and try again.',
    );
  }
  return new ApiError(
    status,
    'ERROR',
    'Something went wrong. Please try again.',
  );
}

/* ---- token storage: iOS Keychain / Android Keystore, never AsyncStorage ---- */
const SERVICE = 'com.jujo.session';
let memory: Tokens | null | undefined;

export async function getTokens(): Promise<Tokens | null> {
  if (memory !== undefined) return memory;
  try {
    const found = await Keychain.getGenericPassword({ service: SERVICE });
    memory = found ? (JSON.parse(found.password) as Tokens) : null;
  } catch {
    memory = null;
  }
  return memory;
}
export async function setTokens(tokens: Tokens): Promise<void> {
  memory = tokens;
  await Keychain.setGenericPassword('session', JSON.stringify(tokens), {
    service: SERVICE,
  });
}
export async function clearTokens(): Promise<void> {
  memory = null;
  try {
    await Keychain.resetGenericPassword({ service: SERVICE });
  } catch {
    /* nothing stored */
  }
}

async function send<T>(
  path: string,
  init: RequestInit,
  accessToken?: string,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body && typeof init.body === 'string')
    headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...headers, ...(init.headers as object) },
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Could not reach the server. Check your connection and try again.',
    );
  } finally {
    clearTimeout(timer);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const error = toApiError(res.status, body);
    const retry = Number(
      res.headers.get('retry-after') ||
        (body as Record<string, unknown> | null)?.retry_after,
    );
    if (Number.isFinite(retry) && retry > 0) error.retryAfterSeconds = retry;
    throw error;
  }
  return body as T;
}

export const post = <T>(path: string, data?: unknown) =>
  send<T>(path, {
    method: 'POST',
    body: data === undefined ? undefined : JSON.stringify(data),
  });

/* Concurrent 401s share one refresh call so the rotated refresh token is only used once. */
let refreshing: Promise<Tokens> | null = null;
async function refreshTokens(): Promise<Tokens> {
  const current = await getTokens();
  if (!current)
    throw new ApiError(401, 'INVALID_TOKEN', 'Please sign in again.');
  refreshing ??= post<Tokens>('/api/v1/auth/refresh', {
    refresh_token: current.refresh_token,
  })
    .then(async tokens => {
      await setTokens(tokens);
      return tokens;
    })
    .catch(async error => {
      await clearTokens();
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/* Signed-in request: adds the access token, refreshes once on 401, then retries. */
export async function authRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const tokens = await getTokens();
  if (!tokens)
    throw new ApiError(401, 'INVALID_TOKEN', 'Please sign in again.');
  try {
    return await send<T>(path, init, tokens.access_token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const fresh = await refreshTokens();
      return send<T>(path, init, fresh.access_token);
    }
    throw error;
  }
}
export const authPost = <T>(path: string, data?: unknown) =>
  authRequest<T>(path, {
    method: 'POST',
    body: data === undefined ? undefined : JSON.stringify(data),
  });
export const authGet = <T>(path: string) =>
  authRequest<T>(path, { method: 'GET' });
