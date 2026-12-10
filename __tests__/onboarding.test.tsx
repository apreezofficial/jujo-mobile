import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import { OnboardingFlow } from '../src/features/onboarding/OnboardingFlow';
import { SetupLayout } from '../src/features/onboarding/ui';
import { BusinessStep } from '../src/features/onboarding/BusinessStep';
import { CatalogueStep } from '../src/features/onboarding/CatalogueStep';
import { AudienceStep } from '../src/features/onboarding/AudienceStep';
import {
  RegistrationStep,
  RegisteredDetailsStep,
} from '../src/features/onboarding/RegistrationStep';
import {
  initialDraft,
  parsePrice,
  registrationReady,
  validateMedia,
} from '../src/features/onboarding/model';

let view: TestRenderer.ReactTestRenderer;
beforeEach(async () => {
  await act(() => {
    view = TestRenderer.create(
      <OnboardingFlow onBackToPlans={jest.fn()} onExit={jest.fn()} />,
    );
  });
});
afterEach(async () => {
  await act(() => view.unmount());
  jest.restoreAllMocks();
});
async function next() {
  await act(() => view.root.findByType(SetupLayout).props.onNext());
}
test('business validation and back navigation preserve entered drafts', async () => {
  await next();
  expect(
    view.root.findByType(BusinessStep).props.errors.businessName,
  ).toBeTruthy();
  await act(() =>
    view.root
      .findByType(BusinessStep)
      .props.update('businessName', 'Jujo Fashion Hub'),
  );
  await act(() =>
    view.root
      .findByType(BusinessStep)
      .props.update('category', 'Fashion and beauty'),
  );
  await next();
  expect(view.root.findByType(CatalogueStep)).toBeTruthy();
  await act(() => view.root.findByType(SetupLayout).props.onBack());
  expect(view.root.findByType(BusinessStep).props.draft.businessName).toBe(
    'Jujo Fashion Hub',
  );
});
test('missing socials remain pending while registration previews are reachable', async () => {
  await act(() =>
    view.root.findByType(BusinessStep).props.update('businessName', 'Jujo'),
  );
  await act(() =>
    view.root
      .findByType(BusinessStep)
      .props.update('category', 'Fashion and beauty'),
  );
  await next();
  await next();
  expect(view.root.findByType(AudienceStep)).toBeTruthy();
  const alert = jest.spyOn(Alert, 'alert');
  await next();
  const actions = alert.mock.calls[0][2]!;
  await act(() => actions[1].onPress!());
  expect(view.root.findByType(RegistrationStep)).toBeTruthy();
  await act(() => view.root.findByType(RegistrationStep).props.onContinue());
  expect(view.root.findByType(RegisteredDetailsStep)).toBeTruthy();
});
test('registration submit needs correctly matched BN or RC details and authorisation', () => {
  const complete = {
    ...initialDraft,
    registeredName: 'Jujo Fashion Hub',
    registrationType: 'BN · Business name',
    registrationNumber: 'BN 3456789',
    consent: true,
  };
  expect(registrationReady(complete)).toBe(true);
  expect(registrationReady({ ...complete, consent: false })).toBe(false);
  expect(
    registrationReady({ ...complete, registrationNumber: 'RC 3456789' }),
  ).toBe(false);
});
test('prices preserve kobo and image selection enforces reference limits', () => {
  expect(parsePrice('₦22,000.50')).toBe(2200050);
  expect(parsePrice('-1')).toBeNull();
  expect(parsePrice('1.234')).toBeNull();
  expect(() =>
    validateMedia({ name: 'logo.png', type: 'image/png', size: 1024 }),
  ).not.toThrow();
  expect(() =>
    validateMedia({
      name: 'logo.png',
      type: 'image/png',
      size: 6 * 1024 * 1024,
    }),
  ).toThrow('5 MB');
  expect(() =>
    validateMedia({ name: 'script.html', type: 'text/html', size: 1024 }),
  ).toThrow('SVG, PNG');
});
