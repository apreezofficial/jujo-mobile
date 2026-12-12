import { KeyboardFormScroll } from '../../components/KeyboardFormScroll';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';

export function AuthLayout({
  children,
  onBack,
  variant = 'recovery',
}: {
  children: ReactNode;
  onBack?: () => void;
  variant?: 'login' | 'signup' | 'recovery';
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <KeyboardFormScroll
          contentContainerStyle={[
            styles.content,
            variant === 'login' && styles.login,
            variant === 'signup' && styles.signup,
          ]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={false}
        >
          {onBack && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}
            >
              <Icon name="back" size={22} color={colors.ink} />
            </Pressable>
          )}
          {children}
        </KeyboardFormScroll>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function AuthHeader({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle: ReactNode;
  icon?: 'lock' | 'phone';
}) {
  return (
    <View style={[styles.header, !icon && styles.plainHeader]}>
      {icon && (
        <View style={styles.tile}>
          <Icon
            name={icon}
            color={colors.primary}
            size={30}
            filled={icon === 'lock'}
          />
        </View>
      )}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}
export const authStyles = StyleSheet.create({
  form: { gap: 22 },
  footer: {
    fontSize: 16,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 26,
  },
  link: { color: colors.primary },
  resend: {
    fontSize: 13,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 18,
    marginBottom: 18,
  },
  error: { fontSize: 13, color: colors.error },
});
const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  login: { paddingTop: 80 },
  signup: { paddingTop: 24 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  header: { alignItems: 'center', marginTop: 24, marginBottom: 30 },
  plainHeader: { marginTop: 0 },
  tile: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.8,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: colors.muted,
    marginTop: 6,
  },
});
