import { useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CountryCode } from 'libphonenumber-js';
import { countries, type PhoneCountry } from '../lib/countries';
import { colors } from '../theme';
import { Icon } from './Icon';

export function filterCountries(query: string): PhoneCountry[] {
  const fold = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const term = fold(query.trim().replace(/^\+\s*/, ''));
  return countries.filter(
    country =>
      fold(country.name).includes(term) ||
      country.code.toLowerCase().includes(term) ||
      country.dialCode.startsWith(term),
  );
}
export function CountryPicker({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: CountryCode;
  onSelect: (country: CountryCode) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const data = useMemo(() => filterCountries(query), [query]);
  function close() {
    Keyboard.dismiss();
    setQuery('');
    onClose();
  }
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
      onDismiss={() => setQuery('')}
    >
      <KeyboardAvoidingView
        style={styles.sheet}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView style={styles.sheet}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            Select country
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close country picker"
            onPress={close}
            hitSlop={12}
          >
            <Text style={styles.done}>Done</Text>
          </Pressable>
        </View>
        <TextInput
          accessibilityLabel="Search countries"
          placeholder="Search country or calling code"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          style={styles.search}
          clearButtonMode="while-editing"
        />
        <FlatList
          data={data}
          keyExtractor={item => item.code}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={16}
          ListEmptyComponent={
            <Text style={styles.empty}>No countries found.</Text>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name} +${item.dialCode}`}
              accessibilityState={{ selected: selected === item.code }}
              onPress={() => {
                onSelect(item.code);
                close();
              }}
              style={({ pressed }) => [
                styles.row,
                selected === item.code && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.flag}>{item.flag}</Text>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.dial}>+{item.dialCode}</Text>
              {selected === item.code && (
                <Icon name="check" size={18} color={colors.primary} />
              )}
            </Pressable>
          )}
        />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.ink },
  done: { fontSize: 16, color: colors.primary },
  search: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    padding: 14,
    fontSize: 16,
    color: colors.ink,
  },
  row: {
    minHeight: 58,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  flag: { fontSize: 25 },
  name: { flex: 1, fontSize: 16, color: colors.ink },
  dial: { fontSize: 15, color: colors.muted },
  selected: { backgroundColor: colors.mint },
  pressed: { opacity: 0.6 },
  empty: { padding: 24, color: colors.muted, textAlign: 'center' },
});
