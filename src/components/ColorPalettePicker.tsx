import { useState } from 'react';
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

const HUE_STOPS = [0, 18, 36, 54, 78, 110, 145, 175, 200, 225, 255, 285, 315, 340];
const SHADE_STOPS: ReadonlyArray<{ label: string; s: number; l: number }> = [
  { label: 'Deep', s: 78, l: 20 },
  { label: 'Dark', s: 76, l: 32 },
  { label: 'Rich', s: 75, l: 44 },
  { label: 'Bright', s: 82, l: 55 },
  { label: 'Soft', s: 72, l: 70 },
  { label: 'Pastel', s: 65, l: 84 },
];

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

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
  const [showCustom, setShowCustom] = useState(false);
  const [hue, setHue] = useState(145);
  const [shadeIdx, setShadeIdx] = useState(2);
  const pickedSet = new Set(selected.map(h => h.trim().toUpperCase()));
  const shade = SHADE_STOPS[shadeIdx] ?? SHADE_STOPS[2];
  const customHex = hslToHex(hue, shade.s, shade.l);
  const customPicked = pickedSet.has(customHex);

  return (
    <View style={s.wrap}>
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
              <Text
                style={[s.label, picked && s.labelSelected]}
                numberOfLines={1}
              >
                {swatch.name}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowCustom(v => !v)}
          style={[s.item, showCustom && s.itemSelected]}
        >
          <View style={[s.dot, { backgroundColor: customHex }]} />
          <Text style={[s.label, showCustom && s.labelSelected]}>
            {showCustom ? 'Hide custom' : '+ Custom colour'}
          </Text>
        </Pressable>
      </View>

      {showCustom && (
        <View style={s.customBox}>
          <Text style={s.customTitle}>Pick a custom colour</Text>
          <Text style={s.customSub}>1. Tap a hue</Text>
          <View style={s.barRow}>
            {HUE_STOPS.map(h => {
              const sw = hslToHex(h, 80, 50);
              const active = hue === h;
              return (
                <Pressable
                  key={h}
                  accessibilityRole="button"
                  accessibilityLabel={`Hue ${h}`}
                  onPress={() => setHue(h)}
                  style={[
                    s.hueTile,
                    { backgroundColor: sw },
                    active && s.hueTileActive,
                  ]}
                />
              );
            })}
          </View>
          <Text style={s.customSub}>2. Tap a shade</Text>
          <View style={s.shadeRow}>
            {SHADE_STOPS.map((st, idx) => {
              const sw = hslToHex(hue, st.s, st.l);
              const active = shadeIdx === idx;
              const light = isLightHex(sw);
              return (
                <Pressable
                  key={st.label}
                  accessibilityRole="button"
                  onPress={() => setShadeIdx(idx)}
                  style={[
                    s.shadeChip,
                    { backgroundColor: sw },
                    active && s.shadeChipActive,
                  ]}
                >
                  <Text
                    style={[
                      s.shadeLabel,
                      { color: light ? colors.forest : colors.white },
                    ]}
                  >
                    {st.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={s.customFooter}>
            <View style={s.previewRow}>
              <View
                style={[
                  s.previewDot,
                  { backgroundColor: customHex },
                  isLightHex(customHex) && s.dotLight,
                ]}
              />
              <Text style={s.previewText}>Custom colour</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onSelect(customHex)}
              style={s.addCustomBtn}
            >
              <Text style={s.addCustomText}>
                {customPicked ? 'Remove colour' : 'Use this colour'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    gap: 10,
  },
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
  customBox: {
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F5F9F6',
    borderWidth: 1,
    borderColor: '#DCE6DF',
  },
  customTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.forest,
  },
  customSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.workspaceMuted,
  },
  barRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  hueTile: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  hueTileActive: {
    borderColor: colors.forest,
    transform: [{ scale: 1.12 }],
  },
  shadeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  shadeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  shadeChipActive: {
    borderColor: colors.forest,
  },
  shadeLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  customFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 10,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  previewText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.forest,
  },
  addCustomBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addCustomText: {
    color: colors.white,
    fontSize: 12.5,
    fontWeight: '700',
  },
});
