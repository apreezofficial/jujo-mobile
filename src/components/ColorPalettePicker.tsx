import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { colors } from '../theme';

export const BRAND_COLOR_SWATCHES = [
  { name: 'Forest', hex: '#0B2A1A' },
  { name: 'Emerald', hex: '#147A38' },
  { name: 'Sage', hex: '#4F8A5B' },
  { name: 'Mint', hex: '#A4E7B9' },
  { name: 'Cream', hex: '#F3EEE6' },
  { name: 'Gold', hex: '#D99A2B' },
  { name: 'Amber', hex: '#D97706' },
  { name: 'Terracotta', hex: '#C2410C' },
  { name: 'Crimson', hex: '#B91C1C' },
  { name: 'Rose', hex: '#BE185D' },
  { name: 'Plum', hex: '#6B21A8' },
  { name: 'Indigo', hex: '#4338CA' },
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Navy', hex: '#1E3A5F' },
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Charcoal', hex: '#1F2937' },
  { name: 'Slate', hex: '#64748B' },
  { name: 'White', hex: '#FFFFFF' },
] as const;

export function colorNameFor(hex: string) {
  return (
    BRAND_COLOR_SWATCHES.find(
      item => item.hex.toUpperCase() === hex.trim().toUpperCase(),
    )?.name ?? 'Custom colour'
  );
}

function isLightHex(hex: string) {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

export function ColorPalettePicker({
  selected,
  onSelect,
}: {
  selected: string[];
  onSelect: (hex: string) => void;
}) {
  const pickedSet = new Set(selected.map(h => h.trim().toUpperCase()));
  return (
    <View style={s.grid}>
      {BRAND_COLOR_SWATCHES.map(swatch => {
        const picked = pickedSet.has(swatch.hex.toUpperCase());
        const light = isLightHex(swatch.hex);
        return (
          <Pressable
            key={swatch.hex}
            accessibilityRole="button"
            accessibilityLabel={swatch.name}
            accessibilityState={{ selected: picked }}
            onPress={() => onSelect(swatch.hex)}
            style={[s.item, picked && s.itemSelected]}
          >
            <View
              style={[
                s.dot,
                { backgroundColor: swatch.hex },
                light && s.dotLight,
              ]}
            >
              {picked ? (
                <Icon
                  name="check"
                  size={14}
                  color={light ? colors.forest : colors.white}
                />
              ) : null}
            </View>
            <Text style={[s.label, picked && s.labelSelected]} numberOfLines={1}>
              {swatch.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#DCE5DE',
    backgroundColor: colors.white,
  },
  itemSelected: {
    borderColor: colors.primary,
    backgroundColor: '#E9F5EC',
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotLight: {
    borderWidth: 1,
    borderColor: '#CBD5CE',
  },
  label: {
    fontSize: 12.5,
    color: colors.ink,
    fontWeight: '500',
  },
  labelSelected: {
    color: colors.forest,
    fontWeight: '700',
  },
});
