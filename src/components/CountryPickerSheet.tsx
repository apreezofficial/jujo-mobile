import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Icon } from './Icon';
import { Sheet } from '../features/onboarding/ui';
import { colors } from '../theme';

export type CountryOption = {
  code: string;
  name: string;
  flag: string;
};

export const COUNTRIES: CountryOption[] = [
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
  { code: 'GH', name: 'Ghana', flag: '🇬🇭' },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
  { code: 'TZ', name: 'Tanzania', flag: '🇹🇿' },
  { code: 'UG', name: 'Uganda', flag: '🇺🇬' },
  { code: 'RW', name: 'Rwanda', flag: '🇷🇼' },
  { code: 'CM', name: 'Cameroon', flag: '🇨🇲' },
  { code: 'SN', name: 'Senegal', flag: '🇸🇳' },
  { code: 'CI', name: 'Côte d’Ivoire', flag: '🇨🇮' },
  { code: 'BJ', name: 'Benin', flag: '🇧🇯' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
];

export function countryLabel(code: string) {
  const found = COUNTRIES.find(
    c => c.code.toUpperCase() === code.trim().toUpperCase(),
  );
  return found ? `${found.flag} ${found.name}` : code;
}

export function CountryPickerField({
  value,
  onChange,
  multi = false,
  max = 5,
  placeholder = 'Select country',
}: {
  value: string;
  onChange: (next: string) => void;
  multi?: boolean;
  max?: number;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selectedCodes = useMemo(
    () =>
      value
        .split(',')
        .map(v => v.trim().toUpperCase())
        .filter(Boolean),
    [value],
  );
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      c =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [search]);

  function toggle(code: string) {
    if (!multi) {
      onChange(code);
      setOpen(false);
      return;
    }
    if (selectedCodes.includes(code)) {
      const next = selectedCodes.filter(c => c !== code);
      onChange(next.join(','));
      return;
    }
    if (selectedCodes.length >= max) return;
    onChange([...selectedCodes, code].join(','));
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setSearch('');
          setOpen(true);
        }}
        style={s.trigger}
      >
        <Text
          style={selectedCodes.length ? s.triggerText : s.placeholder}
          numberOfLines={1}
        >
          {selectedCodes.length
            ? selectedCodes.map(countryLabel).join(', ')
            : placeholder}
        </Text>
        <Icon name="down" size={16} color={colors.forest} />
      </Pressable>
      <Sheet
        title={multi ? `Select countries (up to ${max})` : 'Select country'}
        visible={open}
        onClose={() => setOpen(false)}
      >
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search country…"
          placeholderTextColor={colors.muted}
          style={s.search}
        />
        <ScrollView style={s.list} nestedScrollEnabled>
          {filtered.map(item => {
            const on = selectedCodes.includes(item.code);
            return (
              <Pressable
                key={item.code}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => toggle(item.code)}
                style={[s.row, on && s.rowOn]}
              >
                <Text style={s.flag}>{item.flag}</Text>
                <Text style={[s.name, on && s.nameOn]}>{item.name}</Text>
                {on && <Icon name="check" size={18} color={colors.primary} />}
              </Pressable>
            );
          })}
        </ScrollView>
        {multi && (
          <Pressable style={s.doneBtn} onPress={() => setOpen(false)}>
            <Text style={s.doneText}>
              Done ({selectedCodes.length} selected)
            </Text>
          </Pressable>
        )}
      </Sheet>
    </>
  );
}

const s = StyleSheet.create({
  trigger: {
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
    fontWeight: '500',
  },
  placeholder: {
    flex: 1,
    fontSize: 14,
    color: colors.muted,
  },
  search: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
  },
  list: {
    maxHeight: 300,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  rowOn: {
    backgroundColor: '#E9F5EC',
  },
  flag: {
    fontSize: 20,
  },
  name: {
    flex: 1,
    fontSize: 14.5,
    color: colors.ink,
  },
  nameOn: {
    fontWeight: '700',
    color: colors.forest,
  },
  doneBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
