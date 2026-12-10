export function passwordRules(value: string) {
  return [value.length >= 8, /[A-Z]/.test(value), /[^A-Za-z0-9\s]/.test(value)];
}
export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
export { normalizePhoneNumber } from '../../lib/phone';
