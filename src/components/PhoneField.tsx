import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text } from 'react-native';
import {
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/max';
import { getPhoneCountry } from '../lib/countries';
import { normalizePhoneNumber } from '../lib/phone';
import { colors } from '../theme';
import { CountryPicker } from './CountryPicker';
import { FormField } from './FormField';
import { Icon } from './Icon';

export function PhoneField({
  value,
  country,
  onChange,
  onCountryChange,
  error,
  label = 'Phone',
  compact = false,
}: {
  value: string;
  country: CountryCode;
  onChange: (value: string) => void;
  onCountryChange: (country: CountryCode) => void;
  error?: string;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = getPhoneCountry(country);
  function change(text: string) {
    onChange(text);
    const normalized = normalizePhoneNumber(text, country);
    const parsed = parsePhoneNumberFromString(
      normalized ?? text.trim().replace(/^00/, '+'),
    );
    if (parsed?.country) {
      onCountryChange(parsed.country);
    }
  }

  function select(next: CountryCode) {
    if (next !== country && /^\s*(?:tel:\s*)?(?:[+＋]|00)/i.test(value)) {
      const parsed = parsePhoneNumberFromString(
        normalizePhoneNumber(value, country) ??
          value.trim().replace(/^00/, '+'),
      );
      onChange(parsed?.nationalNumber ?? '');
    }
    onCountryChange(next);
  }
  return (
    <>
      <FormField
        label={label}
        compact={compact}
        placeholder={
          country === 'NG'
            ? '+234 XXX XXXX XXX'
            : `+${selected.dialCode} Phone number`
        }
        value={value}
        onChangeText={change}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        error={error}
        leading={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Country code: ${selected.name} +${selected.dialCode}`}
            onPress={() => {
              Keyboard.dismiss();
              setOpen(true);
            }}
            style={styles.country}
          >
            <Text style={styles.flag}>{selected.flag}</Text>
            <Icon name="chevrons" size={16} color={colors.ink} />
          </Pressable>
        }
      />
      <CountryPicker
        visible={open}
        selected={country}
        onSelect={select}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
const styles = StyleSheet.create({
  country: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    paddingRight: 12,
    borderRightWidth: 1,
    borderColor: colors.border,
    height: 28,
  },
  flag: { fontSize: 24 },
});
