import { useRef, type ElementRef, type ReactNode } from 'react';
import {
  Animated,
  PanResponder,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

/* Wraps a bottom sheet so it can be dragged down to dismiss. Only a drag that starts in the top "grab" zone counts, so scrolling inside the sheet is not affected. */
export function SwipeSheet({
  onClose,
  style,
  children,
  grabHeight = 96,
  disabled = false,
}: {
  onClose: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  grabHeight?: number;
  disabled?: boolean;
}) {
  const y = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const off = useRef(disabled);
  off.current = disabled;
  const box = useRef<ElementRef<typeof Animated.View>>(null);
  const top = useRef(0);
  const start = useRef({ x: 0, y: 0 });
  const inGrab = (pageY: number) => pageY - top.current <= grabHeight;
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: evt => {
        start.current = { x: evt.nativeEvent.pageX, y: evt.nativeEvent.pageY };
        return false;
      },
      onMoveShouldSetPanResponderCapture: evt => {
        const dy = evt.nativeEvent.pageY - start.current.y;
        const dx = evt.nativeEvent.pageX - start.current.x;
        return (
          !off.current && inGrab(start.current.y) && dy > 8 && dy > Math.abs(dx)
        );
      },
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) y.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.9) {
          Animated.timing(y, {
            toValue: 900,
            duration: 180,
            useNativeDriver: true,
          }).start(() => {
            y.setValue(0);
            close.current();
          });
        } else {
          Animated.spring(y, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 4,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
      },
    }),
  ).current;
  return (
    <Animated.View
      ref={box}
      onLayout={() =>
        box.current?.measureInWindow((_x, py) => {
          top.current = py;
        })
      }
      {...pan.panHandlers}
      style={[
        { maxHeight: '92%', flexShrink: 1 },
        style,
        { transform: [{ translateY: y }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/* Drag-to-dismiss for a sheet: spread `handlers` on the handle/title area and put `style` on the sheet's outer Animated.View. */
export function useSwipeDismiss(onClose: () => void) {
  const y = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const handlers = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) y.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.9) {
          Animated.timing(y, {
            toValue: 900,
            duration: 180,
            useNativeDriver: true,
          }).start(() => {
            y.setValue(0);
            close.current();
          });
        } else {
          Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
      },
    }),
  ).current.panHandlers;
  return { handlers, style: { transform: [{ translateY: y }] } };
}
