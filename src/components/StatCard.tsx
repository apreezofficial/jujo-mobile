import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { Icon, type IconName } from './Icon';

/* Dashboard stat: tinted icon, small label, big value and a one-line note. */
export function StatCard({
  icon,
  label,
  value,
  note,
  tone = 'green',
}: {
  icon: IconName;
  label: string;
  value: string;
  note?: string;
  tone?: 'green' | 'sand' | 'blue';
}) {
  const tint =
    tone === 'sand' ? '#F7ECD0' : tone === 'blue' ? '#E3EAF8' : '#E1F0E4';
  return (
    <View style={s.card}>
      <View style={s.top}>
        <View style={[s.icon, { backgroundColor: tint }]}>
          <Icon name={icon} size={16} color={colors.forest} />
        </View>
        <Text style={s.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={s.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {!!note && (
        <Text style={s.note} numberOfLines={1}>
          {note}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    width: '48.5%',
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    padding: 14,
    gap: 8,
    shadowColor: '#022316',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1, fontSize: 12, color: colors.workspaceMuted },
  value: { fontSize: 26, fontWeight: '700', color: colors.forest },
  note: { fontSize: 11, color: colors.workspaceMuted },
});
