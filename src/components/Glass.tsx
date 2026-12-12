import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import {
  LiquidGlassView,
  isLiquidGlassSupported,
} from '@callstack/liquid-glass';

/*
 * iOS 26+ Liquid Glass, used only where the phone supports it and the user has not turned on
 * Reduce Transparency. Everywhere else the surfaces keep the flat colours from the Figma designs.
 */
export function useGlass(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let live = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then(value => {
      if (live) setReduce(value);
    });
    const sub = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      setReduce,
    );
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return Platform.OS === 'ios' && isLiquidGlassSupported && !reduce;
}

/* Fills its parent behind the content. Tint is the design's surface colour so text keeps its contrast. */
export function GlassBackdrop({
  tint,
  radius = 0,
  style,
}: {
  tint: string;
  radius?: number;
  style?: ViewStyle;
}) {
  const on = useGlass();
  if (!on) return null;
  return (
    <LiquidGlassView
      pointerEvents="none"
      effect="regular"
      colorScheme="light"
      tintColor={tint}
      style={[
        StyleSheet.absoluteFill,
        { borderTopLeftRadius: radius, borderTopRightRadius: radius },
        style,
      ]}
    />
  );
}
