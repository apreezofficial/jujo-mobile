import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextLink } from '../../components/Button';
import { BillingTabs } from '../../components/BillingTabs';
import { BrandLockup } from '../../components/BrandLockup';
import { colors } from '../../theme';
import { PlanCard } from './PlanCard';
import { plans, type BillingCycle, type Plan, type PlanId } from './plans';

export function ChoosePlanScreen({
  onSelect,
  onSkip,
}: {
  onSelect: (plan: PlanId, cycle: BillingCycle) => void;
  onSkip: () => void;
}) {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  function select(plan: Plan) {
    onSelect(plan.id, cycle);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <BrandLockup />
        <Text accessibilityRole="header" style={styles.title}>
          Choose your right plan.
        </Text>
        <Text style={styles.subtitle}>
          Enjoy predictable cost, powerful features and the flexibility to scale
          at your own pace
        </Text>
        <Text style={styles.skip}>
          <TextLink onPress={onSkip}>Skip for now</TextLink>
        </Text>
        <BillingTabs value={cycle} onChange={setCycle} />
        <View style={styles.cards}>
          {plans.map(plan => (
            <PlanCard
              key={plan.id}
              plan={plan}
              cycle={cycle}
              onSelect={() => select(plan)}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  skip: { textAlign: 'right', fontSize: 14, marginVertical: 8 },
  screen: { flex: 1, backgroundColor: colors.mint },
  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.8,
    textAlign: 'center',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  cards: { gap: 20 },
});
