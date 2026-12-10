import { Image, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import {
  customerOptions,
  goalOptions,
  toggleValue,
  type SetupDraft,
} from './model';
import { CheckOption, EmptyState, SectionCard, setupStyles as u } from './ui';

const customerArt: Record<string, number> = {
  Women: require('../../assets/audience/women.png'),
  Men: require('../../assets/audience/men.png'),
  Families: require('../../assets/audience/families.png'),
  'Young adults': require('../../assets/audience/young-adults.png'),
  Businesses: require('../../assets/audience/businesses.png'),
  Others: require('../../assets/audience/others.png'),
};
const goalArt: Record<string, number> = {
  'More customers': require('../../assets/goals/customers.png'),
  'Promote a product': require('../../assets/goals/promote-product.png'),
  'More visibility': require('../../assets/goals/visibility.png'),
  'Sell products': require('../../assets/goals/sell-products.png'),
  'Improve sales': require('../../assets/goals/sales.png'),
};

export function AudienceStep({
  draft,
  update,
  onSkip,
}: {
  draft: SetupDraft;
  update: <K extends keyof SetupDraft>(key: K, value: SetupDraft[K]) => void;
  onSkip: () => void;
}) {
  const hasPreview = draft.customers.length > 0 || draft.goals.length > 0;
  return (
    <>
      <SectionCard
        title="Who are your customers?"
        subtitle="Pick all that fit. This is how we find the right people."
        action={
          <Button
            label="Skip for now"
            size="compact"
            onPress={onSkip}
            style={u.smallButton}
          />
        }
      >
        <View style={u.twoColumns}>
          {[customerOptions.slice(0, 3), customerOptions.slice(3)].map(
            (column, index) => (
              <View key={index} style={[u.flex, localStyles.columnGap]}>
                {column.map(label => (
                  <CheckOption
                    key={label}
                    label={label}
                    checked={draft.customers.includes(label)}
                    onPress={() =>
                      update('customers', toggleValue(draft.customers, label))
                    }
                  />
                ))}
              </View>
            ),
          )}
        </View>
        {draft.customers.includes('Others') && (
          <FormField
            compact
            label="Others"
            placeholder="Enter brief description..."
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            style={localStyles.layout0}
            value={draft.otherCustomers}
            onChangeText={value => update('otherCustomers', value)}
            maxLength={500}
          />
        )}
      </SectionCard>
      <SectionCard
        title="What do you want to achieve?"
        subtitle="Pick all that fit. This is how we find the right people."
      >
        <View style={localStyles.layout1}>
          {goalOptions.map(label => (
            <CheckOption
              key={label}
              label={label}
              checked={draft.goals.includes(label)}
              onPress={() => update('goals', toggleValue(draft.goals, label))}
            />
          ))}
        </View>
      </SectionCard>
      <SectionCard
        title="Customer preview"
        subtitle={
          hasPreview
            ? 'Define your target audience to help us understand who your business serves.'
            : 'Preview how your products will appear on your business page and in your Jujo workspace.'
        }
      >
        {hasPreview ? (
          <View style={localStyles.layout2}>
            {draft.customers.map(label => (
              <View key={label} style={localStyles.previewRow}>
                <Image
                  source={customerArt[label]}
                  accessibilityLabel={`${label} audience illustration`}
                  resizeMode="contain"
                  style={localStyles.previewArt}
                />
                <Text style={u.text}>
                  {label === 'Others'
                    ? draft.otherCustomers || 'Others'
                    : label}
                </Text>
              </View>
            ))}
            {!!draft.goals.length && (
              <>
                <Text style={[u.heading, localStyles.previewHeading]}>
                  What do you want to achieve?
                </Text>
                {draft.goals.map(label => (
                  <View key={label} style={localStyles.previewRow}>
                    <Image
                      source={goalArt[label]}
                      accessibilityLabel={`${label} goal illustration`}
                      resizeMode="contain"
                      style={localStyles.previewArt}
                    />
                    <Text style={u.text}>{label}</Text>
                  </View>
                ))}
              </>
            )}
          </View>
        ) : (
          <EmptyState
            title="No preview available"
            description="Fill business details to preview"
          />
        )}
      </SectionCard>
    </>
  );
}

const localStyles = StyleSheet.create({
  columnGap: { gap: 7 },
  previewHeading: { color: '#1D1A19', marginTop: 8 },
  layout0: { height: 132 },
  layout1: { gap: 6 },
  layout2: { gap: 12 },
  previewRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  previewArt: { width: 64, height: 64 },
});
