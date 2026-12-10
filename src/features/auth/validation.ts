export function passwordRules(value: string) {
  return [value.length >= 8, /[A-Z]/.test(value), /[^A-Za-z0-9\s]/.test(value)];
}
export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
export function validPhone(value: string) {
  const digits = value.replace(/\D/g, '');
  return /^(0[789]\d{9}|[789]\d{9}|234[789]\d{9})$/.test(digits);
}
