import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme';

// A single real input preserves native paste, SMS autofill, and backspace behavior.
export function CodeInput({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (code: string) => void;
  error?: string;
}) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => input.current?.focus()}
        accessible={false}
        style={styles.row}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <View
            key={i}
            style={[
              styles.cell,
              (i < value.length || (focused && i === value.length)) &&
                styles.filled,
              focused && i === value.length && styles.active,
            ]}
          >
            <Text
              style={[
                styles.digit,
                !value[i] && styles.placeholder,
                focused && i === value.length && styles.cursor,
              ]}
            >
              {value[i] || (focused && i === value.length ? '│' : '-')}
            </Text>
          </View>
        ))}
        <TextInput
          ref={input}
          accessibilityLabel="6-digit verification code"
          value={value}
          onChangeText={text => onChange(text.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={6}
          caretHidden
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.nativeInput}
        />
      </Pressable>
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, paddingHorizontal: 8 },
  cell: {
    flex: 1,
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filled: { borderColor: colors.primary },
  active: { borderWidth: 2 },
  digit: { fontSize: 27, fontWeight: '600', color: colors.ink },
  placeholder: { color: '#B9B9B9', fontSize: 23 },
  cursor: { color: colors.primary },
  nativeInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.015,
    color: 'transparent',
  },
  error: { color: colors.error, fontSize: 13, marginTop: 8 },
});
