import { useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors } from '../theme';
import { Icon } from './Icon';

type Props = TextInputProps & {
  label: string;
  password?: boolean;
  leading?: ReactNode;
  error?: string;
  compact?: boolean;
};
export function FormField({
  label,
  compact = false,
  password = false,
  leading,
  error,
  style,
  ...props
}: Props) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={[styles.label, compact && styles.compactLabel]}>
        {label}
      </Text>
      <View
        style={[
          styles.inputBox,
          compact && styles.compactBox,
          focused && styles.focused,
          !!error && styles.invalid,
        ]}
      >
        {password ? <Icon name="lock" size={24} /> : leading}
        <TextInput
          {...props}
          accessibilityLabel={label}
          secureTextEntry={password && !visible}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          autoCapitalize={props.autoCapitalize ?? 'none'}
          onFocus={e => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[styles.input, compact && styles.compactInput, style]}
        />
        {password && (
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              visible
                ? `Hide ${label.toLowerCase()}`
                : `Show ${label.toLowerCase()}`
            }
            onPress={() => setVisible(!visible)}
          >
            <Icon name={visible ? 'eye' : 'eyeClosed'} size={24} />
          </Pressable>
        )}
      </View>
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  compactLabel: { fontSize: 14 },
  compactBox: { minHeight: 48 },
  compactInput: { fontSize: 14, paddingVertical: 12 },
  field: { gap: 8 },
  label: { fontSize: 16, color: colors.ink },
  inputBox: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  focused: {
    borderColor: colors.primary,
    outlineColor: colors.primary,
    outlineWidth: 1,
    outlineOffset: 3,
  },
  invalid: { borderColor: colors.error },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.ink,
  },
  error: { fontSize: 13, color: colors.error },
});
