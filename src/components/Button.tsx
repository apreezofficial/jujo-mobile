import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme';
import { GoogleIcon, Icon, type IconName } from './Icon';

export function Button({
  label,
  onPress,
  icon,
  google = false,
  disabled = false,
  variant = 'primary',
  size = 'default',
  leadingIcon,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  google?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'light';
  size?: 'default' | 'compact';
  leadingIcon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'compact' && styles.compact,
        variant === 'outline' && styles.google,
        variant === 'light' && styles.light,
        google && styles.google,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {leadingIcon && (
        <Icon
          name={leadingIcon}
          size={22}
          color={variant === 'primary' ? colors.white : colors.primary}
        />
      )}
      {google && <GoogleIcon />}
      <Text
        style={[
          styles.label,
          size === 'compact' && styles.compactLabel,
          (google || variant !== 'primary') && styles.googleLabel,
        ]}
      >
        {label}
      </Text>
      {icon && (
        <Icon
          name={icon}
          color={variant === 'primary' ? colors.white : colors.primary}
          size={23}
        />
      )}
    </Pressable>
  );
}
export function TextLink({
  children,
  onPress,
}: {
  children: string;
  onPress: () => void;
}) {
  return (
    <Text accessibilityRole="link" onPress={onPress} style={styles.link}>
      {children}
    </Text>
  );
}
export function Divider() {
  return (
    <View style={styles.divider}>
      <View style={styles.line} />
      <Text style={styles.or}>or</Text>
      <View style={styles.line} />
    </View>
  );
}
const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: 11,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  compact: { minHeight: 48, paddingVertical: 12 },
  compactLabel: { fontSize: 14 },
  label: { color: colors.white, fontSize: 16, fontWeight: '500' },
  google: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  light: { backgroundColor: colors.white },
  googleLabel: { color: colors.primary },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
  link: { color: colors.primary },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginVertical: 20,
  },
  line: { height: 1, backgroundColor: colors.border, flex: 1, opacity: 0.6 },
  or: { fontSize: 16, color: colors.ink },
});
