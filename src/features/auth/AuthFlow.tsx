import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { LaunchSplash } from './LaunchSplash';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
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
  Alert.alert(
    action,
    'This screen is ready. Account services will be connected in the next stage.',
  );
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
        if (stored) {
          const session = JSON.parse(stored);
          if (
            typeof session.name === 'string' &&
            typeof session.businessName === 'string'
          ) {
            setName(session.name);
            setBusinessName(session.businessName);
            setScreen('workspace');
            setStartup('ready');
            return;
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
  function validate(fields: Errors, next?: Screen) {
    const invalid = Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value),
    );
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      return;
    }
    if (next) {
      navigate(next);
    } else if (screen === 'login' || screen === 'newPassword') {
      // This prototype routes successful sign-in and completed password reset
      // to Home until account APIs are connected.
      navigate('workspace');
    } else {
      integrationNotice('Continue');
    }
  }
  function resend() {
    if (resendSeconds) {
      return;
    }
    setResendSeconds(30);
    integrationNotice(
      screen === 'verifyPhone' ? 'Resend SMS' : 'Resend reset code',
    );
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
            await previewStorage.removeItem(previewSessionKey);
          } catch {
            Alert.alert('Could not sign out', 'Please try again.');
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
          onPress={() =>
            validate({
              email: validEmail(email) ? '' : 'Enter a valid email address.',
              password: password ? '' : 'Enter your password.',
            })
          }
        />
        <Divider />
        <Button
          label="Continue with Google"
          google
          onPress={() => navigate('workspace')}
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
          onPress={() => integrationNotice('Google sign up')}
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
          <Button
            label="Continue"
            icon="arrow"
            onPress={() =>
              validate(
                {
                  name: name.trim().length >= 2 ? '' : 'Enter your full name.',
                  phone: normalizePhoneNumber(phone, country)
                    ? ''
                    : 'Enter a valid phone number for the selected country.',
                  password: passwordRules(password).every(Boolean)
                    ? ''
                    : 'Use 8+ characters, an uppercase letter and a special character.',
                  confirm:
                    confirm && password === confirm
                      ? ''
                      : 'Passwords must match.',
                },
                'verifyPhone',
              )
            }
          />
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
            onPress={() =>
              validate(
                {
                  email: validEmail(email)
                    ? ''
                    : 'Enter a valid email address.',
                },
                'resetCode',
              )
            }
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
          <TextLink onPress={resend}>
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
          onPress={() => {
            if (code.length !== 6) {
              setErrors({ code: 'Enter the complete 6-digit code.' });
              return;
            }
            if (isPhone) {
              navigate('choosePlan');
            } else {
              navigate('newPassword');
            }
          }}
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
          onPress={() =>
            validate({
              password: passwordRules(password).every(Boolean)
                ? ''
                : 'Meet all three password requirements.',
              confirm:
                confirm && password === confirm ? '' : 'Passwords must match.',
            })
          }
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
