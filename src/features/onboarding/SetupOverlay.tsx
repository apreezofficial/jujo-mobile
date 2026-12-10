import { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '../../theme';

export function SetupOverlay({ visible }: { visible: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) {
      return;
    }
    spin.setValue(0);
    const animation = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [visible, spin]);
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={() => {}}
      statusBarTranslucent
    >
      <View style={s.overlay}>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Setting up your business"
          style={s.card}
        >
          <Animated.View
            style={{
              transform: [
                {
                  rotate: spin.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            }}
          >
            <Svg width={84} height={84} viewBox="0 0 100 100">
              <Defs>
                <LinearGradient id="setupSpin" x1="0" y1="1" x2="1" y2="0">
                  <Stop offset="0" stopColor={colors.bright} />
                  <Stop offset="1" stopColor="#EBF8EC" />
                </LinearGradient>
              </Defs>
              <Circle
                cx={50}
                cy={50}
                r={39}
                fill="none"
                stroke="#EBF8EC"
                strokeWidth={12}
              />
              <Circle
                cx={50}
                cy={50}
                r={39}
                fill="none"
                stroke="url(#setupSpin)"
                strokeWidth={12}
                strokeDasharray="180 65"
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>
          <Text style={s.title}>Setting up your business</Text>
          <Text style={s.subtitle}>This usually takes a few seconds...</Text>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    backgroundColor: '#02231680',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    backgroundColor: colors.white,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 18,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: { fontSize: 14, color: '#71857B', textAlign: 'center' },
});
