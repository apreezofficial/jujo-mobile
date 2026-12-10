import {
  blankGuidance,
  guidanceErrors,
  localGovernments,
  nigeriaStates,
} from '../src/features/onboarding/guidance';

test('guidance needs valid contact, state/LGA and consent', () => {
  const form = {
    ...blankGuidance,
    first: 'Jujo Fashion',
    type: 'Business name',
    activity: 'Clothing',
    address: '1 Test Street',
    state: 'Lagos',
    lga: 'Ikeja',
    owner: 'Test Owner',
    email: 'owner@example.com',
    phone: '08018122253',
    consent: true,
  };
  expect(guidanceErrors(form)).toEqual({});
  expect(guidanceErrors({ ...form, consent: false })).toHaveProperty('consent');
  expect(guidanceErrors({ ...form, email: 'bad' })).toHaveProperty('email');
  expect(guidanceErrors({ ...form, state: 'Ogun' })).toHaveProperty('lga');
  expect(guidanceErrors(blankGuidance)).toHaveProperty('first');
});

test('state selector has dependent local governments', () => {
  expect(nigeriaStates).toHaveLength(37);
  expect(localGovernments('Lagos')).toContain('Ikeja');
  expect(localGovernments('')).toEqual([]);
});
