import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';
import { Icon } from './Icon';

/* Tappable filter chip: "Status  All ⌄". Highlights when a filter other than "All" is chosen. */
export function FilterPill({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  const active = value !== 'All' && value !== '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={({ pressed }) => [
        s.pill,
        active && s.pillOn,
        pressed && s.pressed,
      ]}
    >
      <Text style={s.label}>{label}</Text>
      <Text style={[s.value, active && s.valueOn]} numberOfLines={1}>
        {value}
      </Text>
      <Icon
        name="chevronDown"
        size={14}
        color={active ? '#1F5E2B' : colors.forest}
      />
    </Pressable>
  );
}

const s = StyleSheet.create({
  pill: {
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#DCE5DE',
  },
  pillOn: { backgroundColor: '#E5F0E7', borderColor: '#3A7A43' },
  pressed: { opacity: 0.8 },
  label: { fontSize: 12, color: colors.workspaceMuted },
  value: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.forest,
    maxWidth: 120,
  },
  valueOn: { color: '#1F5E2B' },
});
