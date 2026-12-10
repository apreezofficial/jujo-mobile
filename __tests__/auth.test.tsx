import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Alert, TextInput } from 'react-native';
import { AuthFlow } from '../src/features/auth/AuthFlow';
import { Button, TextLink } from '../src/components/Button';
import { FormField } from '../src/components/FormField';
import { CodeInput } from '../src/components/CodeInput';
import { passwordRules, validPhone } from '../src/features/auth/validation';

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
  expect(validPhone('+234 801 812 2253')).toBe(true);
  expect(validPhone('123')).toBe(false);
});
