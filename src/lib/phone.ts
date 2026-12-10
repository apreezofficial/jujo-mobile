import {
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/max';

// Same strict E.164 boundary as the web app, with the user's selected country.
export function normalizePhoneNumber(
  input: string,
  country: CountryCode = 'NG',
): string | null {
  const candidate = input
    .trim()
    .replace(/^tel:\s*/i, '')
    .replace(/\uFF0B/g, '+')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[\u200B-\u200F\uFEFF]/g, '')
    .replace(/[\u0660-\u0669\u06F0-\u06F9\uFF10-\uFF19]/g, digit => {
      const code = digit.charCodeAt(0);
      return String(
        code >= 0xff10
          ? code - 0xff10
          : code >= 0x06f0
          ? code - 0x06f0
          : code - 0x0660,
      );
    });
  if (!candidate || !/^[+\d\s()./-]+$/.test(candidate)) {
    return null;
  }
  const parse = (value: string) => {
    try {
      const phone = parsePhoneNumberFromString(value, {
        defaultCountry: country,
        extract: false,
      });
      return phone && !phone.ext && phone.isValid() ? phone.number : null;
    } catch {
      return null;
    }
  };
  const direct = parse(candidate);
  if (direct) {
    return direct;
  }
  const compact = candidate.replace(/[\s()./-]/g, '');
  return /^00[1-9]/.test(compact) ? parse(`+${compact.slice(2)}`) : null;
}
