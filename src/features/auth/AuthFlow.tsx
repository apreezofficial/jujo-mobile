import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { notify } from '../../components/Toast';
import { LaunchSplash } from './LaunchSplash';
import { ApiError, authApi } from '../../lib/api/auth';
import { businessesApi } from '../../lib/api/businesses';
import { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button, Divider, TextLink } from '../../components/Button';
import { CodeInput } from '../../components/CodeInput';
import { FormField } from '../../components/FormField';
import type { CountryCode } from 'libphonenumber-js';
import { PhoneField } from '../../components/PhoneField';
import { normalizePhoneNumber } from '../../lib/phone';
import { OnboardingFlow } from '../onboarding/OnboardingFlow';
import { ChoosePlanScreen } from '../plans/ChoosePlanScreen';
import { colors } from '../../theme';
import { AuthHeader, AuthLayout, authStyles } from './AuthLayout';
import { PasswordStrength } from './PasswordStrength';
import { passwordRules, validEmail } from './validation';
import { HomeScreen } from '../home/HomeScreen';

type Screen =
  | 'login'
  | 'signup'
  | 'forgot'
  | 'resetCode'
  | 'newPassword'
  | 'verifyPhone'
  | 'choosePlan'
  | 'onboarding'
  | 'workspace';
type Errors = Record<string, string>;
// UI-only flow. Replace these callbacks with API integration when credentials are available.
function integrationNotice(action: string) {
  Keyboard.dismiss();
  notify(action, 'This option is coming soon.');
}
const previewStorage = createAsyncStorage('jujoWorkspace');
const previewSessionKey = 'workspace-preview-session';
export function AuthFlow() {
  const [startup, setStartup] = useState<'loading' | 'splash' | 'ready'>(
    'loading',
  );
  const finishSplash = useCallback(() => setStartup('ready'), []);
  useEffect(() => {
    let active = true;
    async function restoreWorkspace() {
      try {
        const stored = await previewStorage.getItem(previewSessionKey);
        if (!active) return;
        if (stored && (await authApi.hasSession())) {
          const session = JSON.parse(stored);
          if (
            typeof session.name === 'string' &&
            typeof session.businessName === 'string'
          ) {
            let valid = true;
            let fullName: string = session.name;
            try {
              // Confirm the saved sign-in is still accepted by the server.
              const me = await authApi.me();
              if (me.full_name) fullName = me.full_name;
            } catch (error) {
              // Only an expired or missing sign-in sends you back to the login screen.
              if (error instanceof ApiError && error.status === 401) {
                valid = false;
                await authApi.signOut();
                await previewStorage.removeItem(previewSessionKey);
              }
            }
            if (!active) return;
            if (valid) {
              setName(fullName);
              setBusinessName(session.businessName);
              setScreen('workspace');
              setStartup('ready');
              return;
            }
          }
        }
      } catch {
        // A missing or unreadable preview session opens sign-in.
      }
      if (active) setStartup('splash');
    }
    void restoreWorkspace();
    return () => {
      active = false;
    };
  }, []);

  const [screen, setScreen] = useState<Screen>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<CountryCode>('NG');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [resendSeconds, setResendSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [resetCode, setResetCode] = useState('');
  function navigate(next: Screen, workspaceName = businessName) {
    if (next === 'workspace') {
      void previewStorage
        .setItem(
          previewSessionKey,
          JSON.stringify({ name, businessName: workspaceName }),
        )
        .catch(() => {});
    }
    Keyboard.dismiss();
    setErrors({});
    setCode('');
    setResendSeconds(0);
    setPassword('');
    setConfirm('');
    setScreen(next);
  }
  function fail(error: unknown, field?: string) {
    const message =
      error instanceof Error
        ? error.message
        : 'Something went wrong. Please try again.';
    if (field) setErrors({ [field]: message });
    else notify('Could not continue', message);
    if (error instanceof ApiError && error.retryAfterSeconds)
      setResendSeconds(error.retryAfterSeconds);
  }
  function check(fields: Errors) {
    const invalid = Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value),
    );
    setErrors(invalid);
    return Object.keys(invalid).length === 0;
  }
  async function finishLogin(user: { full_name: string }) {
    setName(user.full_name);
    let target: Screen = 'onboarding';
    let workspaceName = '';
    try {
      const list = await businessesApi.list();
      const done = list.businesses.find(
        b => b.completion_status === 'completed',
      );
      if (done) {
        target = 'workspace';
        workspaceName = done.name;
      }
    } catch {
      // The workspace confirms access later; setup is the safe fallback.
    }
    setBusinessName(workspaceName);
    navigate(target, workspaceName);
  }
  async function googleSignIn() {
    if (busy) return;
    setBusy(true);
    try {
      const user = await authApi.googleSignIn();
      if (user) await finishLogin(user);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  async function signIn() {
    if (
      busy ||
      !check({
        email: validEmail(email) ? '' : 'Enter a valid email address.',
        password: password ? '' : 'Enter your password.',
      })
    )
      return;
    setBusy(true);
    try {
      await finishLogin(await authApi.signIn(email.trim(), password, country));
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  async function signUp() {
    if (
      busy ||
      !check({
        name: name.trim().length >= 2 ? '' : 'Enter your full name.',
        phone: normalizePhoneNumber(phone, country)
          ? ''
          : 'Enter a valid phone number for the selected country.',
        password: passwordRules(password).every(Boolean)
          ? ''
          : 'Use 8+ characters, an uppercase letter and a special character.',
        confirm: confirm && password === confirm ? '' : 'Passwords must match.',
      })
    )
      return;
    setBusy(true);
    try {
      await authApi.signUp({ full_name: name, phone, country, password });
      const keep = { phone, name };
      navigate('verifyPhone');
      setPhone(keep.phone);
      setName(keep.name);
      setResendSeconds(30);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  async function verifyPhone() {
    if (code.length !== 6) {
      setErrors({ code: 'Enter the complete 6-digit code.' });
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await authApi.verifyOtp(phone, code, 'account_verification', country);
      navigate('choosePlan');
    } catch (error) {
      fail(error, 'code');
    } finally {
      setBusy(false);
    }
  }
  async function sendReset() {
    if (
      busy ||
      !check({ email: validEmail(email) ? '' : 'Enter a valid email address.' })
    )
      return;
    setBusy(true);
    try {
      await authApi.forgotPassword(email.trim());
      navigate('resetCode');
      setResendSeconds(30);
    } catch (error) {
      fail(error, 'email');
    } finally {
      setBusy(false);
    }
  }
  function continueReset() {
    if (code.length !== 6) {
      setErrors({ code: 'Enter the complete 6-digit code.' });
      return;
    }
    setResetCode(code);
    navigate('newPassword');
  }
  async function finishReset() {
    if (
      busy ||
      !check({
        password: passwordRules(password).every(Boolean)
          ? ''
          : 'Meet all three password requirements.',
        confirm: confirm && password === confirm ? '' : 'Passwords must match.',
      })
    )
      return;
    setBusy(true);
    try {
      await authApi.resetPassword({
        identifier: email.trim(),
        otp_code: resetCode,
        password,
        country,
      });
      setResetCode('');
      notify('Password changed', 'Log in with your new password.');
      navigate('login');
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  async function resendCode() {
    if (resendSeconds || busy) return;
    try {
      if (screen === 'verifyPhone')
        await authApi.resendOtp(phone, 'account_verification', 'sms', country);
      else await authApi.forgotPassword(email.trim());
      setResendSeconds(30);
      notify('Code sent', 'Check your messages for the new code.');
    } catch (error) {
      fail(error);
    }
  }
  const back = useCallback(() => {
    Keyboard.dismiss();
    setErrors({});
    setCode('');
    setPassword('');
    setConfirm('');
    setScreen(
      screen === 'newPassword'
        ? 'resetCode'
        : screen === 'resetCode'
        ? 'forgot'
        : screen === 'choosePlan'
        ? 'verifyPhone'
        : screen === 'verifyPhone'
        ? 'signup'
        : 'login',
    );
  }, [screen]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (
          screen === 'login' ||
          screen === 'onboarding' ||
          screen === 'workspace'
        ) {
          return false;
        }
        back();
        return true;
      },
    );
    return () => subscription.remove();
  }, [screen, back]);
  useEffect(() => {
    if (!resendSeconds) {
      return;
    }
    const timer = setTimeout(() => setResendSeconds(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);
  function update(field: string, setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      setErrors(previous => ({ ...previous, [field]: '' }));
    };
  }
  const loginFooter = (
    <Text style={authStyles.footer}>
      Remembered it?{' '}
      <TextLink onPress={() => navigate('login')}>Login</TextLink>
    </Text>
  );
  if (startup === 'loading')
    return (
      <View style={{ flex: 1, backgroundColor: colors.workspaceCanvas }} />
    );
  if (startup === 'splash') return <LaunchSplash onFinish={finishSplash} />;
  if (screen === 'onboarding') {
    return (
      <OnboardingFlow
        ownerName={name}
        ownerEmail={email}
        ownerPhone={normalizePhoneNumber(phone, country) ?? phone}
        onBackToPlans={() => navigate('choosePlan')}
        onExit={() => navigate('login')}
        onCompleteSetup={nameValue => {
          setBusinessName(nameValue);
          navigate('workspace', nameValue);
        }}
      />
    );
  }
  if (screen === 'workspace') {
    return (
      <HomeScreen
        name={name}
        businessName={businessName}
        onAddBusiness={() => navigate('choosePlan')}
        onSignOut={async () => {
          try {
            await authApi.signOut();
            await previewStorage.removeItem(previewSessionKey);
          } catch {
            notify('Could not sign out', 'Please try again.');
            return;
          }
          setName('');
          setBusinessName('');
          setEmail('');
          setPhone('');
          navigate('login');
        }}
      />
    );
  }
  if (screen === 'choosePlan') {
    return (
      <ChoosePlanScreen
        onSelect={() => navigate('onboarding')}
        onSkip={() => navigate('onboarding')}
      />
    );
  }
  if (screen === 'login') {
    return (
      <AuthLayout variant="login">
        <AuthHeader
          title="Welcome back"
          subtitle="Smart marketing built for your local business"
        />
        <View style={authStyles.form}>
          <FormField
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={update('email', setEmail)}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            error={errors.email}
          />
          <FormField
            label="Password"
            placeholder="Password"
            password
            value={password}
            onChangeText={update('password', setPassword)}
            autoComplete="current-password"
            textContentType="password"
            error={errors.password}
          />
        </View>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Forgot password?"
          onPress={() => navigate('forgot')}
          style={styles.forgot}
        >
          <Text style={styles.link}>Forgot password?</Text>
        </Pressable>
        <Button
          label="Continue"
          icon="arrow"
          disabled={busy}
          onPress={() => void signIn()}
        />
        <Divider />
        <Button
          label="Continue with Google"
          google
          onPress={() => void googleSignIn()}
        />
        <Text style={authStyles.footer}>
          Don’t have an account?{' '}
          <TextLink onPress={() => navigate('signup')}>
            Get started for free
          </TextLink>
        </Text>
      </AuthLayout>
    );
  }
  if (screen === 'signup') {
    return (
      <AuthLayout variant="signup">
        <AuthHeader
          title="Create your Jujo account"
          subtitle="Get started for free. No credit card needed."
        />
        <Button
          label="Sign up with Google"
          google
          onPress={() => void googleSignIn()}
        />
        <Divider />
        <View style={authStyles.form}>
          <FormField
            label="Full name"
            placeholder="Enter your full name"
            value={name}
            onChangeText={update('name', setName)}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            error={errors.name}
          />
          <PhoneField
            value={phone}
            country={country}
            onChange={update('phone', setPhone)}
            onCountryChange={next => {
              setCountry(next);
              setErrors(previous => ({ ...previous, phone: '' }));
            }}
            error={errors.phone}
          />
          <FormField
            label="Password"
            placeholder="Password"
            password
            value={password}
            onChangeText={update('password', setPassword)}
            autoComplete="new-password"
            textContentType="newPassword"
            error={errors.password}
          />
          <FormField
            label="Confirm password"
            placeholder="Password"
            password
            value={confirm}
            onChangeText={update('confirm', setConfirm)}
            autoComplete="new-password"
            textContentType="newPassword"
            error={errors.confirm}
          />
          <Button label="Continue" icon="arrow" onPress={() => void signUp()} />
        </View>
        <Text style={styles.terms}>
          By clicking "Continue", you have agreed to Jujo’s{' '}
          <TextLink onPress={() => integrationNotice('Terms & Conditions')}>
            Terms & Conditions
          </TextLink>{' '}
          and{' '}
          <TextLink onPress={() => integrationNotice('Privacy Policy')}>
            Privacy Policy
          </TextLink>
        </Text>
        <Text style={authStyles.footer}>
          Already a user?{' '}
          <TextLink onPress={() => navigate('login')}>Login</TextLink>
        </Text>
      </AuthLayout>
    );
  }
  if (screen === 'forgot') {
    return (
      <AuthLayout onBack={back}>
        <AuthHeader
          icon="lock"
          title="Forgot password?"
          subtitle="Oops! Don’t sweat it let’s get you back in no time"
        />
        <View style={authStyles.form}>
          <FormField
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={update('email', setEmail)}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            error={errors.email}
          />
          <Button
            label="Reset password"
            icon="reset"
            onPress={() => void sendReset()}
          />
        </View>
        {loginFooter}
      </AuthLayout>
    );
  }
  if (screen === 'resetCode' || screen === 'verifyPhone') {
    const isPhone = screen === 'verifyPhone';
    return (
      <AuthLayout onBack={back}>
        <AuthHeader
          icon={isPhone ? 'phone' : 'lock'}
          title={isPhone ? 'Verify phone number' : 'Password reset'}
          subtitle={
            isPhone ? (
              <>
                We’ve sent a 6-digit code to{' '}
                <Text style={styles.phoneNumber}>
                  {normalizePhoneNumber(phone, country) ?? phone}
                </Text>
              </>
            ) : (
              <>
                We sent a reset code to{' '}
                <Text style={styles.link}>{email.trim()}</Text>
              </>
            )
          }
        />
        <CodeInput
          value={code}
          onChange={update('code', setCode)}
          error={errors.code}
        />
        <Text style={authStyles.resend}>
          {isPhone ? 'Didn’t get code via sms? ' : 'Didn’t receive the mail? '}
          <TextLink onPress={() => void resendCode()}>
            {resendSeconds
              ? `Resend in ${resendSeconds}s`
              : isPhone
              ? 'Resend SMS'
              : 'Click here'}
          </TextLink>
        </Text>
        <Button
          label={isPhone ? 'Verify' : 'Continue'}
          icon={isPhone ? undefined : 'arrow'}
          disabled={busy}
          onPress={() => (isPhone ? void verifyPhone() : continueReset())}
        />
        {isPhone ? (
          <View style={styles.tip}>
            <Text style={styles.tipTitle}>One step away.</Text>
            <Text style={styles.tipText}>
              Enter the code we sent to confirm your phone number and secure
              your account.
            </Text>
            <View style={styles.dots}>
              {[0, 1, 2, 3, 4].map(i => (
                <View
                  key={i}
                  style={[styles.dot, i === 0 && styles.activeDot]}
                />
              ))}
            </View>
          </View>
        ) : (
          loginFooter
        )}
      </AuthLayout>
    );
  }
  return (
    <AuthLayout onBack={back}>
      <AuthHeader
        icon="lock"
        title="Set a new password"
        subtitle="Create a strong password to keep your account safe and secure"
      />
      <View style={authStyles.form}>
        <FormField
          label="New password"
          placeholder="Password"
          password
          value={password}
          onChangeText={update('password', setPassword)}
          autoComplete="new-password"
          textContentType="newPassword"
          error={errors.password}
        />
        {password.length > 0 && <PasswordStrength value={password} />}
        <FormField
          label="Confirm new password"
          placeholder="Re-enter your new password"
          password
          value={confirm}
          onChangeText={update('confirm', setConfirm)}
          autoComplete="new-password"
          textContentType="newPassword"
          error={errors.confirm}
        />
        <Button
          label="Create new password"
          disabled={busy}
          onPress={() => void finishReset()}
        />
      </View>
      {loginFooter}
    </AuthLayout>
  );
}
const styles = StyleSheet.create({
  forgot: {
    alignSelf: 'flex-end',
    marginTop: 10,
    marginBottom: 18,
    paddingVertical: 2,
  },
  link: { color: colors.primary, fontSize: 15 },
  phoneNumber: { color: colors.ink },
  terms: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 18,
  },
  tip: {
    backgroundColor: colors.forest,
    borderRadius: 16,
    padding: 20,
    marginTop: 24,
  },
  tipTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.white,
    marginBottom: 10,
  },
  tipText: { fontSize: 15, lineHeight: 22, color: '#BCD2C3' },
  dots: { flexDirection: 'row', gap: 5, marginTop: 7 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.mint },
  activeDot: { backgroundColor: colors.primary },
});
