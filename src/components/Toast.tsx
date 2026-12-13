import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Icon } from './Icon';

/*
 * App-wide toasts and confirmations. Use `toast.success/error/info(title, message)` for feedback.
 * `notify(title, message, buttons)` is a drop-in for Alert.alert: no buttons shows a toast, buttons show a confirm sheet.
 */

type Tone = 'success' | 'error' | 'info';
type ToastItem = { id: number; tone: Tone; title: string; message?: string };
type Button = {
  text?: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};
type ConfirmItem = { title: string; message?: string; buttons: Button[] };

let seq = 0;
let toasts: ToastItem[] = [];
let confirmItem: ConfirmItem | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const hosts: number[] = [];
let hostSeq = 0;

function push(tone: Tone, title: string, message?: string) {
  const item = { id: ++seq, tone, title, message };
  toasts = [
    ...toasts.filter(t => !(t.title === title && t.message === message)),
    item,
  ].slice(-3);
  emit();
}
function dismiss(id: number) {
  toasts = toasts.filter(t => t.id !== id);
  emit();
}

export const toast = {
  success: (title: string, message?: string) => push('success', title, message),
  error: (title: string, message?: string) => push('error', title, message),
  info: (title: string, message?: string) => push('info', title, message),
};

const BAD =
  /could not|couldn.t|can.t|cannot|failed|error|unable|invalid|not (available|accepted|sent|saved)|wrong|try again/i;
const GOOD =
  /saved|sent|added|changed|updated|copied|verified|resolved|confirmed|thanks|done|success/i;

/* Alert.alert-compatible entry point. */
export function notify(title: string, message?: string, buttons?: Button[]) {
  if (buttons && buttons.length > 1) {
    confirmItem = { title, message, buttons };
    emit();
    return;
  }
  const text = `${title} ${message ?? ''}`;
  const tone: Tone = BAD.test(text)
    ? 'error'
    : GOOD.test(text)
    ? 'success'
    : 'info';
  push(tone, title, message);
  buttons?.[0]?.onPress?.();
}

function useStore() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force(n => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
}

const TONE: Record<
  Tone,
  { bg: string; fg: string; icon: 'check' | 'close' | 'info' }
> = {
  success: { bg: '#E1F0E4', fg: '#1F6E34', icon: 'check' },
  error: { bg: '#FCE4E8', fg: '#C21F3F', icon: 'close' },
  info: { bg: '#E3EAF8', fg: '#2C4A9A', icon: 'info' },
};

function ToastCard({ item }: { item: ToastItem }) {
  const y = useRef(new Animated.Value(-120)).current;
  const o = useRef(new Animated.Value(0)).current;
  const reduce = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = TONE[item.tone];

  const out = useRef(() => {});
  out.current = () => {
    if (timer.current) clearTimeout(timer.current);
    Animated.parallel([
      Animated.timing(y, {
        toValue: -120,
        duration: reduce.current ? 1 : 200,
        useNativeDriver: true,
      }),
      Animated.timing(o, {
        toValue: 0,
        duration: reduce.current ? 1 : 200,
        useNativeDriver: true,
      }),
    ]).start(() => dismiss(item.id));
  };
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(v => {
      reduce.current = v;
    });
    Animated.parallel([
      Animated.spring(y, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 6,
        speed: 14,
      }),
      Animated.timing(o, { toValue: 1, duration: 160, useNativeDriver: true }),
    ]).start();
    timer.current = setTimeout(
      () => out.current(),
      item.tone === 'error' ? 5200 : 3400,
    );
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [item.id, item.tone, o, y]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy < -6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy < 0) y.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy < -30 || g.vy < -0.5) out.current();
        else Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
      },
    }),
  ).current;

  return (
    <Animated.View
      {...pan.panHandlers}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[s.card, { opacity: o, transform: [{ translateY: y }] }]}
    >
      <View style={[s.icon, { backgroundColor: t.bg }]}>
        <Icon name={t.icon} size={16} color={t.fg} />
      </View>
      <View style={s.copy}>
        <Text style={s.title} numberOfLines={2}>
          {item.title}
        </Text>
        {!!item.message && (
          <Text style={s.message} numberOfLines={3}>
            {item.message}
          </Text>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        onPress={() => out.current()}
        hitSlop={10}
      >
        <Icon name="close" size={16} color={colors.workspaceMuted} />
      </Pressable>
    </Animated.View>
  );
}

/* Mount once at the root, and once inside any Modal that should show toasts. Only the newest mounted host draws them. */
export function ToastHost() {
  useStore();
  const insets = useSafeAreaInsets();
  const id = useRef(++hostSeq).current;
  useEffect(() => {
    hosts.push(id);
    emit();
    return () => {
      const i = hosts.indexOf(id);
      if (i >= 0) hosts.splice(i, 1);
      emit();
    };
  }, [id]);
  if (hosts[hosts.length - 1] !== id || toasts.length === 0) return null;
  return (
    <View pointerEvents="box-none" style={[s.host, { top: insets.top + 8 }]}>
      {toasts.map(item => (
        <ToastCard key={item.id} item={item} />
      ))}
    </View>
  );
}

/* Bottom confirm sheet for notify() calls that carry buttons. */
export function ConfirmHost() {
  useStore();
  const item = confirmItem;
  const close = () => {
    confirmItem = null;
    emit();
  };
  return (
    <Modal
      visible={!!item}
      transparent
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
    >
      <Pressable style={s.scrim} onPress={close}>
        <Pressable style={s.sheet} onPress={e => e.stopPropagation()}>
          <Text style={s.cTitle}>{item?.title}</Text>
          {!!item?.message && <Text style={s.cMessage}>{item.message}</Text>}
          <View style={s.cButtons}>
            {item?.buttons.map((b, i) => {
              const cancel = b.style === 'cancel';
              const danger = b.style === 'destructive';
              return (
                <Pressable
                  key={`${b.text}${i}`}
                  accessibilityRole="button"
                  onPress={() => {
                    close();
                    b.onPress?.();
                  }}
                  style={[
                    s.cBtn,
                    cancel ? s.cCancel : danger ? s.cDanger : s.cPrimary,
                  ]}
                >
                  <Text style={[s.cBtnText, cancel && s.cCancelText]}>
                    {b.text ?? 'OK'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  host: { position: 'absolute', left: 12, right: 12, gap: 8, zIndex: 999 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E8EEE9',
    shadowColor: '#022316',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: 2 },
  title: { fontSize: 14, fontWeight: '700', color: colors.forest },
  message: { fontSize: 12, lineHeight: 17, color: colors.workspaceMuted },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(2,35,22,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    gap: 8,
  },
  cTitle: { fontSize: 18, fontWeight: '700', color: colors.forest },
  cMessage: { fontSize: 14, lineHeight: 21, color: colors.workspaceMuted },
  cButtons: { gap: 10, marginTop: 12 },
  cBtn: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cPrimary: { backgroundColor: '#3A7A43' },
  cDanger: { backgroundColor: '#C21F3F' },
  cCancel: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3A7A43',
  },
  cBtnText: { fontSize: 15, fontWeight: '600', color: colors.white },
  cCancelText: { color: '#3A7A43' },
});
