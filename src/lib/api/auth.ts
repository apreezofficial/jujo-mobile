import { normalizePhoneNumber } from '../phone';
import { ApiError, authGet, clearTokens, getTokens, post, setTokens, type Tokens, type UserProfile } from './client';
import type { CountryCode } from 'libphonenumber-js/max';

const AUTH = '/api/v1/auth';
export type Channel = 'sms' | 'email' | 'whatsapp';
export type OtpPurpose = 'account_verification' | 'change_password' | 'password_reset';
type Message = { message: string };

/* Same rules as the web app: an "@" means email, anything else must be a valid phone number. */
export function identifierForApi(input: string, country: CountryCode = 'NG'): string {
  const value = input.trim();
  if (value.includes('@')) return value;
  const number = normalizePhoneNumber(value, country);
  if (!number) throw new ApiError(0, 'INVALID_PHONE', 'Enter a valid phone number for the selected country.');
  return number;
}

function clean(user: UserProfile): UserProfile {
  return { ...user, email: user.email || '', phone_number: user.phone_number || '' };
}

export const authApi = {
  signUp(data: { full_name: string; phone: string; country: CountryCode; password: string; email?: string }) {
    const phone_number = normalizePhoneNumber(data.phone, data.country);
    if (!phone_number) throw new ApiError(0, 'INVALID_PHONE', 'Enter a valid phone number for the selected country.');
    return post<Message & { user_id: string; expires_in?: number; available_channels?: Channel[]; next_step?: string }>(`${AUTH}/signup`, {
      full_name: data.full_name.trim(),
      ...(data.email?.trim() ? { email: data.email.trim() } : {}),
      phone_number,
      password: data.password,
      confirm_password: data.password,
    });
  },

  async signIn(identifier: string, password: string, country: CountryCode = 'NG') {
    const res = await post<{ tokens: Tokens; user: UserProfile }>(`${AUTH}/signin`, {
      email_or_phone_number: identifierForApi(identifier, country),
      password,
    });
    await setTokens(res.tokens);
    return clean(res.user);
  },

  async verifyOtp(identifier: string, otp_code: string, purpose: OtpPurpose, country: CountryCode = 'NG') {
    const res = await post<{ success: boolean; message: string; tokens?: Tokens | null; user?: UserProfile | null }>(`${AUTH}/verify-otp`, {
      email_or_phone_number: identifierForApi(identifier, country),
      otp_code,
      purpose,
    });
    if (res.tokens) await setTokens(res.tokens);
    return { ...res, user: res.user ? clean(res.user) : null };
  },

  resendOtp: (identifier: string, purpose: OtpPurpose, channel?: Channel, country: CountryCode = 'NG') =>
    post<Message & { channel?: Channel; masked_destination?: string; resend_after?: number; expires_in?: number }>(`${AUTH}/resend-otp`, {
      email_or_phone_number: identifierForApi(identifier, country),
      purpose,
      ...(channel ? { channel } : {}),
    }),

  forgotPassword: (identifier: string, country: CountryCode = 'NG') =>
    post<Message>(`${AUTH}/forgot-password`, { email_or_phone_number: identifierForApi(identifier, country) }),

  resetPassword: (data: { identifier: string; otp_code: string; password: string; country?: CountryCode }) =>
    post<Message>(`${AUTH}/reset-password`, {
      email_or_phone_number: identifierForApi(data.identifier, data.country ?? 'NG'),
      otp_code: data.otp_code,
      new_password: data.password,
      confirm_new_password: data.password,
    }),

  async me() {
    return clean(await authGet<UserProfile>(`${AUTH}/me`));
  },

  hasSession: async () => !!(await getTokens()),
  async signOut() {
    const tokens = await getTokens();
    try {
      if (tokens) await post(`${AUTH}/sign-out`, { refresh_token: tokens.refresh_token });
    } catch {
      /* the local session is cleared either way */
    }
    await clearTokens();
  },
};
export { ApiError };
