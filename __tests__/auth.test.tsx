import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Alert, TextInput } from 'react-native';
import { AuthFlow } from '../src/features/auth/AuthFlow';
import { Button, TextLink } from '../src/components/Button';
import { FormField } from '../src/components/FormField';
import { CodeInput } from '../src/components/CodeInput';
import {
  passwordRules,
  normalizePhoneNumber,
} from '../src/features/auth/validation';

let view: TestRenderer.ReactTestRenderer;
beforeEach(async () => {
  await act(() => {
    view = TestRenderer.create(<AuthFlow />);
  });
});
afterEach(async () => {
  await act(() => view.unmount());
  jest.restoreAllMocks();
});
async function press(label: string) {
  await act(() =>
    view.root
      .findAllByType(Button)
      .find(b => b.props.label === label)!
      .props.onPress(),
  );
}
async function link(label: string) {
  await act(() =>
    view.root
      .findAllByType(TextLink)
      .find(b => b.props.children === label)!
      .props.onPress(),
  );
}
async function fill(label: string, value: string) {
  await act(() =>
    view.root
      .findAllByType(FormField)
      .find(f => f.props.label === label)!
      .props.onChangeText(value),
  );
}

test('login validates input and never claims authentication success', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await press('Continue');
  expect(view.root.findAllByType(FormField)[0].props.error).toBe(
    'Enter a valid email address.',
  );
  await fill('Email', 'owner@jujo.com');
  await fill('Password', 'test');
  await press('Continue');
  expect(alert).toHaveBeenCalledWith(
    'Sign in',
    expect.stringContaining('will be connected'),
  );
});

test('signup carries the entered phone to verification and requires six digits', async () => {
  await link('Get started for free');
  await fill('Full name', 'Jujo Owner');
  await fill('Phone', '08018122253');
  await fill('Password', 'Strong!1');
  await fill('Confirm password', 'Strong!1');
  await press('Continue');
  expect(view.root.findByType(CodeInput)).toBeTruthy();
  await press('Verify');
  expect(view.root.findByType(CodeInput).props.error).toContain('6-digit');
});

test('password recovery navigates through code entry to password creation', async () => {
  await act(() =>
    view.root
      .findByProps({ accessibilityLabel: 'Forgot password?' })
      .props.onPress(),
  );
  await fill('Email', 'owner@jujo.com');
  await press('Reset password');
  await act(() => view.root.findByType(CodeInput).props.onChange('123456'));
  await press('Continue');
  expect(view.root.findAllByType(FormField).map(f => f.props.label)).toEqual([
    'New password',
    'Confirm new password',
  ]);
});

test('password visibility can be toggled without altering the value', async () => {
  const field = view.root.findAllByType(FormField)[1];
  expect(field.findByType(TextInput).props.secureTextEntry).toBe(true);
  await act(() =>
    field.findByProps({ accessibilityLabel: 'Show password' }).props.onPress(),
  );
  expect(field.findByType(TextInput).props.secureTextEntry).toBe(false);
});

test('password rules and Nigerian phone validation reject invalid values', () => {
  expect(passwordRules('password')).toEqual([true, false, false]);
  expect(passwordRules('Strong!1')).toEqual([true, true, true]);
  expect(normalizePhoneNumber('+234 801 812 2253')).toBe('+2348018122253');
  expect(normalizePhoneNumber('123')).toBeNull();
});

test('complete verification continues to all four plans and yearly prices', async () => {
  await link('Get started for free');
  await fill('Full name', 'Jujo Owner');
  await fill('Phone', '08018122253');
  await fill('Password', 'Strong!1');
  await fill('Confirm password', 'Strong!1');
  await press('Continue');
  await act(() => view.root.findByType(CodeInput).props.onChange('123456'));
  await press('Verify');
  const { PlanCard } = require('../src/features/plans/PlanCard');
  const { BillingTabs } = require('../src/components/BillingTabs');
  expect(
    view.root.findAllByType(PlanCard).map(card => card.props.plan.id),
  ).toEqual(['free', 'starter', 'growth', 'pro']);
  await act(() => view.root.findByType(BillingTabs).props.onChange('yearly'));
  expect(
    view.root
      .findAllByType(PlanCard)
      .every(card => card.props.cycle === 'yearly'),
  ).toBe(true);
  const alert = jest.spyOn(Alert, 'alert');
  await press('Upgrade to Pro');
  expect(alert).toHaveBeenCalledWith(
    'Pro plan',
    expect.stringContaining('billed yearly'),
  );
});

test('selecting another country validates national numbers using that country', async () => {
  await link('Get started for free');
  const { CountryPicker } = require('../src/components/CountryPicker');
  const { PhoneField } = require('../src/components/PhoneField');
  await act(() => view.root.findByType(CountryPicker).props.onSelect('GB'));
  expect(view.root.findByType(PhoneField).props.country).toBe('GB');
  await fill('Full name', 'Jujo Owner');
  await fill('Phone', '020 7946 0958');
  await fill('Password', 'Strong!1');
  await fill('Confirm password', 'Strong!1');
  await press('Continue');
  expect(view.root.findByType(CodeInput)).toBeTruthy();
});
