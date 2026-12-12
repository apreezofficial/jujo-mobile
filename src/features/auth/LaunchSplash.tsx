import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../theme';

export function LaunchSplash({ onFinish }: { onFinish: () => void }) {
  const mark = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const sequence = Animated.sequence([
      Animated.timing(mark, {
        toValue: 1,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(word, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    sequence.start();
    const timer = setTimeout(onFinish, 1150);
    const skipMotion = (reduced: boolean) => {
      if (reduced) {
        sequence.stop();
        mark.setValue(1);
        word.setValue(1);
      }
    };
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active) skipMotion(value);
      })
      .catch(() => {});
    const listener = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      skipMotion,
    );
    return () => {
      active = false;
      clearTimeout(timer);
      listener.remove();
      sequence.stop();
    };
  }, [mark, onFinish, word]);

  return (
    <View style={s.screen} accessible accessibilityLabel="Jujo Studio">
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="jujoLaunch" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#AFDBC0" />
            <Stop offset="55%" stopColor="#DCEEE0" />
            <Stop offset="100%" stopColor="#F3F7EE" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#jujoLaunch)" />
      </Svg>
      <Animated.View
        style={{
          opacity: mark,
          transform: [
            {
              translateY: mark.interpolate({
                inputRange: [0, 1],
                outputRange: [70, 0],
              }),
            },
          ],
        }}
      >
        <Image
          source={require('../../assets/jujo-mark.png')}
          style={s.mark}
          resizeMode="contain"
        />
      </Animated.View>
      <Animated.Text
        style={[
          s.wordmark,
          {
            opacity: word,
            transform: [
              {
                translateY: word.interpolate({
                  inputRange: [0, 1],
                  outputRange: [13, 0],
                }),
              },
            ],
          },
        ]}
      >
        Jujo Studio
      </Animated.Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#DCEEE0',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 9,
  },
  mark: { width: 74, height: 74 },
  wordmark: {
    fontSize: 54,
    lineHeight: 72,
    color: colors.forest,
    fontFamily: Platform.select({
      ios: 'Snell Roundhand',
      android: 'cursive',
      default: 'serif',
    }),
    textAlign: 'center',
  },
});
