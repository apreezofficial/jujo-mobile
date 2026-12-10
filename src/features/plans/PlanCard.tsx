import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme';
import { formatPlanPrice, type BillingCycle, type Plan } from './plans';

export function PlanCard({
  plan,
  cycle,
  onSelect,
}: {
  plan: Plan;
  cycle: BillingCycle;
  onSelect: () => void;
}) {
  const foreground = plan.featured ? colors.white : colors.ink;
  return (
    <View style={[styles.card, plan.featured && styles.featured]}>
      <View style={styles.heading}>
        {plan.id === 'pro' && (
          <View style={styles.proIcon}>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
              <Path
                d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z"
                stroke={colors.white}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        )}
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: foreground }]}
        >
          {plan.name}
        </Text>
      </View>
      {plan.description && (
        <Text style={styles.description}>{plan.description}</Text>
      )}
      {plan.monthly > 0 && (
        <Text
          style={[
            styles.price,
            plan.featured && styles.growthPrice,
            { color: foreground },
          ]}
        >
          {formatPlanPrice(plan, cycle)}
          <Text style={[styles.period, plan.featured && styles.light]}>
            /{cycle === 'monthly' ? 'month' : 'year'}
          </Text>
        </Text>
      )}
      <View style={styles.features}>
        {plan.features.map(feature => (
          <View key={feature} style={styles.feature}>
            <View style={[styles.check, { borderColor: foreground }]}>
              <Icon name="check" size={10} color={foreground} />
            </View>
            <Text style={[styles.featureText, plan.featured && styles.light]}>
              {feature}
            </Text>
          </View>
        ))}
      </View>
      <Button
        size="compact"
        label={plan.id === 'pro' ? 'Upgrade to Pro' : `Switch to ${plan.name}`}
        variant={
          plan.featured ? 'light' : plan.id === 'pro' ? 'primary' : 'outline'
        }
        onPress={onSelect}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    padding: 16,
  },
  featured: { backgroundColor: colors.primary, borderColor: colors.primary },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 23,
  },
  title: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  proIcon: {
    width: 27,
    height: 27,
    borderRadius: 7,
    backgroundColor: colors.forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.primary,
    marginTop: 12,
  },
  price: { fontSize: 21, lineHeight: 28, fontWeight: '600', marginTop: 12 },
  growthPrice: { marginTop: 28 },
  period: { fontSize: 12, fontWeight: '400', color: colors.muted },
  features: { gap: 7, marginTop: 12, marginBottom: 14 },
  feature: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  check: {
    width: 14,
    height: 14,
    borderWidth: 0.8,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  featureText: { flex: 1, fontSize: 12, lineHeight: 16, color: colors.muted },
  light: { color: colors.white },
});
