import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import { passwordRules } from './validation';

export function PasswordStrength({ value }: { value: string }) {
  const rules = passwordRules(value);
  const count = rules.filter(Boolean).length;
  const color =
    count === 3 ? colors.primary : count === 2 ? '#B7790A' : colors.error;
  const labels = [
    'Be at least 8 characters long',
    'At least one uppercase letter (A-Z)',
    'At least one special character (!@$#%&*^)',
  ];
  return (
    <View style={styles.card}>
      <View style={styles.status}>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <Text style={styles.exclamation}>{count === 3 ? '✓' : '!'}</Text>
        </View>
        <Text style={[styles.strength, { color }]}>
          {count === 3 ? 'Strong' : count === 2 ? 'Medium' : 'Weak'}
        </Text>
      </View>
      <View style={styles.bars}>
        {[0, 1, 2].map(i => (
          <View
            key={i}
            style={[
              styles.bar,
              i < Math.max(1, count) && { backgroundColor: color },
            ]}
          />
        ))}
      </View>
      {labels.map((label, i) => (
        <View key={label} style={styles.rule}>
          <View style={[styles.circle, rules[i] && styles.checked]}>
            {rules[i] && <Icon name="check" size={11} color={colors.white} />}
          </View>
          <Text style={[styles.ruleText, rules[i] && styles.complete]}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.subtle,
    padding: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: -12,
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    height: 11,
    width: 11,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exclamation: { color: colors.white, fontSize: 9, fontWeight: '700' },
  strength: { fontSize: 14 },
  bars: { flexDirection: 'row', gap: 4, marginVertical: 3 },
  bar: { height: 4, borderRadius: 3, flex: 1, backgroundColor: colors.white },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  circle: {
    height: 14,
    width: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#99A1AE',
  },
  checked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleText: { fontSize: 12, color: colors.muted, flex: 1 },
  complete: { color: colors.ink },
});
