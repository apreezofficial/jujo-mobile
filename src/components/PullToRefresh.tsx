import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  RefreshControl,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme';

/*
 * Jujo's own pull-to-refresh. Drag a screen down and a white bubble with the Jujo mark slides out of the
 * gap: its green ring winds up as you pull, and when you let go past the line it floats to the top and
 * spins while the screen reloads, then tucks away. It works with any ScrollView (no ref needed), and
 * Android keeps the system spinner in Jujo green.
 */
const PULL = 76; // how far you have to drag before letting go refreshes
const MIN_SHOW = 900; // the bubble stays at least this long so quick reloads still feel like something happened
const green = '#147A38';

type Handlers = Pick<
  ScrollViewProps,
  | 'onScroll'
  | 'onScrollEndDrag'
  | 'scrollEventThrottle'
  | 'alwaysBounceVertical'
  | 'bounces'
  | 'refreshControl'
>;

export function usePullToRefresh(onRefresh: () => Promise<unknown> | void) {
  const y = useRef(new Animated.Value(0)).current;
  const hold = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(onRefresh);
  latest.current = onRefresh;

  useEffect(() => {
    if (!refreshing) return;
    spin.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: false, // keep every driver on the bubble JS-side; mixing native and JS ones is an error
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [refreshing, spin]);

  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    Animated.spring(hold, {
      toValue: 1,
      friction: 7,
      tension: 90,
      useNativeDriver: false, // shares a node with the scroll offset, which is JS driven
    }).start();
    const started = Date.now();
    try {
      await latest.current();
    } catch {
      /* the screen reports its own errors */
    }
    const wait = Math.max(0, MIN_SHOW - (Date.now() - started));
    setTimeout(() => {
      Animated.timing(hold, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start(() => {
        busy.current = false;
        setRefreshing(false);
      });
    }, wait);
  }, [hold]);

  const scrollProps = useMemo<Handlers>(() => {
    if (Platform.OS === 'android')
      return {
        refreshControl: (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={run}
            colors={[green]}
            tintColor={green}
          />
        ),
      };
    return {
      bounces: true,
      alwaysBounceVertical: true,
      scrollEventThrottle: 16,
      onScroll: Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
        useNativeDriver: false,
      }),
      onScrollEndDrag: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (e.nativeEvent.contentOffset.y <= -PULL) void run();
      },
    };
  }, [refreshing, run, y]);

  return { scrollProps, y, hold, spin, refreshing };
}

/** Wraps a scroll view and draws the Jujo bubble in the space revealed above it. */
export function PullToRefresh({
  refresh,
  children,
  style,
}: {
  refresh: ReturnType<typeof usePullToRefresh>;
  children: ReactNode;
  style?: ViewStyle;
}) {
  const { y, hold, spin } = refresh;
  const pulled = y.interpolate({
    inputRange: [-PULL * 1.6, -PULL, 0],
    outputRange: [1, 1, 0],
    extrapolate: 'clamp',
  });
  const base = y.interpolate({
    inputRange: [-PULL * 1.6, 0],
    outputRange: [PULL * 0.8 - 24, -56],
    extrapolate: 'clamp',
  });
  const notHeld = hold.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const translateY = Animated.add(
    Animated.multiply(base, notHeld),
    Animated.multiply(hold, 16),
  );
  const opacity = Animated.add(
    Animated.multiply(pulled, notHeld),
    hold,
  ).interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const scale = Animated.add(
    Animated.multiply(
      y.interpolate({
        inputRange: [-PULL, 0],
        outputRange: [1, 0.55],
        extrapolate: 'clamp',
      }),
      notHeld,
    ),
    hold,
  );
  // winds up while you pull, spins while it loads
  const wind = y.interpolate({
    inputRange: [-PULL, 0],
    outputRange: ['300deg', '0deg'],
    extrapolate: 'clamp',
  });
  const turn = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const bob = spin.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -2.5, 0],
  });

  return (
    <View style={[s.wrap, style]}>
      {Platform.OS === 'ios' && (
        <Animated.View
          pointerEvents="none"
          style={[
            s.bubble,
            { opacity, transform: [{ translateY }, { scale }] },
          ]}
        >
          <Animated.View
            style={[
              s.ring,
              {
                transform: [{ rotate: refresh.refreshing ? turn : wind }],
              },
            ]}
          />
          <Animated.View
            style={{
              transform: [{ translateY: refresh.refreshing ? bob : 0 }],
            }}
          >
            <Image
              source={require('../assets/jujo-mark.png')}
              style={s.mark}
              resizeMode="contain"
            />
          </Animated.View>
        </Animated.View>
      )}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1 },
  bubble: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    zIndex: 5,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#022316',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ring: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#DCEBDF',
    borderTopColor: green,
    borderRightColor: green,
  },
  mark: { width: 22, height: 22 },
});
