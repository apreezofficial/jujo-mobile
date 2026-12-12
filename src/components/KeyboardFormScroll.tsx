import { useCallback, useEffect, useRef, type ComponentRef } from 'react';
import {
  findNodeHandle,
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  type ScrollViewProps,
} from 'react-native';

export function KeyboardFormScroll(props: ScrollViewProps) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const frame = useRef<ReturnType<typeof requestAnimationFrame> | null>(null);
  const keepFieldVisible = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const input = TextInput.State.currentlyFocusedInput();
      const view = scroll.current;
      const keyboard = Keyboard.metrics();
      if (!input || !view || !keyboard) return;
      input.measureInWindow((_, top, __, height) => {
        if (TextInput.State.currentlyFocusedInput() !== input || height <= 0)
          return;
        if (top + height <= keyboard.screenY - 14) return;
        const target = findNodeHandle(input);
        if (typeof target === 'number')
          view.scrollResponderScrollNativeHandleToKeyboard(target, 16, true);
      });
    });
  }, []);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', keepFieldVisible);
    const changed =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardDidChangeFrame', keepFieldVisible)
        : null;
    return () => {
      shown.remove();
      changed?.remove();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [keepFieldVisible]);

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="none"
      {...props}
      ref={scroll}
      onTouchEnd={event => {
        props.onTouchEnd?.(event);
        if (Keyboard.isVisible()) keepFieldVisible();
      }}
    />
  );
}
