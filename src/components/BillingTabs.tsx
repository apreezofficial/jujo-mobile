import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import type { BillingCycle } from '../features/plans/plans';

export function BillingTabs({
  value,
  onChange,
}: {
  value: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Billing period"
      style={styles.row}
    >
      {(['monthly', 'yearly'] as const).map(cycle => (
        <Pressable
          key={cycle}
          accessibilityRole="tab"
          accessibilityLabel={cycle === 'monthly' ? 'Monthly' : 'Yearly'}
          accessibilityState={{ selected: value === cycle }}
          onPress={() => onChange(cycle)}
          style={[styles.tab, value === cycle && styles.selected]}
        >
          <Text style={[styles.label, value === cycle && styles.active]}>
            {cycle === 'monthly' ? 'Monthly' : 'Yearly'}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: colors.border,
    gap: 20,
    marginBottom: 20,
  },
  tab: {
    minHeight: 44,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderColor: 'transparent',
    marginBottom: -1,
  },
  selected: { borderBottomColor: colors.primary },
  label: { fontSize: 14, color: colors.muted },
  active: { color: colors.primary, fontWeight: '600' },
});
