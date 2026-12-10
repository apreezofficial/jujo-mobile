import { normalizePhoneNumber } from '../src/lib/phone';
import { filterCountries } from '../src/components/CountryPicker';
import { countries } from '../src/lib/countries';

test.each([
  ['08018122253', 'NG', '+2348018122253'],
  ['2348018122253', 'NG', '+2348018122253'],
  ['+234 801 812 2253', 'US', '+2348018122253'],
  ['020 7946 0958', 'GB', '+442079460958'],
  ['(202) 555-0123', 'US', '+12025550123'],
  ['0044 20 7946 0958', 'NG', '+442079460958'],
  ['＋２３４８０１８１２２２５３', 'NG', '+2348018122253'],
] as const)(
  'normalizes %s with selected country %s',
  (input, country, expected) => {
    expect(normalizePhoneNumber(input, country)).toBe(expected);
  },
);

test.each(['123', '080118122253', '+2348018122253 ext 9', 'Call 08018122253'])(
  'rejects invalid or ambiguous phone input %s',
  value => {
    expect(normalizePhoneNumber(value)).toBeNull();
  },
);

test('country picker supports the full catalogue and searching names, codes and dial prefixes', () => {
  expect(countries.length).toBeGreaterThan(200);
  expect(filterCountries('nigeria').map(c => c.code)).toContain('NG');
  expect(filterCountries('GB').map(c => c.code)).toContain('GB');
  expect(filterCountries('+44').map(c => c.code)).toContain('GB');
  expect(filterCountries('cote').map(c => c.code)).toContain('CI');
  expect(filterCountries('not-a-country')).toEqual([]);
});
